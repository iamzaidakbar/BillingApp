import jwt from 'jsonwebtoken';
import Admin from '../models/Admin';
import bcrypt from 'bcrypt';

const JWT_SECRET: string = process.env.JWT_SECRET || 'test-secret';

/**
 * Create a test admin user and return a JWT token
 */
export async function createTestAdmin(): Promise<{ token: string; admin: any }> {
  // Check if admin already exists
  let admin = await Admin.findOne({ username: 'testadmin' });
  
  if (!admin) {
    // Create test admin
    const hashedPassword = await bcrypt.hash('testpassword', 10);
    admin = await Admin.create({
      username: 'testadmin',
      password: hashedPassword,
    });
  }

  // Generate JWT token
  const token = jwt.sign(
    {
      adminId: admin._id.toString(),
      username: admin.username,
    },
    JWT_SECRET,
    {
      expiresIn: '1h',
    }
  );

  return {
    token,
    admin: {
      _id: admin._id.toString(),
      username: admin.username,
    },
  };
}

/**
 * Get Authorization header value for tests
 */
export async function getAuthHeader(): Promise<string> {
  const { token } = await createTestAdmin();
  return `Bearer ${token}`;
}

