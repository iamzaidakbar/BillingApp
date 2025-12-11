import { Router } from 'express';
import roomController from '../controllers/room.controller';
import { validateObjectId } from '../../middleware/validateObjectId';

const router = Router();

/**
 * @route   POST /api/hotel/rooms/create
 * @desc    Create a new room
 * @access  Protected (JWT)
 */
router.post('/create', roomController.create);

/**
 * @route   GET /api/hotel/rooms/list
 * @desc    Get all rooms
 * @access  Protected (JWT)
 */
router.get('/list', roomController.list);

/**
 * @route   GET /api/hotel/rooms/with-occupants
 * @desc    Get all rooms with occupant information
 * @access  Protected (JWT)
 */
router.get('/with-occupants', roomController.getWithOccupants);

/**
 * @route   PATCH /api/hotel/rooms/:id/status
 * @desc    Update room status
 * @access  Protected (JWT)
 */
router.patch('/:id/status', validateObjectId('id'), roomController.updateStatus);

/**
 * @route   PUT /api/hotel/rooms/:id
 * @desc    Update room details
 * @access  Protected (JWT)
 */
router.put('/:id', validateObjectId('id'), roomController.update);

export default router;

