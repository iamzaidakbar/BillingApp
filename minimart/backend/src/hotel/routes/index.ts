import { Router } from 'express';
import customerRoutes from './customer.routes';
import roomRoutes from './room.routes';
import bookingRoutes from './booking.routes';
import paymentRoutes from './payment.routes';
import reportRoutes from './report.routes';
import silentCheckinRoutes from './silentCheckin.routes';
import overrideRoutes from './override.routes';
import auditLogRoutes from './auditLog.routes';

const router = Router();

// Hotel module routes
router.use('/customers', customerRoutes);
router.use('/rooms', roomRoutes);
router.use('/bookings', bookingRoutes);
router.use('/payments', paymentRoutes);
router.use('/reports', reportRoutes);
router.use('/silent-checkin', silentCheckinRoutes);
router.use('/override', overrideRoutes);
router.use('/audit-logs', auditLogRoutes);

export default router;

