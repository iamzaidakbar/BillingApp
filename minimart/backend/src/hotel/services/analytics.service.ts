import Booking from '../models/Booking';
import Room from '../models/Room';
import Customer from '../models/Customer';
import { IBookingDocument } from '../../types/hotel.types';

export const analyticsService = {
  /**
   * Get advanced analytics V2
   */
  async getAnalyticsV2(): Promise<any> {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Get all bookings from last 30 days
    const bookings = await Booking.find({
      checkOutDate: { $gte: thirtyDaysAgo },
    })
      .populate('customerId', 'fullName')
      .populate('roomId', 'roomNumber type pricePerNight')
      .lean() as unknown as IBookingDocument[];

    const allRooms = await Room.find().lean();
    const allBookings = await Booking.find()
      .populate('customerId', 'fullName')
      .populate('roomId', 'roomNumber type pricePerNight')
      .lean() as unknown as IBookingDocument[];

    // Occupancy trend (last 30 days)
    const occupancyTrend: Array<{ date: string; occupancy: number }> = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const dayBookings = allBookings.filter((b) => {
        const checkIn = new Date(b.checkInDate);
        const checkOut = b.checkOutDate ? new Date(b.checkOutDate) : now;
        return checkIn <= date && checkOut > date;
      });

      const occupiedRooms = new Set(dayBookings.map((b) => b.roomId.toString()));
      const occupancy = allRooms.length > 0 ? (occupiedRooms.size / allRooms.length) * 100 : 0;

      occupancyTrend.push({ date: dateStr, occupancy: Math.round(occupancy * 100) / 100 });
    }

    // Revenue trend (last 30 days)
    const revenueTrend: Array<{ date: string; revenue: number }> = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const dayRevenue = bookings
        .filter((b) => {
          if (!b.checkOutDate) return false;
          const checkOut = new Date(b.checkOutDate);
          return checkOut.toISOString().split('T')[0] === dateStr;
        })
        .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

      revenueTrend.push({ date: dateStr, revenue: dayRevenue });
    }

    // Room performance
    const roomPerformanceMap = new Map<string, { roomNumber: string; occupancyDays: number; revenue: number }>();
    allRooms.forEach((room) => {
      const roomBookings = allBookings.filter((b) => b.roomId.toString() === room._id.toString() && b.checkOutDate);
      const occupancyDays = roomBookings.reduce((days, b) => {
        const checkIn = new Date(b.checkInDate);
        const checkOut = new Date(b.checkOutDate!);
        const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime());
        return days + Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }, 0);
      const revenue = roomBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
      roomPerformanceMap.set(room._id.toString(), {
        roomNumber: room.roomNumber,
        occupancyDays,
        revenue,
      });
    });
    const roomPerformance = Array.from(roomPerformanceMap.values()).sort((a, b) => b.revenue - a.revenue);

    // Top guests
    const guestMap = new Map<string, { name: string; stays: number; totalSpent: number }>();
    allBookings
      .filter((b) => b.checkOutDate)
      .forEach((b) => {
        const customerId = (b.customerId as any)._id.toString();
        const customerName = (b.customerId as any).fullName || 'Unknown';
        const current = guestMap.get(customerId) || { name: customerName, stays: 0, totalSpent: 0 };
        guestMap.set(customerId, {
          name: customerName,
          stays: current.stays + 1,
          totalSpent: current.totalSpent + (b.totalAmount || 0),
        });
      });
    const topGuests = Array.from(guestMap.values())
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 10);

    // Average stay duration
    const completedBookings = allBookings.filter((b) => b.checkOutDate);
    const totalNights = completedBookings.reduce((sum, b) => {
      const checkIn = new Date(b.checkInDate);
      const checkOut = new Date(b.checkOutDate!);
      const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime());
      return sum + Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }, 0);
    const avgStayDuration = completedBookings.length > 0 ? totalNights / completedBookings.length : 0;

    // Active bookings count
    const activeBookingsCount = allBookings.filter((b) => !b.checkOutDate).length;

    // Checkout today
    const checkoutToday = allBookings.filter((b) => {
      if (!b.checkOutDate) return false;
      const checkOut = new Date(b.checkOutDate);
      return checkOut.toISOString().split('T')[0] === today.toISOString().split('T')[0];
    }).length;

    // Checkin today
    const checkinToday = allBookings.filter((b) => {
      const checkIn = new Date(b.checkInDate);
      return checkIn.toISOString().split('T')[0] === today.toISOString().split('T')[0];
    }).length;

    // Pending payments count
    const pendingPaymentsCount = allBookings.filter((b) => {
      if (!b.ledger || b.ledger.length === 0) return b.paymentStatus !== 'paid';
      const lastEntry = b.ledger[b.ledger.length - 1];
      return lastEntry.balanceAfter > 0;
    }).length;

    // MiniMart vs Room revenue
    const roomRevenueTotal = allBookings
      .filter((b) => b.checkOutDate)
      .reduce((sum, b) => {
        const checkIn = new Date(b.checkInDate);
        const checkOut = new Date(b.checkOutDate!);
        const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime());
        const nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const room = b.roomId as any;
        return sum + (nights * (room?.pricePerNight || 0));
      }, 0);

    const miniMartRevenueTotal = allBookings
      .filter((b) => b.checkOutDate)
      .reduce((sum, b) => sum + (b.miniMartTotal || 0), 0);

    return {
      occupancyTrend,
      revenueTrend,
      roomPerformance,
      topGuests,
      avgStayDuration: Math.round(avgStayDuration * 100) / 100,
      activeBookingsCount,
      checkoutToday,
      checkinToday,
      pendingPaymentsCount,
      miniMartVsRoomRevenue: {
        roomRevenueTotal,
        miniMartRevenueTotal,
      },
    };
  },
};

export default analyticsService;

