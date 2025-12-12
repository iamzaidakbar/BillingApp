import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth';
import stayReportController from '../controllers/stayReport.controller';
import timelineController from '../controllers/timeline.controller';
import reportController from '../controllers/report.controller';
import analyticsController from '../controllers/analytics.controller';
import aadhaarController from '../controllers/aadhaar.controller';

const router = Router();

/**
 * @route   GET /api/hotel/reports/stays
 * @desc    Get all stay reports with pagination and filters
 * @access  Protected (JWT)
 */
router.get('/stays', authMiddleware, stayReportController.getAll);

/**
 * @route   GET /api/hotel/reports/timeline
 * @desc    Get timeline data for all rooms with their bookings
 * @access  Protected (JWT)
 */
router.get('/timeline', authMiddleware, timelineController.getTimeline);

/**
 * @route   GET /api/hotel/reports/summary
 * @desc    Get hotel reports summary
 * @access  Protected (JWT)
 */
router.get('/summary', authMiddleware, reportController.getSummary);

/**
 * @route   GET /api/hotel/reports/analytics/v2
 * @desc    Get advanced analytics V2
 * @access  Protected (JWT)
 */
router.get('/analytics/v2', authMiddleware, analyticsController.getV2);

/**
 * @route   POST /api/hotel/reports/verify-aadhaar
 * @desc    Verify Aadhaar number
 * @access  Protected (JWT)
 */
router.post('/verify-aadhaar', authMiddleware, aadhaarController.verify);

export default router;

