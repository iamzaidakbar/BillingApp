import { Router } from 'express';
import roomController from '../controllers/room.controller';
import { validateObjectId } from '../../middleware/validateObjectId';
import { requireAdmin, requireRole } from '../../middleware/authorize';

const router = Router();

/**
 * @route   POST /api/hotel/rooms/create
 * @desc    Create a new room
 * @access  Protected (Admin only)
 */
router.post('/create', requireAdmin, roomController.create);

/**
 * @route   GET /api/hotel/rooms/list
 * @desc    Get all rooms
 * @access  Protected (Admin/Staff)
 */
router.get('/list', requireRole(['admin', 'staff']), roomController.list);

/**
 * @route   GET /api/hotel/rooms/with-occupants
 * @desc    Get all rooms with occupant information
 * @access  Protected (Admin/Staff)
 */
router.get('/with-occupants', requireRole(['admin', 'staff']), roomController.getWithOccupants);

/**
 * @route   PATCH /api/hotel/rooms/:id/status
 * @desc    Update room status
 * @access  Protected (Admin only)
 */
router.patch('/:id/status', requireAdmin, validateObjectId('id'), roomController.updateStatus);

/**
 * @route   PUT /api/hotel/rooms/:id
 * @desc    Update room details
 * @access  Protected (Admin only)
 */
router.put('/:id', requireAdmin, validateObjectId('id'), roomController.update);

export default router;

