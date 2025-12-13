import { Router } from 'express';
import silentCheckinController from '../controllers/silentCheckin.controller';
import { authMiddleware } from '../../middleware/auth';
import { validateObjectId } from '../../middleware/validateObjectId';
import { uploadAadhaar } from '../../middleware/upload.middleware';

const router = Router();

// Generate QR token (protected)
router.get('/generate-token', authMiddleware, silentCheckinController.generateToken);

// Create request (public - for guest form) - with file upload support
router.post(
  '/request',
  uploadAadhaar.fields([
    { name: 'aadhaarFront', maxCount: 1 },
    { name: 'aadhaarBack', maxCount: 1 },
  ]),
  silentCheckinController.createRequest
);

// Get pending requests (protected)
router.get('/pending', authMiddleware, silentCheckinController.getPendingRequests);

// Approve request (protected)
router.post('/:id/approve', authMiddleware, validateObjectId('id'), silentCheckinController.approveRequest);

// Reject request (protected)
router.post('/:id/reject', authMiddleware, validateObjectId('id'), silentCheckinController.rejectRequest);

export default router;

