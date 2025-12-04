import request from 'supertest';
import app from '../app';
import Category from '../models/Category';
import { getAuthHeader } from './authHelper';

describe('Category API', () => {
  let authHeader: string;

  beforeAll(async () => {
    authHeader = await getAuthHeader();
  });

  describe('POST /api/categories', () => {
    it('should create a new category', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', authHeader)
        .send({
          name: 'Beverages',
          order: 1,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Beverages');
      expect(res.body.data.order).toBe(1);
      expect(res.body.data.isActive).toBe(true);
    });

    it('should return 400 if name is missing', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', authHeader)
        .send({
          order: 1,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Name is required');
    });

    it('should return 401 without authorization token', async () => {
      const res = await request(app)
        .post('/api/categories')
        .send({
          name: 'Beverages',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/categories', () => {
    beforeEach(async () => {
      await Category.create([
        { name: 'Beverages', order: 1 },
        { name: 'Snacks', order: 2 },
        { name: 'Dairy', order: 3, isActive: false },
      ]);
    });

    it('should list all categories', async () => {
      const res = await request(app)
        .get('/api/categories')
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(3);
      expect(res.body.count).toBe(3);
    });

    it('should filter active categories only', async () => {
      const res = await request(app)
        .get('/api/categories?activeOnly=true')
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.data.every((cat: { isActive: boolean }) => cat.isActive)).toBe(true);
    });
  });

  describe('PUT /api/categories/:id', () => {
    it('should update a category', async () => {
      const category = await Category.create({
        name: 'Beverages',
        order: 1,
      });

      const res = await request(app)
        .put(`/api/categories/${category._id}`)
        .set('Authorization', authHeader)
        .send({
          name: 'Drinks',
          order: 5,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Drinks');
      expect(res.body.data.order).toBe(5);
    });

    it('should return 404 for non-existent category', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const res = await request(app)
        .put(`/api/categories/${fakeId}`)
        .set('Authorization', authHeader)
        .send({
          name: 'Updated',
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('DELETE /api/categories/:id', () => {
    it('should soft delete a category', async () => {
      const category = await Category.create({
        name: 'Beverages',
        order: 1,
      });

      const res = await request(app)
        .delete(`/api/categories/${category._id}`)
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isActive).toBe(false);

      // Verify in database
      const deletedCategory = await Category.findById(category._id);
      expect(deletedCategory?.isActive).toBe(false);
    });
  });
});
