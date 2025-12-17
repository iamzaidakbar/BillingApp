import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import Admin from '../models/Admin';
import { LoginDTO, SignupDTO, ForgotPasswordDTO, ResetPasswordDTO, UpdateProfileDTO } from '../types/auth.types';
import { sendPasswordResetEmail, isEmailConfigured } from '../utils/email';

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
          _id: admin._id.toString(),
          username: admin.username,
          nickname: admin.nickname,
          email: admin.email,
          phone: admin.phone,
          gender: admin.gender,
          bio: admin.bio,
          profileImage: admin.profileImage,
          github: admin.github,
          linkedin: admin.linkedin,
          portfolio: admin.portfolio,
          favorites: admin.favorites,
          createdAt: admin.createdAt,
          updatedAt: admin.updatedAt,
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

  /**
   * POST /api/auth/forgot-password
   * Request password reset
   */
  async forgotPassword(req: Request, res: Response): Promise<void> {
    try {
      const { username } = req.body as ForgotPasswordDTO;

      if (!username || typeof username !== 'string' || username.trim() === '') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Username is required',
        });
        return;
      }

      // Find admin by username
      const admin = await Admin.findOne({ username: username.toLowerCase().trim() });

      // Always return success to prevent username enumeration
      if (!admin) {
        res.json({
          success: true,
          message: 'If an account with that username exists, a password reset email has been sent.',
        });
        return;
      }

      // Check if email is configured
      if (!isEmailConfigured()) {
        res.status(503).json({
          success: false,
          error: 'Service Unavailable',
          message: 'Email service is not configured. Please contact administrator.',
        });
        return;
      }

      // Check if admin has an email
      if (!admin.email) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'No email address associated with this account. Please contact administrator.',
        });
        return;
      }

      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

      // Set reset token and expiration (1 hour)
      admin.resetPasswordToken = resetTokenHash;
      admin.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
      await admin.save({ validateBeforeSave: false });

      try {
        // Send email
        await sendPasswordResetEmail(admin.email, resetToken, admin.username);

        res.json({
          success: true,
          message: 'Password reset email sent successfully',
        });
      } catch (emailError) {
        // If email fails, clear the reset token
        admin.resetPasswordToken = undefined;
        admin.resetPasswordExpires = undefined;
        await admin.save({ validateBeforeSave: false });

        console.error('Error sending password reset email:', emailError);
        res.status(500).json({
          success: false,
          error: 'Server Error',
          message: 'Failed to send password reset email. Please try again later.',
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to process password reset request';
      console.error('Forgot password error:', error);
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/auth/reset-password
   * Reset password with token
   */
  async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const { token, newPassword } = req.body as ResetPasswordDTO;

      if (!token || typeof token !== 'string') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Reset token is required',
        });
        return;
      }

      if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Password must be at least 6 characters',
        });
        return;
      }

      // Hash the token to compare with stored hash
      const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');

      // Find admin with valid reset token
      const admin = await Admin.findOne({
        resetPasswordToken: resetTokenHash,
        resetPasswordExpires: { $gt: new Date() },
      }).select('+password');

      if (!admin) {
        res.status(400).json({
          success: false,
          error: 'Invalid Token',
          message: 'Password reset token is invalid or has expired',
        });
        return;
      }

      // Update password
      admin.password = newPassword;
      admin.resetPasswordToken = undefined;
      admin.resetPasswordExpires = undefined;
      await admin.save();

      res.json({
        success: true,
        message: 'Password has been reset successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to reset password';
      console.error('Reset password error:', error);
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * PUT /api/auth/profile
   * Update admin profile
   */
  async updateProfile(req: Request & { admin?: { adminId: string; username: string } }, res: Response): Promise<void> {
    try {
      if (!req.admin) {
        res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Not authenticated',
        });
        return;
      }

      const updateData: UpdateProfileDTO = req.body;

      // Validate email format if provided
      if (updateData.email && !/^\S+@\S+\.\S+$/.test(updateData.email)) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Please provide a valid email address',
        });
        return;
      }

      // Validate bio length if provided
      if (updateData.bio && updateData.bio.length > 500) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Bio cannot exceed 500 characters',
        });
        return;
      }

      // Validate nickname length if provided
      if (updateData.nickname && updateData.nickname.length > 50) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Nickname cannot exceed 50 characters',
        });
        return;
      }

      // Find admin
      const admin = await Admin.findById(req.admin.adminId);
      if (!admin) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Admin not found',
        });
        return;
      }

      // Profile image is uploaded from frontend to Cloudinary
      // We just accept the URL here

      // Update fields
      if (updateData.nickname !== undefined) admin.nickname = updateData.nickname;
      if (updateData.email !== undefined) admin.email = updateData.email;
      if (updateData.phone !== undefined) admin.phone = updateData.phone;
      if (updateData.gender !== undefined) admin.gender = updateData.gender;
      if (updateData.bio !== undefined) admin.bio = updateData.bio;
      if (updateData.profileImage !== undefined) admin.profileImage = updateData.profileImage;
      if (updateData.github !== undefined) admin.github = updateData.github;
      if (updateData.linkedin !== undefined) admin.linkedin = updateData.linkedin;
      if (updateData.portfolio !== undefined) admin.portfolio = updateData.portfolio;

      await admin.save();

      res.json({
        success: true,
        admin: {
          _id: admin._id.toString(),
          username: admin.username,
          nickname: admin.nickname,
          email: admin.email,
          phone: admin.phone,
          gender: admin.gender,
          bio: admin.bio,
          profileImage: admin.profileImage,
          github: admin.github,
          linkedin: admin.linkedin,
          portfolio: admin.portfolio,
          favorites: admin.favorites,
          createdAt: admin.createdAt,
          updatedAt: admin.updatedAt,
        },
        message: 'Profile updated successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile';
      console.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default authController;
