import Booking from '../models/Booking';
import Room from '../models/Room';
import HotelStayReport from '../models/HotelStayReport';
import { Types } from 'mongoose';

export interface HotelReportSummary {
  totalRooms: number;
  occupiedRooms: number;
  availableRooms: number;
  revenueToday: number;
  revenueThisMonth: number;
  occupancyRate: number;
  avgStayDuration: number;
  totalCheckinsToday: number;
  totalCheckoutsToday: number;
  topCustomers: Array<{
    name: string;
    stays: number;
    totalSpent: number;
  }>;
  roomPerformance: Array<{
    roomNumber: string;
    occupancyDays: number;
    revenue: number;
  }>;
}

export const reportService = {
  /**
   * Get hotel reports summary
   */
  async getSummary(): Promise<HotelReportSummary> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const nextMonthStart = new Date(today.getFullYear(), today.getMonth() + 1, 1);

    // Room stats
    const totalRooms = await Room.countDocuments();
    const occupiedRooms = await Room.countDocuments({ status: 'occupied' });
    const availableRooms = await Room.countDocuments({ status: 'available' });

    // Revenue calculations
    const todayCheckouts = await HotelStayReport.find({
      checkOutDate: { $gte: today, $lt: tomorrow },
    }).lean();

    const thisMonthCheckouts = await HotelStayReport.find({
      checkOutDate: { $gte: thisMonthStart, $lt: nextMonthStart },
    }).lean();

    const revenueToday = todayCheckouts.reduce((sum, report) => sum + report.grandTotal, 0);
    const revenueThisMonth = thisMonthCheckouts.reduce((sum, report) => sum + report.grandTotal, 0);

    // Occupancy rate
    const occupancyRate = totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0;

    // Average stay duration
    const allReports = await HotelStayReport.find().lean();
    const avgStayDuration =
      allReports.length > 0
        ? allReports.reduce((sum, report) => sum + report.numberOfNights, 0) / allReports.length
        : 0;

    // Check-ins today
    const todayCheckins = await Booking.countDocuments({
      checkInDate: { $gte: today, $lt: tomorrow },
    });

    // Check-outs today
    const totalCheckoutsToday = todayCheckouts.length;

    // Top customers
    const customerStats = new Map<string, { name: string; stays: number; totalSpent: number }>();
    allReports.forEach((report) => {
      const existing = customerStats.get(report.customerName) || {
        name: report.customerName,
        stays: 0,
        totalSpent: 0,
      };
      existing.stays += 1;
      existing.totalSpent += report.grandTotal;
      customerStats.set(report.customerName, existing);
    });

    const topCustomers = Array.from(customerStats.values())
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 10);

    // Room performance
    const roomStats = new Map<string, { roomNumber: string; occupancyDays: number; revenue: number }>();
    allReports.forEach((report) => {
      const existing = roomStats.get(report.roomNumber) || {
        roomNumber: report.roomNumber,
        occupancyDays: 0,
        revenue: 0,
      };
      existing.occupancyDays += report.numberOfNights;
      existing.revenue += report.grandTotal;
      roomStats.set(report.roomNumber, existing);
    });

    const roomPerformance = Array.from(roomStats.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 20);

    return {
      totalRooms,
      occupiedRooms,
      availableRooms,
      revenueToday,
      revenueThisMonth,
      occupancyRate: Math.round(occupancyRate * 100) / 100,
      avgStayDuration: Math.round(avgStayDuration * 100) / 100,
      totalCheckinsToday: todayCheckins,
      totalCheckoutsToday,
      topCustomers,
      roomPerformance,
    };
  },
};

export default reportService;

