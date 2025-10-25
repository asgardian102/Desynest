const express = require('express');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

const db = require('../database/connection');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow video, image, and text files
    const allowedTypes = /jpeg|jpg|png|gif|mp4|mov|avi|webm|txt|pdf/;
    const extname = allowedTypes.test(file.originalname.toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images, videos, and text files are allowed.'));
    }
  }
});

// Upload content
router.post('/upload', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'No file provided',
        message: 'Please select a file to upload'
      });
    }

    const { title, description, categoryId, tags, isTemplate, isPublic } = req.body;
    const userId = req.user.userId;

    // Determine content type
    let contentType;
    if (req.file.mimetype.startsWith('video/')) {
      contentType = 'video';
    } else if (req.file.mimetype.startsWith('image/')) {
      contentType = 'image';
    } else {
      contentType = 'text';
    }

    // Upload to Cloudinary
    const uploadResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: contentType === 'video' ? 'video' : 'image',
          folder: `desynest/${contentType}s`,
          public_id: `${userId}_${Date.now()}`,
          transformation: contentType === 'video' ? [
            { width: 1080, height: 1920, crop: 'fill', quality: 'auto' }
          ] : [
            { width: 1080, height: 1920, crop: 'fill', quality: 'auto' }
          ]
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      uploadStream.end(req.file.buffer);
    });

    // Generate thumbnail for videos
    let thumbnailUrl = null;
    if (contentType === 'video') {
      thumbnailUrl = cloudinary.url(uploadResult.public_id, {
        resource_type: 'video',
        format: 'jpg',
        width: 300,
        height: 400,
        crop: 'fill'
      });
    } else if (contentType === 'image') {
      thumbnailUrl = uploadResult.secure_url;
    }

    // Get video duration if it's a video
    let duration = null;
    if (contentType === 'video' && uploadResult.duration) {
      duration = Math.round(uploadResult.duration);
    }

    // Create content record
    const contentId = uuidv4();
    const result = await db.query(
      `INSERT INTO content (
        id, user_id, category_id, title, description, content_type,
        file_url, thumbnail_url, duration, dimensions, file_size,
        is_template, is_public, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
      RETURNING *`,
      [
        contentId,
        userId,
        categoryId || null,
        title,
        description || null,
        contentType,
        uploadResult.secure_url,
        thumbnailUrl,
        duration,
        JSON.stringify({
          width: uploadResult.width,
          height: uploadResult.height
        }),
        uploadResult.bytes,
        isTemplate === 'true',
        isPublic !== 'false',
      ]
    );

    const content = result.rows[0];

    // Add tags if provided
    if (tags) {
      const tagList = JSON.parse(tags);
      for (const tagName of tagList) {
        // Create tag if it doesn't exist
        await db.query(
          `INSERT INTO tags (id, name, slug) 
           VALUES ($1, $2, $3) 
           ON CONFLICT (slug) DO NOTHING`,
          [uuidv4(), tagName, tagName.toLowerCase().replace(/\s+/g, '-')]
        );

        // Get tag ID
        const tagResult = await db.query(
          'SELECT id FROM tags WHERE slug = $1',
          [tagName.toLowerCase().replace(/\s+/g, '-')]
        );

        if (tagResult.rows.length > 0) {
          // Link content to tag
          await db.query(
            'INSERT INTO content_tags (content_id, tag_id) VALUES ($1, $2)',
            [contentId, tagResult.rows[0].id]
          );

          // Update tag usage count
          await db.query(
            'UPDATE tags SET usage_count = usage_count + 1 WHERE id = $1',
            [tagResult.rows[0].id]
          );
        }
      }
    }

    res.status(201).json({
      message: 'Content uploaded successfully',
      content: {
        id: content.id,
        title: content.title,
        description: content.description,
        contentType: content.content_type,
        fileUrl: content.file_url,
        thumbnailUrl: content.thumbnail_url,
        duration: content.duration,
        isTemplate: content.is_template,
        isPublic: content.is_public,
        createdAt: content.created_at
      }
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      error: 'Upload failed',
      message: 'Unable to upload content'
    });
  }
});

// Get content feed (Beats)
router.get('/feed', async (req, res) => {
  try {
    const { page = 1, limit = 20, category, contentType, trending } = req.query;
    const offset = (page - 1) * limit;

    let whereConditions = ['c.is_public = true'];
    let params = [];
    let paramCount = 1;

    if (category) {
      whereConditions.push(`c.category_id = $${paramCount++}`);
      params.push(category);
    }

    if (contentType) {
      whereConditions.push(`c.content_type = $${paramCount++}`);
      params.push(contentType);
    }

    let orderBy = 'c.created_at DESC';
    if (trending === 'true') {
      orderBy = '(c.like_count * 0.4 + c.use_count * 0.6 + c.view_count * 0.1) DESC';
    }

    const result = await db.query(
      `SELECT 
        c.id, c.title, c.description, c.content_type, c.file_url, 
        c.thumbnail_url, c.duration, c.like_count, c.use_count, 
        c.view_count, c.created_at,
        u.username, u.display_name, u.profile_image_url,
        cat.name as category_name, cat.color as category_color,
        array_agg(t.name) as tags
      FROM content c
      LEFT JOIN users u ON c.user_id = u.id
      LEFT JOIN categories cat ON c.category_id = cat.id
      LEFT JOIN content_tags ct ON c.id = ct.content_id
      LEFT JOIN tags t ON ct.tag_id = t.id
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY c.id, c.title, c.description, c.content_type, c.file_url,
               c.thumbnail_url, c.duration, c.like_count, c.use_count,
               c.view_count, c.created_at, u.username, u.display_name,
               u.profile_image_url, cat.name, cat.color
      ORDER BY ${orderBy}
      LIMIT $${paramCount++} OFFSET $${paramCount++}`,
      [...params, limit, offset]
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
    console.error('Feed error:', error);
    res.status(500).json({
      error: 'Failed to fetch content',
      message: 'Unable to retrieve content feed'
    });
  }
});

// Get content by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `SELECT 
        c.*, u.username, u.display_name, u.profile_image_url,
        cat.name as category_name, cat.color as category_color,
        array_agg(t.name) as tags
      FROM content c
      LEFT JOIN users u ON c.user_id = u.id
      LEFT JOIN categories cat ON c.category_id = cat.id
      LEFT JOIN content_tags ct ON c.id = ct.content_id
      LEFT JOIN tags t ON ct.tag_id = t.id
      WHERE c.id = $1
      GROUP BY c.id, u.username, u.display_name, u.profile_image_url,
               cat.name, cat.color`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Content not found'
      });
    }

    // Increment view count
    await db.query(
      'UPDATE content SET view_count = view_count + 1 WHERE id = $1',
      [id]
    );

    res.json({
      content: result.rows[0]
    });

  } catch (error) {
    console.error('Get content error:', error);
    res.status(500).json({
      error: 'Failed to fetch content',
      message: 'Unable to retrieve content'
    });
  }
});

// Like/Unlike content
router.post('/:id/like', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Check if already liked
    const existingLike = await db.query(
      'SELECT id FROM user_interactions WHERE user_id = $1 AND content_id = $2 AND interaction_type = $3',
      [userId, id, 'like']
    );

    if (existingLike.rows.length > 0) {
      // Unlike
      await db.query(
        'DELETE FROM user_interactions WHERE user_id = $1 AND content_id = $2 AND interaction_type = $3',
        [userId, id, 'like']
      );
      await db.query(
        'UPDATE content SET like_count = like_count - 1 WHERE id = $1',
        [id]
      );
      res.json({ liked: false, message: 'Content unliked' });
    } else {
      // Like
      await db.query(
        'INSERT INTO user_interactions (id, user_id, content_id, interaction_type) VALUES ($1, $2, $3, $4)',
        [uuidv4(), userId, id, 'like']
      );
      await db.query(
        'UPDATE content SET like_count = like_count + 1 WHERE id = $1',
        [id]
      );
      res.json({ liked: true, message: 'Content liked' });
    }

  } catch (error) {
    console.error('Like error:', error);
    res.status(500).json({
      error: 'Failed to like content',
      message: 'Unable to process like action'
    });
  }
});

// Use content as template
router.post('/:id/use', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Record usage
    await db.query(
      'INSERT INTO user_interactions (id, user_id, content_id, interaction_type) VALUES ($1, $2, $3, $4)',
      [uuidv4(), userId, id, 'use']
    );

    // Increment use count
    await db.query(
      'UPDATE content SET use_count = use_count + 1 WHERE id = $1',
      [id]
    );

    res.json({ message: 'Content used as template' });

  } catch (error) {
    console.error('Use template error:', error);
    res.status(500).json({
      error: 'Failed to use template',
      message: 'Unable to process template usage'
    });
  }
});

// Get similar content
router.get('/:id/similar', async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 10 } = req.query;

    // This would typically call the AI service
    // For now, return content from the same category
    const result = await db.query(
      `SELECT c.id, c.title, c.thumbnail_url, c.content_type, c.like_count
       FROM content c
       WHERE c.category_id = (SELECT category_id FROM content WHERE id = $1)
       AND c.id != $1
       AND c.is_public = true
       ORDER BY c.like_count DESC
       LIMIT $2`,
      [id, limit]
    );

    res.json({
      similar: result.rows
    });

  } catch (error) {
    console.error('Similar content error:', error);
    res.status(500).json({
      error: 'Failed to fetch similar content',
      message: 'Unable to retrieve similar content'
    });
  }
});

module.exports = router;

