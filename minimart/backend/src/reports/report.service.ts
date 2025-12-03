import Sale from '../models/Sale';
import { Types } from 'mongoose';

export interface DailySummary {
  totalSalesCount: number;
  totalRevenue: number;
  totalTax: number;
  totalDiscount: number;
}

export interface TopItem {
  itemId: string;
  name: string;
  qtySold: number;
  revenue: number;
}

export interface DailyReportResult {
  date: string;
  summary: DailySummary;
  topItems: TopItem[];
}

export interface ItemSalesResult {
  itemId: string;
  name: string;
  qtySold: number;
  revenue: number;
  taxCollected: number;
}

export interface ItemSalesReportResult {
  range: {
    from: string;
    to: string;
  };
  items: ItemSalesResult[];
}

export const reportService = {
  /**
   * Get daily sales report
   */
  async getDailyReport(date: Date): Promise<DailyReportResult> {
    // Set date range for the entire day (using UTC to match MongoDB timestamps)
    const startOfDay = new Date(date);
    startOfDay.setUTCHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setUTCHours(23, 59, 59, 999);

    // Aggregate summary
    const summaryPipeline = [
      {
        $match: {
          createdAt: { $gte: startOfDay, $lte: endOfDay },
        },
      },
      {
        $group: {
          _id: null,
          totalSalesCount: { $sum: 1 },
          totalRevenue: { $sum: '$total' },
          totalTax: { $sum: '$taxTotal' },
          totalDiscount: { $sum: '$discount' },
        },
      },
    ];

    const summaryResult = await Sale.aggregate(summaryPipeline);

    const summary: DailySummary = summaryResult.length > 0
      ? {
          totalSalesCount: summaryResult[0].totalSalesCount,
          totalRevenue: Math.round(summaryResult[0].totalRevenue * 100) / 100,
          totalTax: Math.round(summaryResult[0].totalTax * 100) / 100,
          totalDiscount: Math.round(summaryResult[0].totalDiscount * 100) / 100,
        }
      : {
          totalSalesCount: 0,
          totalRevenue: 0,
          totalTax: 0,
          totalDiscount: 0,
        };

    // Aggregate top items
    const topItemsPipeline = [
      {
        $match: {
          createdAt: { $gte: startOfDay, $lte: endOfDay },
        },
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.itemId',
          name: { $first: '$items.name' },
          qtySold: { $sum: '$items.qty' },
          revenue: { $sum: '$items.lineTotal' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 10 },
      {
        $project: {
          _id: 0,
          itemId: '$_id',
          name: 1,
          qtySold: 1,
          revenue: { $round: ['$revenue', 2] },
        },
      },
    ];

    const topItems = await Sale.aggregate(topItemsPipeline);

    return {
      date: date.toISOString().split('T')[0],
      summary,
      topItems,
    };
  },

  /**
   * Get item-wise sales report
   */
  async getItemSalesReport(
    from: Date,
    to: Date,
    itemId?: string
  ): Promise<ItemSalesReportResult> {
    // Set time boundaries (using UTC to match MongoDB timestamps)
    const startDate = new Date(from);
    startDate.setUTCHours(0, 0, 0, 0);

    const endDate = new Date(to);
    endDate.setUTCHours(23, 59, 59, 999);

    // Build match criteria
    const matchCriteria: Record<string, unknown> = {
      createdAt: { $gte: startDate, $lte: endDate },
    };

    // Build pipeline
    const pipeline: Record<string, unknown>[] = [
      { $match: matchCriteria },
      { $unwind: '$items' },
    ];

    // Filter by specific item if provided
    if (itemId) {
      pipeline.push({
        $match: { 'items.itemId': new Types.ObjectId(itemId) },
      });
    }

    // Group by item
    pipeline.push(
      {
        $group: {
          _id: '$items.itemId',
          name: { $first: '$items.name' },
          qtySold: { $sum: '$items.qty' },
          revenue: { $sum: '$items.lineTotal' },
        },
      },
      { $sort: { revenue: -1 } }
    );

    // Calculate tax collected (need to lookup item taxRate)
    pipeline.push({
      $lookup: {
        from: 'items',
        localField: '_id',
        foreignField: '_id',
        as: 'itemData',
      },
    });

    pipeline.push({
      $project: {
        _id: 0,
        itemId: '$_id',
        name: 1,
        qtySold: 1,
        revenue: { $round: ['$revenue', 2] },
        taxCollected: {
          $round: [
            {
              $multiply: [
                '$revenue',
                {
                  $divide: [
                    { $ifNull: [{ $arrayElemAt: ['$itemData.taxRate', 0] }, 0] },
                    100,
                  ],
                },
              ],
            },
            2,
          ],
        },
      },
    });

    const items = await Sale.aggregate(pipeline);

    return {
      range: {
        from: startDate.toISOString().split('T')[0],
        to: endDate.toISOString().split('T')[0],
      },
      items,
    };
  },
};

export default reportService;

