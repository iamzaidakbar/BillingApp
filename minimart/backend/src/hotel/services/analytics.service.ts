import Booking from '../models/Booking';
import Room from '../models/Room';
import Customer from '../models/Customer';
import Purchase from '../../models/Purchase';
import { getRoomIds } from '../utils/bookingHelpers';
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
    const roomMap = new Map<string, any>();
    allRooms.forEach((room: any) => {
      roomMap.set(room._id.toString(), room);
    });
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

    // Room performance (multi-room aware)
    const roomPerformanceMap = new Map<string, { roomNumber: string; occupancyDays: number; revenue: number }>();

    allBookings
      .filter((b) => b.checkOutDate)
      .forEach((b) => {
        const checkIn = new Date(b.checkInDate);
        const checkOut = new Date(b.checkOutDate!);
        const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime());
        const nights = Math.max(1, Math.floor(diffTime / (1000 * 60 * 60 * 24)));

        const bookingRoomIds = getRoomIds(b as unknown as IBookingDocument);
        if (!bookingRoomIds || bookingRoomIds.length === 0) {
          // Fallback to legacy single roomId if getRoomIds returns empty
          const legacyRoomId =
            typeof b.roomId === 'object' && (b.roomId as any)?._id
              ? (b.roomId as any)._id.toString()
              : b.roomId?.toString();
          if (!legacyRoomId) return;
          const room = roomMap.get(legacyRoomId);
          if (!room) return;

          const key = legacyRoomId;
          const existing = roomPerformanceMap.get(key) || {
            roomNumber: room.roomNumber,
            occupancyDays: 0,
            revenue: 0,
          };
          existing.occupancyDays += nights;
          existing.revenue += nights * (room.pricePerNight || 0);
          roomPerformanceMap.set(key, existing);
          return;
        }

        bookingRoomIds.forEach((id) => {
          const key = id.toString();
          const room = roomMap.get(key);
          if (!room) return;

          const existing = roomPerformanceMap.get(key) || {
            roomNumber: room.roomNumber,
            occupancyDays: 0,
            revenue: 0,
          };
          existing.occupancyDays += nights;
          existing.revenue += nights * (room.pricePerNight || 0);
          roomPerformanceMap.set(key, existing);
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
      return sum + Math.floor(diffTime / (1000 * 60 * 60 * 24));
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
      return b.paymentStatus !== 'paid' && (b.balanceDue || 0) > 0;
    }).length;

    // MiniMart vs Room revenue
    // MiniMart: use all MiniMart purchases in the last 30 days (covers POS + room-charged sales)
    const miniMartPurchasesLast30Days = await Purchase.find({
      createdAt: { $gte: thirtyDaysAgo },
    }).lean();
    const miniMartRevenueTotal = miniMartPurchasesLast30Days.reduce(
      (sum, p: any) => sum + (p.totalAmount || 0),
      0
    );

    // Use baseRoomCharge for room revenue so multi-room bookings and adjustments are reflected correctly
    const roomRevenueTotal = allBookings
      .filter((b) => b.checkOutDate)
      .reduce((sum, b) => sum + (b.baseRoomCharge || 0), 0);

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

