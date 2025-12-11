import { Router } from 'express';
import customerRoutes from './customer.routes';
import roomRoutes from './room.routes';
import bookingRoutes from './booking.routes';
import paymentRoutes from './payment.routes';

const router = Router();

// Hotel module routes
router.use('/customers', customerRoutes);
router.use('/rooms', roomRoutes);
router.use('/bookings', bookingRoutes);
router.use('/payments', paymentRoutes);

export default router;

