const express = require('express');
const { body, validationResult } = require('express-validator');

const db = require('../database/connection');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Get user profile
router.get('/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const result = await db.query(
      `SELECT id, email, username, display_name, profile_image_url, 
              banner_image_url, bio, is_verified, followers_count, 
              following_count, designs_count, nests_count, created_at
       FROM users WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    const user = result.rows[0];
    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.display_name,
        profileImageUrl: user.profile_image_url,
        bannerImageUrl: user.banner_image_url,
        bio: user.bio,
        isVerified: user.is_verified,
        followersCount: user.followers_count,
        followingCount: user.following_count,
        designsCount: user.designs_count,
        nestsCount: user.nests_count,
        createdAt: user.created_at
      }
    });

  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      error: 'Failed to get user profile',
      message: 'Unable to retrieve user information'
    });
  }
});

// Follow/Unfollow user
router.post('/follow/:userId', authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const followerId = req.user.userId;

    if (userId === followerId) {
      return res.status(400).json({
        error: 'Cannot follow yourself'
      });
    }

    // Check if already following
    const existingFollow = await db.query(
      'SELECT id FROM user_follows WHERE follower_id = $1 AND following_id = $2',
      [followerId, userId]
    );

    if (existingFollow.rows.length > 0) {
      // Unfollow
      await db.query(
        'DELETE FROM user_follows WHERE follower_id = $1 AND following_id = $2',
        [followerId, userId]
      );
      
      // Update follower counts
      await db.query(
        'UPDATE users SET following_count = following_count - 1 WHERE id = $1',
        [followerId]
      );
      await db.query(
        'UPDATE users SET followers_count = followers_count - 1 WHERE id = $1',
        [userId]
      );

      res.json({ following: false, message: 'Unfollowed user' });
    } else {
      // Follow
      await db.query(
        'INSERT INTO user_follows (follower_id, following_id) VALUES ($1, $2)',
        [followerId, userId]
      );
      
      // Update follower counts
      await db.query(
        'UPDATE users SET following_count = following_count + 1 WHERE id = $1',
        [followerId]
      );
      await db.query(
        'UPDATE users SET followers_count = followers_count + 1 WHERE id = $1',
        [userId]
      );

      res.json({ following: true, message: 'Following user' });
    }

  } catch (error) {
    console.error('Follow user error:', error);
    res.status(500).json({
      error: 'Failed to follow user',
      message: 'Unable to process follow action'
    });
  }
});

// Get user's content
router.get('/:userId/content', async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const result = await db.query(
      `SELECT c.id, c.title, c.description, c.content_type, c.file_url, 
              c.thumbnail_url, c.duration, c.like_count, c.use_count, 
              c.view_count, c.created_at,
              array_agg(t.name) as tags
       FROM content c
       LEFT JOIN content_tags ct ON c.id = ct.content_id
       LEFT JOIN tags t ON ct.tag_id = t.id
       WHERE c.user_id = $1 AND c.is_public = true
       GROUP BY c.id, c.title, c.description, c.content_type, c.file_url,
                c.thumbnail_url, c.duration, c.like_count, c.use_count,
                c.view_count, c.created_at
       ORDER BY c.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    res.json({
      content: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.rows.length
      }
    });

  } catch (error) {
    console.error('Get user content error:', error);
    res.status(500).json({
      error: 'Failed to get user content',
      message: 'Unable to retrieve user content'
    });
  }
});

// Get user's followers
router.get('/:userId/followers', async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const result = await db.query(
      `SELECT u.id, u.username, u.display_name, u.profile_image_url, u.bio,
              uf.created_at as followed_at
       FROM user_follows uf
       JOIN users u ON uf.follower_id = u.id
       WHERE uf.following_id = $1
       ORDER BY uf.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    res.json({
      followers: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.rows.length
      }
    });

  } catch (error) {
    console.error('Get followers error:', error);
    res.status(500).json({
      error: 'Failed to get followers',
      message: 'Unable to retrieve followers'
    });
  }
});

// Get user's following
router.get('/:userId/following', async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const result = await db.query(
      `SELECT u.id, u.username, u.display_name, u.profile_image_url, u.bio,
              uf.created_at as followed_at
       FROM user_follows uf
       JOIN users u ON uf.following_id = u.id
       WHERE uf.follower_id = $1
       ORDER BY uf.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    res.json({
      following: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.rows.length
      }
    });

  } catch (error) {
    console.error('Get following error:', error);
    res.status(500).json({
      error: 'Failed to get following',
      message: 'Unable to retrieve following'
    });
  }
});

module.exports = router;

