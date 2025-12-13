import { Router } from 'express';
import overrideController from '../controllers/override.controller';
import { authMiddleware } from '../../middleware/auth';
import { validateObjectId } from '../../middleware/validateObjectId';

const router = Router();

// All override routes require authentication (admin only)
// Only ledger and room-rate overrides are allowed (no lifecycle changes)
router.post('/ledger', authMiddleware, overrideController.overrideLedger);
router.post('/room-rate', authMiddleware, overrideController.overrideRoomRate);

export default router;

