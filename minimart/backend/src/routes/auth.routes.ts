import { Router } from 'express';
import authController from '../controllers/auth.controller';
import { authMiddleware } from '../middleware/auth';
import { requireAdmin } from '../middleware/authorize';

const router = Router();

/**
 * @route   POST /api/auth/signup
 * @desc    Admin signup (only if no admin exists OR SIGNUP_SECRET provided)
 * @access  Public
 */
router.post('/signup', authController.signup);

/**
 * @route   POST /api/auth/login
 * @desc    Admin login
 * @access  Public
 */
router.post('/login', authController.login);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout (client-side token removal)
 * @access  Public
 */
router.post('/logout', authController.logout);

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Request password reset
 * @access  Public
 */
router.post('/forgot-password', authController.forgotPassword);

/**
 * @route   POST /api/auth/reset-password
 * @desc    Reset password with token
 * @access  Public
 */
router.post('/reset-password', authController.resetPassword);

/**
 * @route   GET /api/auth/me
 * @desc    Get current authenticated admin info
 * @access  Protected
 */
router.get('/me', authMiddleware, authController.me);

/**
 * @route   PUT /api/auth/profile
 * @desc    Update admin/staff profile (staff can update own profile)
 * @access  Protected
 */
router.put('/profile', authMiddleware, authController.updateProfile);

/**
 * @route   POST /api/auth/staff/login
 * @desc    Staff login
 * @access  Public
 */
router.post('/staff/login', authController.loginStaff);

/**
 * @route   POST /api/auth/staff/create
 * @desc    Create staff member
 * @access  Protected (Admin only)
 */
router.post('/staff/create', authMiddleware, requireAdmin, authController.createStaff);

/**
 * @route   GET /api/auth/staff
 * @desc    Get all staff members
 * @access  Protected (Admin only)
 */
router.get('/staff', authMiddleware, requireAdmin, authController.getAllStaff);

/**
 * @route   GET /api/auth/staff/:id
 * @desc    Get staff member by ID
 * @access  Protected (Admin only)
 */
router.get('/staff/:id', authMiddleware, requireAdmin, authController.getStaffById);

/**
 * @route   PUT /api/auth/staff/:id
 * @desc    Update staff member
 * @access  Protected (Admin only)
 */
router.put('/staff/:id', authMiddleware, requireAdmin, authController.updateStaff);

/**
 * @route   DELETE /api/auth/staff/:id
 * @desc    Delete staff member (soft delete)
 * @access  Protected (Admin only)
 */
router.delete('/staff/:id', authMiddleware, requireAdmin, authController.deleteStaff);

export default router;
