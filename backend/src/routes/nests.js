const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

const db = require('../database/connection');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Get user's nests
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const result = await db.query(
      `SELECT n.id, n.name, n.description, n.is_public, n.is_collaborative,
              n.cover_image_url, n.created_at, n.updated_at,
              COUNT(nc.content_id) as content_count
       FROM nests n
       LEFT JOIN nest_content nc ON n.id = nc.nest_id
       WHERE n.user_id = $1
       GROUP BY n.id, n.name, n.description, n.is_public, n.is_collaborative,
                n.cover_image_url, n.created_at, n.updated_at
       ORDER BY n.updated_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    res.json({
      nests: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.rows.length
      }
    });

  } catch (error) {
    console.error('Get nests error:', error);
    res.status(500).json({
      error: 'Failed to get nests',
      message: 'Unable to retrieve nests'
    });
  }
});

// Create nest
router.post('/', authMiddleware, [
  body('name').isLength({ min: 1, max: 100 }).trim(),
  body('description').optional().isLength({ max: 500 }).trim(),
  body('isPublic').optional().isBoolean(),
  body('isCollaborative').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, description, isPublic = false, isCollaborative = false } = req.body;
    const userId = req.user.userId;

    const nestId = uuidv4();
    const result = await db.query(
      `INSERT INTO nests (id, user_id, name, description, is_public, is_collaborative, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       RETURNING *`,
      [nestId, userId, name, description, isPublic, isCollaborative]
    );

    const nest = result.rows[0];

    res.status(201).json({
      message: 'Nest created successfully',
      nest: {
        id: nest.id,
        name: nest.name,
        description: nest.description,
        isPublic: nest.is_public,
        isCollaborative: nest.is_collaborative,
        createdAt: nest.created_at
      }
    });

  } catch (error) {
    console.error('Create nest error:', error);
    res.status(500).json({
      error: 'Failed to create nest',
      message: 'Unable to create nest'
    });
  }
});

// Get nest by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `SELECT n.*, u.username, u.display_name, u.profile_image_url
       FROM nests n
       JOIN users u ON n.user_id = u.id
       WHERE n.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Nest not found'
      });
    }

    const nest = result.rows[0];

    // Get nest content
    const contentResult = await db.query(
      `SELECT c.id, c.title, c.description, c.content_type, c.file_url,
              c.thumbnail_url, c.duration, c.like_count, c.use_count,
              c.view_count, c.created_at,
              array_agg(t.name) as tags
       FROM nest_content nc
       JOIN content c ON nc.content_id = c.id
       LEFT JOIN content_tags ct ON c.id = ct.content_id
       LEFT JOIN tags t ON ct.tag_id = t.id
       WHERE nc.nest_id = $1
       GROUP BY c.id, c.title, c.description, c.content_type, c.file_url,
                c.thumbnail_url, c.duration, c.like_count, c.use_count,
                c.view_count, c.created_at
       ORDER BY nc.added_at DESC`,
      [id]
    );

    res.json({
      nest: {
        id: nest.id,
        name: nest.name,
        description: nest.description,
        isPublic: nest.is_public,
        isCollaborative: nest.is_collaborative,
        coverImageUrl: nest.cover_image_url,
        createdAt: nest.created_at,
        updatedAt: nest.updated_at,
        owner: {
          username: nest.username,
          displayName: nest.display_name,
          profileImageUrl: nest.profile_image_url
        },
        content: contentResult.rows
      }
    });

  } catch (error) {
    console.error('Get nest error:', error);
    res.status(500).json({
      error: 'Failed to get nest',
      message: 'Unable to retrieve nest'
    });
  }
});

// Update nest
router.put('/:id', authMiddleware, [
  body('name').optional().isLength({ min: 1, max: 100 }).trim(),
  body('description').optional().isLength({ max: 500 }).trim(),
  body('isPublic').optional().isBoolean(),
  body('isCollaborative').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const userId = req.user.userId;
    const { name, description, isPublic, isCollaborative } = req.body;

    // Check if user owns the nest
    const ownershipResult = await db.query(
      'SELECT user_id FROM nests WHERE id = $1',
      [id]
    );

    if (ownershipResult.rows.length === 0) {
      return res.status(404).json({
        error: 'Nest not found'
      });
    }

    if (ownershipResult.rows[0].user_id !== userId) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only update your own nests'
      });
    }

    // Update nest
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    if (name) {
      updateFields.push(`name = $${paramCount++}`);
      values.push(name);
    }
    if (description !== undefined) {
      updateFields.push(`description = $${paramCount++}`);
      values.push(description);
    }
    if (isPublic !== undefined) {
      updateFields.push(`is_public = $${paramCount++}`);
      values.push(isPublic);
    }
    if (isCollaborative !== undefined) {
      updateFields.push(`is_collaborative = $${paramCount++}`);
      values.push(isCollaborative);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        error: 'No fields to update'
      });
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(id);

    const result = await db.query(
      `UPDATE nests SET ${updateFields.join(', ')} 
       WHERE id = $${paramCount}
       RETURNING *`,
      values
    );

    const nest = result.rows[0];
    res.json({
      message: 'Nest updated successfully',
      nest: {
        id: nest.id,
        name: nest.name,
        description: nest.description,
        isPublic: nest.is_public,
        isCollaborative: nest.is_collaborative,
        updatedAt: nest.updated_at
      }
    });

  } catch (error) {
    console.error('Update nest error:', error);
    res.status(500).json({
      error: 'Failed to update nest',
      message: 'Unable to update nest'
    });
  }
});

// Delete nest
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Check if user owns the nest
    const ownershipResult = await db.query(
      'SELECT user_id FROM nests WHERE id = $1',
      [id]
    );

    if (ownershipResult.rows.length === 0) {
      return res.status(404).json({
        error: 'Nest not found'
      });
    }

    if (ownershipResult.rows[0].user_id !== userId) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only delete your own nests'
      });
    }

    // Delete nest (cascade will handle nest_content)
    await db.query('DELETE FROM nests WHERE id = $1', [id]);

    res.json({
      message: 'Nest deleted successfully'
    });

  } catch (error) {
    console.error('Delete nest error:', error);
    res.status(500).json({
      error: 'Failed to delete nest',
      message: 'Unable to delete nest'
    });
  }
});

// Add content to nest
router.post('/:id/content', authMiddleware, [
  body('contentId').isUUID()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const { contentId } = req.body;
    const userId = req.user.userId;

    // Check if user owns the nest
    const ownershipResult = await db.query(
      'SELECT user_id FROM nests WHERE id = $1',
      [id]
    );

    if (ownershipResult.rows.length === 0) {
      return res.status(404).json({
        error: 'Nest not found'
      });
    }

    if (ownershipResult.rows[0].user_id !== userId) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only add content to your own nests'
      });
    }

    // Check if content exists
    const contentResult = await db.query(
      'SELECT id FROM content WHERE id = $1',
      [contentId]
    );

    if (contentResult.rows.length === 0) {
      return res.status(404).json({
        error: 'Content not found'
      });
    }

    // Add content to nest
    await db.query(
      'INSERT INTO nest_content (nest_id, content_id) VALUES ($1, $2)',
      [id, contentId]
    );

    res.json({
      message: 'Content added to nest successfully'
    });

  } catch (error) {
    console.error('Add content to nest error:', error);
    res.status(500).json({
      error: 'Failed to add content to nest',
      message: 'Unable to add content to nest'
    });
  }
});

// Remove content from nest
router.delete('/:id/content/:contentId', authMiddleware, async (req, res) => {
  try {
    const { id, contentId } = req.params;
    const userId = req.user.userId;

    // Check if user owns the nest
    const ownershipResult = await db.query(
      'SELECT user_id FROM nests WHERE id = $1',
      [id]
    );

    if (ownershipResult.rows.length === 0) {
      return res.status(404).json({
        error: 'Nest not found'
      });
    }

    if (ownershipResult.rows[0].user_id !== userId) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only remove content from your own nests'
      });
    }

    // Remove content from nest
    await db.query(
      'DELETE FROM nest_content WHERE nest_id = $1 AND content_id = $2',
      [id, contentId]
    );

    res.json({
      message: 'Content removed from nest successfully'
    });

  } catch (error) {
    console.error('Remove content from nest error:', error);
    res.status(500).json({
      error: 'Failed to remove content from nest',
      message: 'Unable to remove content from nest'
    });
  }
});

module.exports = router;

