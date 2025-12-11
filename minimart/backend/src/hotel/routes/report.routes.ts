import { Router } from 'express';
import stayReportController from '../controllers/stayReport.controller';
import timelineController from '../controllers/timeline.controller';

const router = Router();

/**
 * @route   GET /api/hotel/reports/stays
 * @desc    Get all stay reports with pagination and filters
 * @access  Protected (JWT)
 */
router.get('/stays', stayReportController.getAll);

/**
 * @route   GET /api/hotel/reports/timeline
 * @desc    Get timeline data for all rooms with their bookings
 * @access  Protected (JWT)
 */
router.get('/timeline', timelineController.getTimeline);

export default router;

