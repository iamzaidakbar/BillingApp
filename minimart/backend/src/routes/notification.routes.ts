import { Router } from 'express';
import notificationController from '../controllers/notification.controller';
import { validateObjectId } from '../middleware/validateObjectId';

const router = Router();

/**
 * @route   GET /api/notifications
 * @desc    Get all notifications
 * @access  Protected (JWT)
 */
router.get('/', notificationController.getAll);

/**
 * @route   GET /api/notifications/filtered
 * @desc    Get filtered notifications with pagination
 * @access  Protected (JWT)
 */
router.get('/filtered', notificationController.getFiltered);

/**
 * @route   PATCH /api/notifications/read-all
 * @desc    Mark all notifications as read
 * @access  Protected (JWT)
 */
router.patch('/read-all', notificationController.markAllAsRead);

/**
 * @route   PATCH /api/notifications/:id/read
 * @desc    Mark notification as read
 * @access  Protected (JWT)
 */
router.patch('/:id/read', validateObjectId('id'), notificationController.markAsRead);

/**
 * @route   DELETE /api/notifications/:id
 * @desc    Delete a notification
 * @access  Protected (JWT)
 */
router.delete('/:id', validateObjectId('id'), notificationController.delete);

/**
 * @route   POST /api/notifications/check-overdue
 * @desc    Manually trigger overdue checkout check
 * @access  Protected (JWT)
 */
router.post('/check-overdue', notificationController.checkOverdue);

export default router;

