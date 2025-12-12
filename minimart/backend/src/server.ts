import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { connectDB } from './config/db';
import { initializeCronJobs } from './hotel/services/cron.service';

const PORT = process.env.PORT || 4000;
const isProduction = process.env.NODE_ENV === 'production';

const startServer = async (): Promise<void> => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Initialize cron jobs
    initializeCronJobs();

    // Start Express server
    app.listen(PORT, () => {
      if (isProduction) {
        console.log(`🚀 Server running on Railway: PORT ${PORT}`);
      } else {
        console.log(`🚀 Backend running at http://localhost:${PORT}`);
      }
      console.log(`📦 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

