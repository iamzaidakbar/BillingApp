import HotelStayReport from '../models/HotelStayReport';
import { IHotelStayReportDocument } from '../models/HotelStayReport';

export interface StayReportFilters {
  customerName?: string;
  roomNumber?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}

export const stayReportService = {
  /**
   * Get all stay reports with pagination and filters
   */
  async getAll(filters: StayReportFilters = {}): Promise<{
    reports: IHotelStayReportDocument[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { customerName, roomNumber, startDate, endDate, page = 1, limit = 50 } = filters;
    const skip = (page - 1) * limit;

    // Build query
    const query: any = {};

    if (customerName) {
      query.customerName = { $regex: customerName, $options: 'i' };
    }

    if (roomNumber) {
      query.roomNumber = { $regex: roomNumber, $options: 'i' };
    }

    if (startDate || endDate) {
      query.checkOutDate = {};
      if (startDate) {
        query.checkOutDate.$gte = startDate;
      }
      if (endDate) {
        query.checkOutDate.$lte = endDate;
      }
    }

    // Execute queries
    const [reports, total] = await Promise.all([
      HotelStayReport.find(query)
        .sort({ checkOutDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean() as unknown as Promise<IHotelStayReportDocument[]>,
      HotelStayReport.countDocuments(query),
    ]);

    return {
      reports,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  },

  /**
   * Get stay report by booking ID
   */
  async getByBookingId(bookingId: string): Promise<IHotelStayReportDocument | null> {
    return HotelStayReport.findOne({ bookingId }).lean() as unknown as Promise<IHotelStayReportDocument | null>;
  },
};

export default stayReportService;

