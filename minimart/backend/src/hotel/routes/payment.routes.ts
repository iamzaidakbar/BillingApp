import { Router } from 'express';
import paymentController from '../controllers/payment.controller';
import { validateObjectId } from '../../middleware/validateObjectId';

const router = Router();

/**
 * @route   POST /api/hotel/payments/add
 * @desc    Add payment to a booking
 * @access  Protected (JWT)
 */
router.post('/add', paymentController.add);

/**
 * @route   GET /api/hotel/payments/for-booking/:bookingId
 * @desc    Get all payments for a booking
 * @access  Protected (JWT)
 */
router.get('/for-booking/:bookingId', validateObjectId('bookingId'), paymentController.getByBookingId);

export default router;

