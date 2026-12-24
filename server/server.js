import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase, logDatabaseEvents } from './config/database.js';
import { env } from './config/env.js';
import { startMonitor } from './services/monitoringService.js';

async function start() {
  try {
    await connectDatabase(env.MONGODB_URI);
  } catch (error) {
    console.error(`Could not connect to MongoDB: ${error.message}`);
    console.error('Check that MongoDB is running and that MONGODB_URI is correct.');
    process.exit(1);
  }
  console.log('MongoDB connected');
  logDatabaseEvents();

  const server = createApp().listen(env.PORT, (error) => {
    if (error) {
      console.error(`Could not listen on port ${env.PORT}: ${error.message}`);
      process.exit(1);
    }
    console.log(`API listening on http://localhost:${env.PORT}`);
  });

  const stopMonitor = startMonitor();

  const shutDown = () => {
    stopMonitor();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    server.closeIdleConnections();
  };
  process.on('SIGINT', shutDown);
  process.on('SIGTERM', shutDown);
}

start();
