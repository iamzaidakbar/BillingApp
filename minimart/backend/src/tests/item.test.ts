import request from 'supertest';
import app from '../app';
import Category from '../models/Category';
import Item from '../models/Item';
import { getAuthHeader } from './authHelper';

describe('Item API', () => {
  let categoryId: string;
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
  });

  describe('POST /api/items', () => {
    it('should create a new item', async () => {
      const res = await request(app)
        .post('/api/items')
        .set('Authorization', authHeader)
        .send({
          name: 'Coca Cola',
          categoryId,
          unitPrice: 25,
          taxRate: 5,
          sku: 'CC001',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Coca Cola');
      expect(res.body.data.unitPrice).toBe(25);
      expect(res.body.data.taxRate).toBe(5);
      expect(res.body.data.isActive).toBe(true);
    });

    it('should return 400 if name is missing', async () => {
      const res = await request(app)
        .post('/api/items')
        .set('Authorization', authHeader)
        .send({
          categoryId,
          unitPrice: 25,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Name is required');
    });

    it('should return 400 if categoryId is missing', async () => {
      const res = await request(app)
        .post('/api/items')
        .set('Authorization', authHeader)
        .send({
          name: 'Coca Cola',
          unitPrice: 25,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Category ID is required');
    });

    it('should return 400 if unitPrice is missing', async () => {
      const res = await request(app)
        .post('/api/items')
        .set('Authorization', authHeader)
        .send({
          name: 'Coca Cola',
          categoryId,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Unit price is required');
    });
  });

  describe('GET /api/items', () => {
    let category2Id: string;

    beforeEach(async () => {
      const category2 = await Category.create({
        name: 'Snacks',
        order: 2,
      });
      category2Id = category2._id.toString();

      await Item.create([
        { name: 'Coca Cola', categoryId, unitPrice: 25, taxRate: 5 },
        { name: 'Pepsi', categoryId, unitPrice: 20, taxRate: 5 },
        { name: 'Chips', categoryId: category2Id, unitPrice: 15, taxRate: 5 },
        { name: 'Inactive Item', categoryId, unitPrice: 10, isActive: false },
      ]);
    });

    it('should list all items', async () => {
      const res = await request(app)
        .get('/api/items')
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(4);
    });

    it('should filter items by categoryId', async () => {
      const res = await request(app)
        .get(`/api/items?categoryId=${categoryId}`)
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(3);
      expect(res.body.data.every((item: { categoryId: { _id: string } }) => 
        item.categoryId._id.toString() === categoryId
      )).toBe(true);
    });

    it('should filter active items only', async () => {
      const res = await request(app)
        .get('/api/items?activeOnly=true')
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(3);
      expect(res.body.data.every((item: { isActive: boolean }) => item.isActive)).toBe(true);
    });
  });

  describe('GET /api/items/:id', () => {
    it('should get a single item', async () => {
      const item = await Item.create({
        name: 'Coca Cola',
        categoryId,
        unitPrice: 25,
      });

      const res = await request(app)
        .get(`/api/items/${item._id}`)
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Coca Cola');
    });

    it('should return 404 for non-existent item', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const res = await request(app)
        .get(`/api/items/${fakeId}`)
        .set('Authorization', authHeader);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('should update an item', async () => {
      const item = await Item.create({
        name: 'Coca Cola',
        categoryId,
        unitPrice: 25,
      });

      const res = await request(app)
        .put(`/api/items/${item._id}`)
        .set('Authorization', authHeader)
        .send({
          name: 'Coca Cola Zero',
          unitPrice: 30,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Coca Cola Zero');
      expect(res.body.data.unitPrice).toBe(30);
    });
  });

  describe('DELETE /api/items/:id', () => {
    it('should soft delete an item', async () => {
      const item = await Item.create({
        name: 'Coca Cola',
        categoryId,
        unitPrice: 25,
      });

      const res = await request(app)
        .delete(`/api/items/${item._id}`)
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isActive).toBe(false);

      // Verify in database
      const deletedItem = await Item.findById(item._id);
      expect(deletedItem?.isActive).toBe(false);
    });
  });
});

