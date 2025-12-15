import { Router } from 'express';
import bookingController from '../controllers/booking.controller';
import roomChargeController from '../controllers/roomCharge.controller';
import { authMiddleware } from '../../middleware/auth';
import { validateObjectId } from '../../middleware/validateObjectId';

const router = Router();

/**
 * @route   POST /api/hotel/bookings/checkin
 * @desc    Check-in a customer
 * @access  Protected (JWT)
 */
router.post('/checkin', bookingController.checkIn);

/**
 * @route   POST /api/hotel/bookings/checkout
 * @desc    Check-out a customer
 * @access  Protected (JWT)
 */
router.post('/checkout', bookingController.checkOut);

/**
 * @route   POST /api/hotel/bookings/:id/early-checkout
 * @desc    Early checkout - Adjust room charges based on actual stay duration
 * @access  Protected (JWT)
 */
router.post('/:id/early-checkout', validateObjectId('id'), bookingController.earlyCheckout);

/**
 * @route   GET /api/hotel/bookings/active
 * @desc    Get active bookings
 * @access  Protected (JWT)
 */
router.get('/active', bookingController.getActive);

/**
 * @route   GET /api/hotel/bookings/history
 * @desc    Get booking history
 * @access  Protected (JWT)
 */
router.get('/history', bookingController.getHistory);

/**
 * @route   GET /api/hotel/bookings?status=ACTIVE|CHECKED_OUT|CANCELLED
 * @desc    Get all bookings with optional status filter
 * @access  Protected (JWT)
 */
router.get('/', bookingController.getAll);

/**
 * @route   GET /api/hotel/bookings/:id/invoice
 * @desc    Get invoice data for a booking
 * @access  Protected (JWT)
 */
router.get('/:id/invoice', validateObjectId('id'), bookingController.getInvoice);

/**
 * @route   GET /api/hotel/bookings/:id
 * @desc    Get booking by ID
 * @access  Protected (JWT)
 */
router.get('/:id', validateObjectId('id'), bookingController.getById);

/**
 * @route   POST /api/hotel/bookings/add-room-charge
 * @desc    Add a POS sale as a room charge to an active booking
 * @access  Protected (JWT)
 */
router.post('/add-room-charge', roomChargeController.addRoomCharge);

/**
 * @route   POST /api/hotel/bookings/reschedule
 * @desc    Reschedule a booking (change dates)
 * @access  Protected (JWT)
 */
router.post('/reschedule', bookingController.reschedule);

/**
 * @route   POST /api/hotel/bookings/adjust-stay
 * @desc    Adjust booking stay (extend or reduce checkout date)
 * @access  Protected (JWT)
 */
router.post('/adjust-stay', bookingController.adjustStay);

/**
 * @route   POST /api/hotel/bookings/:id/add-payment
 * @desc    Add payment to a booking (pre-payment)
 * @access  Protected (JWT)
 */
router.post('/:id/add-payment', validateObjectId('id'), bookingController.addPayment);

/**
 * @route   POST /api/hotel/bookings/:id/rate-stay
 * @desc    Rate a guest stay and save to customer data
 * @access  Protected (JWT)
 */
router.post('/:id/rate-stay', validateObjectId('id'), bookingController.rateStay);

/**
 * @route   POST /api/hotel/bookings/:id/cancel
 * @desc    Cancel a booking (Admin only)
 * @access  Protected (JWT, Admin only)
 */
router.post('/:id/cancel', authMiddleware, validateObjectId('id'), bookingController.cancelBooking);

/**
 * @route   POST /api/hotel/bookings/:id/add-room
 * @desc    Attach an additional room to an existing active booking
 * @access  Protected (JWT, Admin only)
 */
router.post('/:id/add-room', authMiddleware, validateObjectId('id'), bookingController.addRoom);

/**
 * @route   POST /api/hotel/bookings/:id/remove-room
 * @desc    Remove a room from an existing active booking
 * @access  Protected (JWT, Admin only)
 */
router.post('/:id/remove-room', authMiddleware, validateObjectId('id'), bookingController.removeRoom);

/**
 * @route   PUT /api/hotel/bookings/:id/edit
 * @desc    Edit booking (Admin only)
 * @access  Protected (JWT, Admin only)
 */
router.put('/:id/edit', authMiddleware, validateObjectId('id'), bookingController.editBooking);

export default router;

