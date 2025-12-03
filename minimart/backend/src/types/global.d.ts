// Global type definitions for MiniMart Backend

declare namespace NodeJS {
  interface ProcessEnv {
    NODE_ENV: 'development' | 'production' | 'test';
    PORT: string;
    MONGO_URI: string;
    ADMIN_SECRET: string;
  }
}

// Extend Express Request if needed
declare namespace Express {
  interface Request {
    // Add custom properties here
  }
}

export {};
