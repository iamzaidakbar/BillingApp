import request from 'supertest';
import app from '../app';
import Category from '../models/Category';
import Item from '../models/Item';
import Sale from '../models/Sale';
import { getAuthHeader } from './authHelper';

describe('Sale API', () => {
  let categoryId: string;
  let item1Id: string;
  let item2Id: string;
  let authHeader: string;

  beforeAll(async () => {
    authHeader = await getAuthHeader();
  });

  beforeEach(async () => {
    const category = await Category.create({
      name: 'Beverages',
      order: 1,
    });
    categoryId = category._id.toString();

    const item1 = await Item.create({
      name: 'Coca Cola',
      categoryId,
      unitPrice: 25,
      taxRate: 10,
      stockLevel: 100,
    });
    item1Id = item1._id.toString();

    const item2 = await Item.create({
      name: 'Pepsi',
      categoryId,
      unitPrice: 20,
      taxRate: 5,
      stockLevel: 100,
    });
    item2Id = item2._id.toString();
  });

  describe('POST /api/sales', () => {
    it('should create a sale with correct calculations', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [
            { itemId: item1Id, qty: 2 },
            { itemId: item2Id, qty: 3 },
          ],
          paymentMethod: 'CASH',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Sale recorded');

      // Verify calculations
      // item1: 25 * 2 = 50, tax = 50 * 0.10 = 5
      // item2: 20 * 3 = 60, tax = 60 * 0.05 = 3
      // subtotal = 110, taxTotal = 8, total = 118
      expect(res.body.sale.subtotal).toBe(110);
      expect(res.body.sale.taxTotal).toBe(8);
      expect(res.body.sale.total).toBe(118);
      expect(res.body.sale.items).toHaveLength(2);
      expect(res.body.sale.invoiceNumber).toMatch(/^INV-\d+-[A-F0-9]+$/);
    });

    it('should fetch real item data from DB', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 1 }],
          paymentMethod: 'CASH',
        });

      expect(res.status).toBe(201);
      expect(res.body.sale.items[0].name).toBe('Coca Cola');
      expect(res.body.sale.items[0].unitPrice).toBe(25);
      expect(res.body.sale.items[0].lineTotal).toBe(25);
    });

    it('should apply discount correctly', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 4 }],
          paymentMethod: 'CARD',
          discount: 10,
        });

      expect(res.status).toBe(201);
      // 25 * 4 = 100 subtotal, tax = 10, discount = 10
      // total = 100 + 10 - 10 = 100
      expect(res.body.sale.subtotal).toBe(100);
      expect(res.body.sale.discount).toBe(10);
      expect(res.body.sale.total).toBe(100);
    });

    it('should return 400 if items array is empty', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [],
          paymentMethod: 'CASH',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Items array is required');
    });

    it('should return 400 if items is missing', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          paymentMethod: 'CASH',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should return 400 for invalid item qty', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 0 }],
          paymentMethod: 'CASH',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('quantity of at least 1');
    });

    it('should return 400 for missing paymentMethod when no payments array', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 1 }],
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Payment method is required');
    });

    it('should return 400 for invalid paymentMethod', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 1 }],
          paymentMethod: 'BITCOIN',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Payment method must be one of');
    });

    it('should return 400 for non-existent item', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: fakeId, qty: 1 }],
          paymentMethod: 'CASH',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('not found');
    });
  });

  // Split Payment Tests
  describe('POST /api/sales (Split Payments)', () => {
    it('should create a sale with split payments (sum equals total)', async () => {
      // item1: 25 * 2 = 50 + tax 5 = 55
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 2 }],
          payments: [
            { method: 'CASH', amount: 30 },
            { method: 'UPI', amount: 25, reference: 'TXN123456' },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.sale.total).toBe(55);
      expect(res.body.sale.payments).toHaveLength(2);
      expect(res.body.sale.payments[0].method).toBe('CASH');
      expect(res.body.sale.payments[0].amount).toBe(30);
      expect(res.body.sale.payments[1].method).toBe('UPI');
      expect(res.body.sale.payments[1].amount).toBe(25);
      expect(res.body.sale.payments[1].reference).toBe('TXN123456');
      expect(res.body.changeGiven).toBe(0);
    });

    it('should create a sale with overpayment and return change', async () => {
      // item1: 25 * 2 = 50 + tax 5 = 55
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 2 }],
          payments: [
            { method: 'CASH', amount: 100 },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.sale.total).toBe(55);
      expect(res.body.changeGiven).toBe(45);
      expect(res.body.sale.changeGiven).toBe(45);
    });

    it('should return 400 for insufficient payment', async () => {
      // item1: 25 * 2 = 50 + tax 5 = 55
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 2 }],
          payments: [
            { method: 'CASH', amount: 30 },
            { method: 'CARD', amount: 10 },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Insufficient payment');
      expect(res.body.message).toContain('Remaining: 15');
    });

    it('should return 400 for invalid payment method in payments array', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 1 }],
          payments: [
            { method: 'BITCOIN', amount: 100 },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Payment method must be one of');
    });

    it('should return 400 for payment with zero amount', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 1 }],
          payments: [
            { method: 'CASH', amount: 0 },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('positive amount');
    });

    it('should return 400 for payment with negative amount', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 1 }],
          payments: [
            { method: 'CASH', amount: -50 },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('positive amount');
    });

    it('should set primary payment method to highest amount payment', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 2 }],
          payments: [
            { method: 'CASH', amount: 20 },
            { method: 'UPI', amount: 35 },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.sale.paymentMethod).toBe('UPI');
    });

    it('should support WALLET payment method', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 2 }],
          payments: [
            { method: 'WALLET', amount: 55, reference: 'WALLET-REF-001' },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.sale.payments[0].method).toBe('WALLET');
      expect(res.body.sale.payments[0].reference).toBe('WALLET-REF-001');
    });

    it('should handle three-way split payment', async () => {
      // item1: 25 * 4 = 100 + tax 10 = 110
      const res = await request(app)
        .post('/api/sales')
        .set('Authorization', authHeader)
        .send({
          items: [{ itemId: item1Id, qty: 4 }],
          payments: [
            { method: 'CASH', amount: 50 },
            { method: 'CARD', amount: 40, reference: 'CARD-123' },
            { method: 'UPI', amount: 25, reference: 'UPI-456' },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.sale.total).toBe(110);
      expect(res.body.sale.payments).toHaveLength(3);
      expect(res.body.changeGiven).toBe(5); // 50+40+25 - 110 = 5
    });
  });

  describe('GET /api/sales', () => {
    beforeEach(async () => {
      // Create some sales
      await Sale.create([
        {
          invoiceNumber: 'INV-1-ABC123',
          items: [{ itemId: item1Id, name: 'Coca Cola', qty: 2, unitPrice: 25, lineTotal: 50 }],
          subtotal: 50,
          taxTotal: 5,
          discount: 0,
          total: 55,
          paymentMethod: 'CASH',
          payments: [{ method: 'CASH', amount: 55 }],
          changeGiven: 0,
        },
        {
          invoiceNumber: 'INV-2-DEF456',
          items: [{ itemId: item2Id, name: 'Pepsi', qty: 1, unitPrice: 20, lineTotal: 20 }],
          subtotal: 20,
          taxTotal: 1,
          discount: 0,
          total: 21,
          paymentMethod: 'CARD',
          payments: [{ method: 'CARD', amount: 21, reference: 'TXN-001' }],
          changeGiven: 0,
        },
      ]);
    });

    it('should list all sales', async () => {
      const res = await request(app)
        .get('/api/sales')
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.pagination).toBeDefined();
      expect(res.body.pagination.total).toBe(2);
    });

    it('should return paginated results', async () => {
      const res = await request(app)
        .get('/api/sales?page=1&limit=1')
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.pagination.page).toBe(1);
      expect(res.body.pagination.limit).toBe(1);
      expect(res.body.pagination.totalPages).toBe(2);
    });

    it('should return sales with payments array', async () => {
      const res = await request(app)
        .get('/api/sales')
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.data[0].payments).toBeDefined();
      expect(Array.isArray(res.body.data[0].payments)).toBe(true);
    });
  });

  describe('GET /api/sales/:id', () => {
    it('should get a single sale', async () => {
      const sale = await Sale.create({
        invoiceNumber: 'INV-123-XYZ789',
        items: [{ itemId: item1Id, name: 'Coca Cola', qty: 2, unitPrice: 25, lineTotal: 50 }],
        subtotal: 50,
        taxTotal: 5,
        discount: 0,
        total: 55,
        paymentMethod: 'CASH',
        payments: [{ method: 'CASH', amount: 60 }],
        changeGiven: 5,
      });

      const res = await request(app)
        .get(`/api/sales/${sale._id}`)
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.invoiceNumber).toBe('INV-123-XYZ789');
      expect(res.body.data.payments).toHaveLength(1);
      expect(res.body.data.changeGiven).toBe(5);
    });

    it('should return 404 for non-existent sale', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const res = await request(app)
        .get(`/api/sales/${fakeId}`)
        .set('Authorization', authHeader);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
