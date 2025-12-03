import request from 'supertest';
import app from '../app';
import Category from '../models/Category';
import Item from '../models/Item';
import Sale from '../models/Sale';

const ADMIN_SECRET = 'test-secret';

describe('Sale API', () => {
  let categoryId: string;
  let item1Id: string;
  let item2Id: string;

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
    });
    item1Id = item1._id.toString();

    const item2 = await Item.create({
      name: 'Pepsi',
      categoryId,
      unitPrice: 20,
      taxRate: 5,
    });
    item2Id = item2._id.toString();
  });

  describe('POST /api/sales', () => {
    it('should create a sale with correct calculations', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('x-admin-secret', ADMIN_SECRET)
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
      expect(res.body.sale.invoiceNumber).toMatch(/^TEMP-\d+$/);
    });

    it('should fetch real item data from DB', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('x-admin-secret', ADMIN_SECRET)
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
        .set('x-admin-secret', ADMIN_SECRET)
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
        .set('x-admin-secret', ADMIN_SECRET)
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
        .set('x-admin-secret', ADMIN_SECRET)
        .send({
          paymentMethod: 'CASH',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should return 400 for invalid item qty', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('x-admin-secret', ADMIN_SECRET)
        .send({
          items: [{ itemId: item1Id, qty: 0 }],
          paymentMethod: 'CASH',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('quantity of at least 1');
    });

    it('should return 400 for missing paymentMethod', async () => {
      const res = await request(app)
        .post('/api/sales')
        .set('x-admin-secret', ADMIN_SECRET)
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
        .set('x-admin-secret', ADMIN_SECRET)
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
        .set('x-admin-secret', ADMIN_SECRET)
        .send({
          items: [{ itemId: fakeId, qty: 1 }],
          paymentMethod: 'CASH',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('not found');
    });
  });

  describe('GET /api/sales', () => {
    beforeEach(async () => {
      // Create some sales
      await Sale.create([
        {
          invoiceNumber: 'TEMP-1',
          items: [{ itemId: item1Id, name: 'Coca Cola', qty: 2, unitPrice: 25, lineTotal: 50 }],
          subtotal: 50,
          taxTotal: 5,
          discount: 0,
          total: 55,
          paymentMethod: 'CASH',
        },
        {
          invoiceNumber: 'TEMP-2',
          items: [{ itemId: item2Id, name: 'Pepsi', qty: 1, unitPrice: 20, lineTotal: 20 }],
          subtotal: 20,
          taxTotal: 1,
          discount: 0,
          total: 21,
          paymentMethod: 'CARD',
        },
      ]);
    });

    it('should list all sales', async () => {
      const res = await request(app)
        .get('/api/sales')
        .set('x-admin-secret', ADMIN_SECRET);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.pagination).toBeDefined();
      expect(res.body.pagination.total).toBe(2);
    });

    it('should return paginated results', async () => {
      const res = await request(app)
        .get('/api/sales?page=1&limit=1')
        .set('x-admin-secret', ADMIN_SECRET);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.pagination.page).toBe(1);
      expect(res.body.pagination.limit).toBe(1);
      expect(res.body.pagination.totalPages).toBe(2);
    });
  });

  describe('GET /api/sales/:id', () => {
    it('should get a single sale', async () => {
      const sale = await Sale.create({
        invoiceNumber: 'TEMP-123',
        items: [{ itemId: item1Id, name: 'Coca Cola', qty: 2, unitPrice: 25, lineTotal: 50 }],
        subtotal: 50,
        taxTotal: 5,
        discount: 0,
        total: 55,
        paymentMethod: 'CASH',
      });

      const res = await request(app)
        .get(`/api/sales/${sale._id}`)
        .set('x-admin-secret', ADMIN_SECRET);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.invoiceNumber).toBe('TEMP-123');
    });

    it('should return 404 for non-existent sale', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const res = await request(app)
        .get(`/api/sales/${fakeId}`)
        .set('x-admin-secret', ADMIN_SECRET);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});

