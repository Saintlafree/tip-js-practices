import { createPool } from '../src/db.js';
import { createPostgresStore } from '../src/store.js';

async function main() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Не задан DATABASE_URL. Создайте .env по образцу .env.example.');
  }

  const pool = createPool(connectionString);
  try {
    const tasks = await createPostgresStore(pool).listTasks();
    console.table(tasks);
    console.log(`Всего задач: ${tasks.length}`);
  } finally {
    await pool.end();
  }
}

try {
  await main();
} catch (error) {
  if (error.code === '28P01') {
    console.error('PostgreSQL отклонил пароль (28P01). Проверьте роль и пароль в DATABASE_URL в файле .env.');
  } else {
    console.error(`Не удалось вывести задачи: ${error.message}`);
  }
  process.exitCode = 1;
}
