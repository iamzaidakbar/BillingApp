import { Router } from 'express';
import invoiceController from '../controllers/invoice.controller';
import { authMiddleware } from '../../middleware/auth';
import { validateObjectId } from '../../middleware/validateObjectId';

const router = Router();

// Send invoice
router.post(
  '/:bookingId/send',
  authMiddleware,
  validateObjectId('bookingId'),
  invoiceController.sendInvoice
);

export default router;

