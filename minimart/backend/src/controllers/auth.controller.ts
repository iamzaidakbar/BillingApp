import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin';
import { LoginDTO, SignupDTO } from '../types/auth.types';

const JWT_SECRET: string = process.env.JWT_SECRET || 'fallback-secret-change-in-production';
const JWT_EXPIRES_IN: string = process.env.JWT_EXPIRES_IN || '7d';
const SIGNUP_SECRET: string | undefined = process.env.SIGNUP_SECRET;

export const authController = {
  /**
   * POST /api/auth/signup
   * Admin signup endpoint
   * Only allows signup if no admin exists, OR if SIGNUP_SECRET is provided and matches
   */
  async signup(req: Request, res: Response): Promise<void> {
    try {
      const { username, password, signupSecret } = req.body as SignupDTO;

      // Validation
      if (!username || typeof username !== 'string' || username.trim() === '') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Username is required',
        });
        return;
      }

      if (username.trim().length < 3) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Username must be at least 3 characters',
        });
        return;
      }

      if (!password || typeof password !== 'string' || password === '') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Password is required',
        });
        return;
      }

      if (password.length < 6) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Password must be at least 6 characters',
        });
        return;
      }

      // Check if SIGNUP_SECRET is required
      if (SIGNUP_SECRET) {
        if (!signupSecret || signupSecret !== SIGNUP_SECRET) {
          res.status(403).json({
            success: false,
            error: 'Forbidden',
            message: 'Invalid signup secret',
          });
          return;
        }
      } else {
        // If no SIGNUP_SECRET is set, only allow signup if no admin exists
        const adminCount = await Admin.countDocuments();
        if (adminCount > 0) {
          res.status(403).json({
            success: false,
            error: 'Forbidden',
            message: 'Signup disabled — admin already created',
          });
          return;
        }
      }

      // Check if username already exists
      const existingAdmin = await Admin.findOne({ username: username.toLowerCase().trim() });
      if (existingAdmin) {
        res.status(409).json({
          success: false,
          error: 'Conflict',
          message: 'Username already exists',
        });
        return;
      }

      // Create new admin
      const admin = new Admin({
        username: username.toLowerCase().trim(),
        password: password, // Will be hashed by pre-save hook
      });

      await admin.save();

      // Generate JWT token
      const payload = {
        adminId: admin._id.toString(),
        username: admin.username,
      };
      const token = jwt.sign(
        payload,
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions
      );

      res.status(201).json({
        success: true,
        token,
        admin: {
          username: admin.username,
        },
        message: 'Admin account created successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create admin account';
      console.error('Signup error:', error);
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/auth/login
   * Admin login endpoint
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { username, password } = req.body as LoginDTO;

      // Validation
      if (!username || typeof username !== 'string' || username.trim() === '') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Username is required',
        });
        return;
      }

      if (!password || typeof password !== 'string' || password === '') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Password is required',
        });
        return;
      }

      // Find admin by username (password is excluded by default, need to select it)
      const admin = await Admin.findOne({ username: username.toLowerCase().trim() })
        .select('+password');

      if (!admin) {
        res.status(401).json({
          success: false,
          error: 'Authentication Error',
          message: 'Invalid username or password',
        });
        return;
      }

      // Compare password
      const isPasswordValid = await admin.comparePassword(password);
      if (!isPasswordValid) {
        res.status(401).json({
          success: false,
          error: 'Authentication Error',
          message: 'Invalid username or password',
        });
        return;
      }

      // Generate JWT token
      const payload = {
        adminId: admin._id.toString(),
        username: admin.username,
      };
      const token = jwt.sign(
        payload,
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions
      );

      res.json({
        success: true,
        token,
        admin: {
          username: admin.username,
        },
        message: 'Login successful',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to login';
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/auth/logout
   * Logout endpoint (client-side token removal, but kept for consistency)
   */
  async logout(_req: Request, res: Response): Promise<void> {
    res.json({
      success: true,
      message: 'Logout successful',
    });
  },

  /**
   * GET /api/auth/me
   * Get current authenticated admin info
   */
  async me(req: Request & { admin?: { adminId: string; username: string } }, res: Response): Promise<void> {
    try {
      if (!req.admin) {
        res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Not authenticated',
        });
        return;
      }

      const admin = await Admin.findById(req.admin.adminId).select('-password');
      if (!admin) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Admin not found',
        });
        return;
      }

      res.json({
        success: true,
        admin: {
          username: admin.username,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch admin info';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default authController;
