// Global type definitions for MiniMart Backend

declare namespace NodeJS {
  interface ProcessEnv {
    NODE_ENV: 'development' | 'production' | 'test';
    PORT: string;
    MONGO_URI: string;
    JWT_SECRET: string;
    JWT_EXPIRES_IN?: string;
    REDIS_URL?: string;
  }
}

// Extend Express Request if needed
declare namespace Express {
  interface Request {
    // Add custom properties here
  }
}

export {};
