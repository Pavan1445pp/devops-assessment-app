import { ConfigError, loadConfig } from './config';
import { connectVisitStore, type VisitStore } from './db';
import { createApp } from './app';

async function main() {
  let config;
  try {
    config = loadConfig(process.env);
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(error.message);
      process.exit(1);
    }
    throw error;
  }

  let store: VisitStore | undefined;
  if (config.databaseUrl) {
    try {
      store = await connectVisitStore(config.databaseUrl);
      console.log('Connected to the database.');
    } catch (error) {
      console.error(`Cannot connect to the database in DATABASE_URL: ${(error as Error).message}`);
      process.exit(1);
    }
  }

  const server = createApp(config, store).listen(config.port, config.host, () => {
    console.log(`Listening on http://${config.host}:${config.port} (${config.appEnv})`);
  });
  server.on('error', (error) => {
    console.error(`Cannot listen on ${config.host}:${config.port}: ${error.message}`);
    process.exit(1);
  });

  const shutdown = (signal: string) => {
    console.log(`${signal} received, shutting down.`);
    server.close(async () => {
      await store?.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

void main();
