const express = require('express');
const axios = require('axios');

const authMiddleware = require('../middleware/auth');
const db = require('../database/connection');

const router = express.Router();

// Get personalized recommendations
router.get('/recommendations', authMiddleware, async (req, res) => {
  try {
    const { limit = 20, type = 'personalized' } = req.query;
    const userId = req.user.userId;

    let recommendations;

    switch (type) {
      case 'trending':
        recommendations = await getTrendingRecommendations(limit);
        break;
      case 'similar':
        const { contentId } = req.query;
        if (!contentId) {
          return res.status(400).json({
            error: 'Content ID required',
            message: 'Please provide contentId for similar recommendations'
          });
        }
        recommendations = await getSimilarRecommendations(contentId, limit);
        break;
      case 'personalized':
      default:
        recommendations = await getPersonalizedRecommendations(userId, limit);
        break;
    }

    res.json({
      recommendations,
      type,
      count: recommendations.length
    });

  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({
      error: 'Failed to get recommendations',
      message: 'Unable to retrieve AI recommendations'
    });
  }
});

// Generate template suggestions
router.post('/generate-template', authMiddleware, async (req, res) => {
  try {
    const { contentType, style, prompt } = req.body;
    const userId = req.user.userId;

    // This would typically call a Python AI service
    // For now, return mock suggestions
    const suggestions = await generateTemplateSuggestions(contentType, style, prompt, userId);

    res.json({
      suggestions,
      contentType,
      style
    });

  } catch (error) {
    console.error('Template generation error:', error);
    res.status(500).json({
      error: 'Failed to generate template',
      message: 'Unable to generate AI template suggestions'
    });
  }
});

// Get content insights
router.get('/insights/:contentId', authMiddleware, async (req, res) => {
  try {
    const { contentId } = req.params;
    const userId = req.user.userId;

    // Get content details
    const contentResult = await db.query(
      `SELECT c.*, u.username, u.display_name
       FROM content c
       LEFT JOIN users u ON c.user_id = u.id
       WHERE c.id = $1`,
      [contentId]
    );

    if (contentResult.rows.length === 0) {
      return res.status(404).json({
        error: 'Content not found'
      });
    }

    const content = contentResult.rows[0];

    // Get engagement metrics
    const engagementResult = await db.query(
      `SELECT 
        COUNT(CASE WHEN interaction_type = 'like' THEN 1 END) as likes,
        COUNT(CASE WHEN interaction_type = 'use' THEN 1 END) as uses,
        COUNT(CASE WHEN interaction_type = 'view' THEN 1 END) as views
       FROM user_interactions 
       WHERE content_id = $1`,
      [contentId]
    );

    const engagement = engagementResult.rows[0];

    // Get similar content
    const similarResult = await db.query(
      `SELECT c.id, c.title, c.thumbnail_url, c.content_type, c.like_count
       FROM content c
       WHERE c.category_id = $1
       AND c.id != $2
       AND c.is_public = true
       ORDER BY c.like_count DESC
       LIMIT 5`,
      [content.category_id, contentId]
    );

    // Calculate performance score
    const performanceScore = calculatePerformanceScore(engagement);

    res.json({
      content: {
        id: content.id,
        title: content.title,
        contentType: content.content_type,
        createdAt: content.created_at
      },
      engagement: {
        likes: parseInt(engagement.likes),
        uses: parseInt(engagement.uses),
        views: parseInt(engagement.views),
        performanceScore
      },
      similar: similarResult.rows,
      insights: {
        topPerforming: performanceScore > 0.7,
        viral: engagement.uses > 100,
        trending: engagement.likes > 50
      }
    });

  } catch (error) {
    console.error('Insights error:', error);
    res.status(500).json({
      error: 'Failed to get insights',
      message: 'Unable to retrieve content insights'
    });
  }
});

// Helper functions
async function getTrendingRecommendations(limit) {
  const result = await db.query(
    `SELECT c.id, c.title, c.description, c.content_type, c.file_url, 
            c.thumbnail_url, c.like_count, c.use_count, c.view_count,
            u.username, u.display_name, u.profile_image_url,
            (c.like_count * 0.4 + c.use_count * 0.6 + c.view_count * 0.1) as engagement_score
     FROM content c
     LEFT JOIN users u ON c.user_id = u.id
     WHERE c.is_public = true 
     AND c.created_at >= NOW() - INTERVAL '7 days'
     ORDER BY engagement_score DESC
     LIMIT $1`,
    [limit]
  );

  return result.rows;
}

async function getSimilarRecommendations(contentId, limit) {
  // Get the target content's category and tags
  const contentResult = await db.query(
    `SELECT c.category_id, array_agg(t.name) as tags
     FROM content c
     LEFT JOIN content_tags ct ON c.id = ct.content_id
     LEFT JOIN tags t ON ct.tag_id = t.id
     WHERE c.id = $1
     GROUP BY c.category_id`,
    [contentId]
  );

  if (contentResult.rows.length === 0) {
    return [];
  }

  const { category_id, tags } = contentResult.rows[0];

  // Find similar content
  const result = await db.query(
    `SELECT c.id, c.title, c.description, c.content_type, c.file_url,
            c.thumbnail_url, c.like_count, c.use_count,
            u.username, u.display_name, u.profile_image_url
     FROM content c
     LEFT JOIN users u ON c.user_id = u.id
     WHERE c.id != $1 
     AND c.is_public = true
     AND (c.category_id = $2 OR c.id IN (
       SELECT ct2.content_id 
       FROM content_tags ct2 
       JOIN tags t2 ON ct2.tag_id = t2.id 
       WHERE t2.name = ANY($3)
     ))
     ORDER BY c.like_count DESC
     LIMIT $4`,
    [contentId, category_id, tags || [], limit]
  );

  return result.rows;
}

async function getPersonalizedRecommendations(userId, limit) {
  // Get user's interaction history
  const userInteractions = await db.query(
    `SELECT c.category_id, c.content_type, array_agg(t.name) as tags
     FROM user_interactions ui
     JOIN content c ON ui.content_id = c.id
     LEFT JOIN content_tags ct ON c.id = ct.content_id
     LEFT JOIN tags t ON ct.tag_id = t.id
     WHERE ui.user_id = $1 
     AND ui.interaction_type IN ('like', 'use')
     GROUP BY c.category_id, c.content_type`,
    [userId]
  );

  if (userInteractions.rows.length === 0) {
    // New user - return trending content
    return getTrendingRecommendations(limit);
  }

  // Get user preferences
  const preferencesResult = await db.query(
    'SELECT preferred_categories, preferred_tags, content_type_preferences FROM user_preferences WHERE user_id = $1',
    [userId]
  );

  let whereConditions = ['c.is_public = true'];
  let params = [];
  let paramCount = 1;

  if (preferencesResult.rows.length > 0) {
    const prefs = preferencesResult.rows[0];
    
    if (prefs.preferred_categories && prefs.preferred_categories.length > 0) {
      const placeholders = prefs.preferred_categories.map(() => `$${paramCount++}`).join(',');
      whereConditions.push(`c.category_id IN (${placeholders})`);
      params.push(...prefs.preferred_categories);
    }
  }

  // Get content with user's preferred tags
  const userTags = [];
  for (const interaction of userInteractions.rows) {
    if (interaction.tags) {
      userTags.push(...interaction.tags);
    }
  }

  if (userTags.length > 0) {
    const tagPlaceholders = userTags.map(() => `$${paramCount++}`).join(',');
    whereConditions.push(`c.id IN (
      SELECT ct.content_id 
      FROM content_tags ct 
      JOIN tags t ON ct.tag_id = t.id 
      WHERE t.name IN (${tagPlaceholders})
    )`);
    params.push(...userTags);
  }

  const result = await db.query(
    `SELECT c.id, c.title, c.description, c.content_type, c.file_url,
            c.thumbnail_url, c.like_count, c.use_count, c.view_count,
            u.username, u.display_name, u.profile_image_url,
            (c.like_count * 0.4 + c.use_count * 0.6 + c.view_count * 0.1) as engagement_score
     FROM content c
     LEFT JOIN users u ON c.user_id = u.id
     WHERE ${whereConditions.join(' AND ')}
     ORDER BY engagement_score DESC
     LIMIT $${paramCount++}`,
    [...params, limit]
  );

  return result.rows;
}

async function generateTemplateSuggestions(contentType, style, prompt, userId) {
  // This would typically call a Python AI service
  // For now, return mock suggestions based on content type
  
  const suggestions = [];
  
  if (contentType === 'video') {
    suggestions.push({
      id: 'suggestion_1',
      title: 'Dynamic Video Template',
      description: 'High-energy video template with smooth transitions',
      thumbnailUrl: 'https://via.placeholder.com/300x400',
      modifications: {
        colorScheme: 'Vibrant colors with high contrast',
        textStyle: 'Bold, modern typography',
        layout: 'Vertical format optimized for mobile',
        elements: ['Animated text overlays', 'Smooth transitions', 'Dynamic backgrounds']
      }
    });
  } else if (contentType === 'image') {
    suggestions.push({
      id: 'suggestion_2',
      title: 'Modern Image Template',
      description: 'Clean, minimalist design perfect for social media',
      thumbnailUrl: 'https://via.placeholder.com/300x400',
      modifications: {
        colorScheme: 'Monochromatic with accent colors',
        textStyle: 'Clean, sans-serif fonts',
        layout: 'Grid-based layout with white space',
        elements: ['Minimalist icons', 'Clean typography', 'Subtle shadows']
      }
    });
  }

  return suggestions;
}

function calculatePerformanceScore(engagement) {
  const { likes, uses, views } = engagement;
  const totalEngagement = likes + uses + views;
  
  if (totalEngagement === 0) return 0;
  
  // Weighted score: uses are most valuable, then likes, then views
  const score = (uses * 0.6 + likes * 0.3 + views * 0.1) / totalEngagement;
  return Math.min(score, 1.0);
}

module.exports = router;

