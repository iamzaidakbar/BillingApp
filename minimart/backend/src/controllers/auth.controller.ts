import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import Admin from '../models/Admin';
import auditLogService from '../services/auditLog.service';
import { LoginDTO, SignupDTO, ForgotPasswordDTO, ResetPasswordDTO, UpdateProfileDTO, CreateStaffDTO, UpdateStaffDTO, JWTPayload, AuthRequest } from '../types/auth.types';
import { sendPasswordResetEmail, isEmailConfigured } from '../utils/email';
import { getClientIp, getUserAgent } from '../utils/audit';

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

      // Generate JWT token with role
      const payload: JWTPayload = {
        adminId: admin._id.toString(),
        username: admin.username,
        role: admin.role,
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
          role: admin.role,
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

      // Find admin by username with role 'admin' and active status (password is excluded by default, need to select it)
      const admin = await Admin.findOne({
        username: username.toLowerCase().trim(),
        role: 'admin',
        isActive: true,
      }).select('+password');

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

      // Generate JWT token with role
      const payload: JWTPayload = {
        adminId: admin._id.toString(),
        username: admin.username,
        role: admin.role,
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
          role: admin.role,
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
  async me(req: Request & AuthRequest, res: Response): Promise<void> {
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
          role: admin.role,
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
  async updateProfile(req: Request & AuthRequest, res: Response): Promise<void> {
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
          role: admin.role,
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

  /**
   * POST /api/auth/staff/login
   * Staff login endpoint
   */
  async loginStaff(req: Request, res: Response): Promise<void> {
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

      // Find staff by username with role 'staff' and active status
      const staff = await Admin.findOne({
        username: username.toLowerCase().trim(),
        role: 'staff',
        isActive: true,
      }).select('+password');

      if (!staff) {
        res.status(401).json({
          success: false,
          error: 'Authentication Error',
          message: 'Invalid username or password',
        });
        return;
      }

      // Compare password
      const isPasswordValid = await staff.comparePassword(password);
      if (!isPasswordValid) {
        res.status(401).json({
          success: false,
          error: 'Authentication Error',
          message: 'Invalid username or password',
        });
        return;
      }

      // Generate JWT token with role
      const payload: JWTPayload = {
        adminId: staff._id.toString(),
        username: staff.username,
        role: staff.role,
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
          username: staff.username,
          role: staff.role,
        },
        message: 'Login successful',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to login';
      console.error('Staff login error:', error);
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/auth/staff/create
   * Create staff member (admin only)
   */
  async createStaff(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { username, password, nickname, email, phone } = req.body as CreateStaffDTO;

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

      // Check if username already exists
      const existingStaff = await Admin.findOne({ username: username.toLowerCase().trim() });
      if (existingStaff) {
        res.status(409).json({
          success: false,
          error: 'Conflict',
          message: 'Username already exists',
        });
        return;
      }

      // Create new staff member
      const staff = new Admin({
        username: username.toLowerCase().trim(),
        password: password, // Will be hashed by pre-save hook
        role: 'staff',
        createdBy: req.admin?.adminId,
        nickname,
        email,
        phone,
      });

      await staff.save();

      // Log audit action
      if (req.admin?.adminId && req.admin?.role) {
        try {
          await auditLogService.logAction({
            userId: req.admin.adminId,
            userRole: req.admin.role,
            action: 'create',
            resourceType: 'Staff',
            resourceId: staff._id.toString(),
            changes: { after: { username: staff.username, role: staff.role } },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('Failed to log audit action:', auditError);
        }
      }

      res.status(201).json({
        success: true,
        staff: {
          _id: staff._id.toString(),
          username: staff.username,
          role: staff.role,
          nickname: staff.nickname,
          email: staff.email,
          phone: staff.phone,
          createdAt: staff.createdAt,
        },
        message: 'Staff member created successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create staff member';
      console.error('Create staff error:', error);
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/auth/staff
   * Get all staff members (admin only)
   */
  async getAllStaff(req: Request, res: Response): Promise<void> {
    try {
      const staff = await Admin.find({ role: 'staff' })
        .select('-password')
        .populate('createdBy', 'username')
        .populate('deletedBy', 'username')
        .sort({ createdAt: -1 });

      res.json({
        success: true,
        staff: staff.map((s) => ({
          _id: s._id.toString(),
          username: s.username,
          nickname: s.nickname,
          email: s.email,
          phone: s.phone,
          role: s.role,
          isActive: s.isActive,
          createdBy: s.createdBy ? (typeof s.createdBy === 'object' ? { _id: s.createdBy._id.toString(), username: (s.createdBy as any).username } : s.createdBy) : null,
          deletedBy: s.deletedBy ? (typeof s.deletedBy === 'object' ? { _id: s.deletedBy._id.toString(), username: (s.deletedBy as any).username } : s.deletedBy) : null,
          deletedAt: s.deletedAt,
          createdAt: s.createdAt,
          updatedAt: s.updatedAt,
        })),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch staff members';
      console.error('Get all staff error:', error);
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/auth/staff/:id
   * Get staff member by ID (admin only)
   */
  async getStaffById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const staff = await Admin.findOne({ _id: id, role: 'staff' })
        .select('-password')
        .populate('createdBy', 'username')
        .populate('deletedBy', 'username');

      if (!staff) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Staff member not found',
        });
        return;
      }

      res.json({
        success: true,
        staff: {
          _id: staff._id.toString(),
          username: staff.username,
          nickname: staff.nickname,
          email: staff.email,
          phone: staff.phone,
          role: staff.role,
          isActive: staff.isActive,
          createdBy: staff.createdBy ? (typeof staff.createdBy === 'object' ? { _id: staff.createdBy._id.toString(), username: (staff.createdBy as any).username } : staff.createdBy) : null,
          deletedBy: staff.deletedBy ? (typeof staff.deletedBy === 'object' ? { _id: staff.deletedBy._id.toString(), username: (staff.deletedBy as any).username } : staff.deletedBy) : null,
          deletedAt: staff.deletedAt,
          createdAt: staff.createdAt,
          updatedAt: staff.updatedAt,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch staff member';
      console.error('Get staff by ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * PUT /api/auth/staff/:id
   * Update staff member (admin only)
   */
  async updateStaff(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updateData: UpdateStaffDTO = req.body;

      // Validate email format if provided
      if (updateData.email && !/^\S+@\S+\.\S+$/.test(updateData.email)) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Please provide a valid email address',
        });
        return;
      }

      const staff = await Admin.findOne({ _id: id, role: 'staff' });

      if (!staff) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Staff member not found',
        });
        return;
      }

      // Update fields
      if (updateData.nickname !== undefined) staff.nickname = updateData.nickname;
      if (updateData.email !== undefined) staff.email = updateData.email;
      if (updateData.phone !== undefined) staff.phone = updateData.phone;

      await staff.save();

      res.json({
        success: true,
        staff: {
          _id: staff._id.toString(),
          username: staff.username,
          nickname: staff.nickname,
          email: staff.email,
          phone: staff.phone,
          role: staff.role,
          isActive: staff.isActive,
          createdAt: staff.createdAt,
          updatedAt: staff.updatedAt,
        },
        message: 'Staff member updated successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update staff member';
      console.error('Update staff error:', error);
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * DELETE /api/auth/staff/:id
   * Soft delete staff member (admin only)
   */
  async deleteStaff(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      // Prevent self-deletion
      if (req.admin?.adminId === id) {
        res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Cannot delete your own account',
        });
        return;
      }

      const staff = await Admin.findOne({ _id: id, role: 'staff' });

      if (!staff) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Staff member not found',
        });
        return;
      }

      // Soft delete
      staff.isActive = false;
      staff.deletedAt = new Date();
      staff.deletedBy = req.admin?.adminId as any;

      await staff.save();

      // Log audit action
      if (req.admin?.adminId && req.admin?.role) {
        try {
          await auditLogService.logAction({
            userId: req.admin.adminId,
            userRole: req.admin.role,
            action: 'delete',
            resourceType: 'Staff',
            resourceId: staff._id.toString(),
            changes: { before: { username: staff.username, isActive: true } },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('Failed to log audit action:', auditError);
        }
      }

      res.json({
        success: true,
        message: 'Staff member deleted successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete staff member';
      console.error('Delete staff error:', error);
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default authController;
