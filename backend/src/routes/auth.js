const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

const db = require('../database/connection');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Register
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('username').isLength({ min: 3, max: 50 }).trim(),
  body('displayName').isLength({ min: 1, max: 100 }).trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, password, username, displayName } = req.body;

    // Check if user already exists
    const existingUser = await db.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [email, username]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        error: 'User already exists',
        message: 'Email or username already registered'
      });
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user
    const userId = uuidv4();
    const result = await db.query(
      `INSERT INTO users (id, email, password_hash, username, display_name, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING id, email, username, display_name, created_at`,
      [userId, email, hashedPassword, username, displayName]
    );

    const user = result.rows[0];

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.display_name,
        createdAt: user.created_at
      },
      token
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      error: 'Registration failed',
      message: 'Unable to create user account'
    });
  }
});

// Login
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find user
    const result = await db.query(
      `SELECT id, email, password_hash, username, display_name, 
              profile_image_url, banner_image_url, bio, is_verified,
              followers_count, following_count, designs_count, nests_count
       FROM users WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Email or password is incorrect'
      });
    }

    const user = result.rows[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Email or password is incorrect'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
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
        nestsCount: user.nests_count
      },
      token
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Login failed',
      message: 'Unable to authenticate user'
    });
  }
});

// Google OAuth (placeholder - implement with Google OAuth library)
router.post('/google', async (req, res) => {
  try {
    const { googleId, email, displayName, profileImageUrl } = req.body;

    // Check if user exists
    let result = await db.query(
      'SELECT id, email, username, display_name FROM users WHERE google_id = $1',
      [googleId]
    );

    let user;
    if (result.rows.length === 0) {
      // Create new user
      const userId = uuidv4();
      const username = displayName?.split(' ')[0] || email.split('@')[0];
      
      result = await db.query(
        `INSERT INTO users (id, google_id, email, username, display_name, profile_image_url, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         RETURNING id, email, username, display_name, profile_image_url`,
        [userId, googleId, email, username, displayName, profileImageUrl]
      );
    }

    user = result.rows[0];

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Google authentication successful',
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.display_name,
        profileImageUrl: user.profile_image_url
      },
      token
    });

  } catch (error) {
    console.error('Google auth error:', error);
    res.status(500).json({
      error: 'Google authentication failed',
      message: 'Unable to authenticate with Google'
    });
  }
});

// Get current user
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, email, username, display_name, profile_image_url, 
              banner_image_url, bio, is_verified, followers_count, 
              following_count, designs_count, nests_count, created_at
       FROM users WHERE id = $1`,
      [req.user.userId]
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
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to get user',
      message: 'Unable to retrieve user information'
    });
  }
});

// Update profile
router.put('/profile', authMiddleware, [
  body('username').optional().isLength({ min: 3, max: 50 }).trim(),
  body('displayName').optional().isLength({ min: 1, max: 100 }).trim(),
  body('bio').optional().isLength({ max: 500 }).trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { username, displayName, bio } = req.body;
    const userId = req.user.userId;

    // Check if username is taken (if provided)
    if (username) {
      const existingUser = await db.query(
        'SELECT id FROM users WHERE username = $1 AND id != $2',
        [username, userId]
      );
      if (existingUser.rows.length > 0) {
        return res.status(409).json({
          error: 'Username taken',
          message: 'This username is already in use'
        });
      }
    }

    // Update user
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    if (username) {
      updateFields.push(`username = $${paramCount++}`);
      values.push(username);
    }
    if (displayName) {
      updateFields.push(`display_name = $${paramCount++}`);
      values.push(displayName);
    }
    if (bio !== undefined) {
      updateFields.push(`bio = $${paramCount++}`);
      values.push(bio);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        error: 'No fields to update'
      });
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(userId);

    const result = await db.query(
      `UPDATE users SET ${updateFields.join(', ')} 
       WHERE id = $${paramCount}
       RETURNING id, email, username, display_name, bio, updated_at`,
      values
    );

    const user = result.rows[0];
    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.display_name,
        bio: user.bio,
        updatedAt: user.updated_at
      }
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      error: 'Profile update failed',
      message: 'Unable to update user profile'
    });
  }
});

// Logout (client-side token removal)
router.post('/logout', authMiddleware, (req, res) => {
  res.json({
    message: 'Logout successful'
  });
});

module.exports = router;

