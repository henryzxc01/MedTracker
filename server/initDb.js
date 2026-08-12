const { run } = require('./db');

async function init() {
  console.log('Clearing and initializing SQLite database schema...');
  
  // Drop existing tables in reverse foreign-key order to clean data completely
  await run('DROP TABLE IF EXISTS medication_logs;');
  await run('DROP TABLE IF EXISTS schedules;');
  await run('DROP TABLE IF EXISTS medications;');
  await run('DROP TABLE IF EXISTS users;');

  // Create clean schema
  await run(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await run(`
    CREATE TABLE medications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      dosage TEXT NOT NULL,
      unit TEXT NOT NULL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  await run(`
    CREATE TABLE schedules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      medication_id INTEGER NOT NULL,
      time TEXT NOT NULL,
      days_of_week TEXT DEFAULT '1,2,3,4,5,6,7',
      FOREIGN KEY (medication_id) REFERENCES medications(id) ON DELETE CASCADE
    );
  `);

  await run(`
    CREATE TABLE medication_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      medication_id INTEGER NOT NULL,
      scheduled_time TEXT NOT NULL,
      status TEXT NOT NULL,
      action_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (medication_id) REFERENCES medications(id) ON DELETE CASCADE
    );
  `);

  console.log('Database tables cleared and initialized successfully.');
  process.exit(0);
}

init().catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
