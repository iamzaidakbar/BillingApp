import { Router } from 'express';
import bookingController from '../controllers/booking.controller';
import roomChargeController from '../controllers/roomCharge.controller';
import { authMiddleware } from '../../middleware/auth';
import { validateObjectId } from '../../middleware/validateObjectId';
import { requireAdmin, requireRole } from '../../middleware/authorize';

const router = Router();

/**
 * @route   POST /api/hotel/bookings/checkin
 * @desc    Check-in a customer (staff can do this)
 * @access  Protected (Admin/Staff)
 */
router.post('/checkin', requireRole(['admin', 'staff']), bookingController.checkIn);

/**
 * @route   POST /api/hotel/bookings/checkout
 * @desc    Check-out a customer (staff can do this)
 * @access  Protected (Admin/Staff)
 */
router.post('/checkout', requireRole(['admin', 'staff']), bookingController.checkOut);

/**
 * @route   POST /api/hotel/bookings/:id/early-checkout
 * @desc    Early checkout - Adjust room charges based on actual stay duration
 * @access  Protected (JWT)
 */
router.post('/:id/early-checkout', validateObjectId('id'), bookingController.earlyCheckout);

/**
 * @route   GET /api/hotel/bookings/active
 * @desc    Get active bookings
 * @access  Protected (Admin/Staff)
 */
router.get('/active', requireRole(['admin', 'staff']), bookingController.getActive);

/**
 * @route   GET /api/hotel/bookings/history
 * @desc    Get booking history
 * @access  Protected (Admin/Staff)
 */
router.get('/history', requireRole(['admin', 'staff']), bookingController.getHistory);

/**
 * @route   GET /api/hotel/bookings?status=ACTIVE|CHECKED_OUT|CANCELLED
 * @desc    Get all bookings with optional status filter
 * @access  Protected (Admin/Staff)
 */
router.get('/', requireRole(['admin', 'staff']), bookingController.getAll);

/**
 * @route   GET /api/hotel/bookings/:id/invoice
 * @desc    Get invoice data for a booking
 * @access  Protected (Admin/Staff)
 */
router.get('/:id/invoice', requireRole(['admin', 'staff']), validateObjectId('id'), bookingController.getInvoice);

/**
 * @route   GET /api/hotel/bookings/:id
 * @desc    Get booking by ID
 * @access  Protected (Admin/Staff)
 */
router.get('/:id', requireRole(['admin', 'staff']), validateObjectId('id'), bookingController.getById);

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
 * @access  Protected (Admin only)
 */
router.post('/:id/cancel', requireAdmin, validateObjectId('id'), bookingController.cancelBooking);

/**
 * @route   POST /api/hotel/bookings/:id/add-room
 * @desc    Attach an additional room to an existing active booking
 * @access  Protected (Admin only)
 */
router.post('/:id/add-room', requireAdmin, validateObjectId('id'), bookingController.addRoom);

/**
 * @route   POST /api/hotel/bookings/:id/remove-room
 * @desc    Remove a room from an existing active booking
 * @access  Protected (Admin only)
 */
router.post('/:id/remove-room', requireAdmin, validateObjectId('id'), bookingController.removeRoom);

/**
 * @route   PUT /api/hotel/bookings/:id/edit
 * @desc    Edit booking (Admin only)
 * @access  Protected (Admin only)
 */
router.put('/:id/edit', requireAdmin, validateObjectId('id'), bookingController.editBooking);

export default router;

