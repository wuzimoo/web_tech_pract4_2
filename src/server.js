import 'dotenv/config';
import app from './app.js';
import { connectDB, disconnectDB } from './db/connect.js';

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;

let server;
let shuttingDown = false;

async function start() {
  await connectDB(MONGODB_URI);
  console.log('✅ MongoDB підключено');

  server = app.listen(PORT, () => {
    console.log(`🚀 Сервер запущено на порту ${PORT}`);
  });
}

async function gracefulShutdown(signal) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  console.log(`\n⚠️ Отримано ${signal}. Завершення роботи...`);

  if (server) {
    await new Promise((resolve) => server.close(resolve));
    console.log('🛑 HTTP сервер зупинено');
  }

  await disconnectDB();
  console.log('🛑 Підключення до MongoDB закрито');

  process.exit(0);
}

process.on('SIGINT', () => {
  gracefulShutdown('SIGINT').catch((error) => {
    console.error('Помилка під час SIGINT shutdown:', error);
    process.exit(1);
  });
});

process.on('SIGTERM', () => {
  gracefulShutdown('SIGTERM').catch((error) => {
    console.error('Помилка під час SIGTERM shutdown:', error);
    process.exit(1);
  });
});

start().catch((error) => {
  console.error('❌ Помилка запуску сервера:', error.message);
  process.exit(1);
});
