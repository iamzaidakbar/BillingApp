import { Request, Response } from 'express';
import silentCheckinService from '../services/silentCheckin.service';

const silentCheckinController = {
  /**
   * Generate QR token
   */
  async generateToken(req: Request, res: Response): Promise<void> {
    try {
      const { token, url } = await silentCheckinService.generateToken();
      res.status(200).json({
        success: true,
        data: { token, url },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate token';
      res.status(500).json({ success: false, error: 'Server Error', message });
    }
  },

  /**
   * Create a new request
   */
  async createRequest(req: Request, res: Response): Promise<void> {
    try {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
      
      // Extract file paths
      const aadhaarImages: { frontUrl?: string; backUrl?: string } = {};
      if (files?.aadhaarFront?.[0]) {
        // Store relative path from uploads directory
        aadhaarImages.frontUrl = `/uploads/aadhaar/${files.aadhaarFront[0].filename}`;
      }
      if (files?.aadhaarBack?.[0]) {
        aadhaarImages.backUrl = `/uploads/aadhaar/${files.aadhaarBack[0].filename}`;
      }

      const request = await silentCheckinService.createRequest({
        ...req.body,
        aadhaarImages: Object.keys(aadhaarImages).length > 0 ? aadhaarImages : undefined,
      });
      res.status(201).json({
        success: true,
        data: request,
        message: 'Check-in request submitted successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create request';
      res.status(400).json({ success: false, error: 'Validation Error', message });
    }
  },

  /**
   * Get pending requests
   */
  async getPendingRequests(req: Request, res: Response): Promise<void> {
    try {
      const requests = await silentCheckinService.getPendingRequests();
      res.status(200).json({
        success: true,
        data: requests,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch requests';
      res.status(500).json({ success: false, error: 'Server Error', message });
    }
  },

  /**
   * Approve request
   */
  async approveRequest(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const booking = await silentCheckinService.approveRequest(id, req.body);
      res.status(200).json({
        success: true,
        data: { booking },
        message: 'Request approved and booking created successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to approve request';
      const statusCode = message.includes('not found') || message.includes('not pending') || message.includes('occupied')
        ? 400
        : 500;
      res.status(statusCode).json({ success: false, error: 'Server Error', message });
    }
  },

  /**
   * Reject request
   */
  async rejectRequest(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await silentCheckinService.rejectRequest(id);
      res.status(200).json({
        success: true,
        message: 'Request rejected successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to reject request';
      const statusCode = message.includes('not found') ? 404 : 500;
      res.status(statusCode).json({ success: false, error: 'Server Error', message });
    }
  },
};

export default silentCheckinController;

