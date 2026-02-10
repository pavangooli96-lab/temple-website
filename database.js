const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const path = require('path');
require('dotenv').config();

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// Initialize database schema
function initializeDatabase() {
  db.serialize(() => {
    // Admin users table
    db.run(`
      CREATE TABLE IF NOT EXISTS admin_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Poojas table
    db.run(`
      CREATE TABLE IF NOT EXISTS poojas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name_en TEXT NOT NULL,
        name_kn TEXT NOT NULL,
        time TEXT NOT NULL,
        day TEXT,
        type TEXT NOT NULL,
        description_en TEXT,
        description_kn TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Events table
    db.run(`
      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title_en TEXT NOT NULL,
        title_kn TEXT NOT NULL,
        date TEXT NOT NULL,
        description_en TEXT,
        description_kn TEXT,
        image_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Gallery table
    db.run(`
      CREATE TABLE IF NOT EXISTS gallery (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        url TEXT NOT NULL,
        title_en TEXT,
        title_kn TEXT,
        description_en TEXT,
        description_kn TEXT,
        festival TEXT,
        upload_date DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Donations table
    db.run(`
      CREATE TABLE IF NOT EXISTS donations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        donor_name TEXT NOT NULL,
        amount REAL NOT NULL,
        purpose TEXT,
        contact TEXT,
        date DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Announcements table
    db.run(`
      CREATE TABLE IF NOT EXISTS announcements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title_en TEXT NOT NULL,
        title_kn TEXT NOT NULL,
        content_en TEXT NOT NULL,
        content_kn TEXT NOT NULL,
        priority TEXT DEFAULT 'normal',
        date DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Contact submissions table
    db.run(`
      CREATE TABLE IF NOT EXISTS contact_submissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        message TEXT NOT NULL,
        submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create default admin user if not exists
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const adminPassword = process.env.ADMIN_PASSWORD || 'TempleAdmin@2026';

    db.get('SELECT * FROM admin_users WHERE username = ?', [adminUsername], (err, row) => {
      if (!row) {
        bcrypt.hash(adminPassword, 10, (err, hash) => {
          if (err) {
            console.error('Error hashing password:', err);
            return;
          }
          db.run('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)', 
            [adminUsername, hash], 
            (err) => {
              if (err) {
                console.error('Error creating admin user:', err);
              } else {
                console.log('✅ Default admin user created');
                console.log(`   Username: ${adminUsername}`);
                console.log(`   Password: ${adminPassword}`);
                console.log('   ⚠️  Please change the password after first login!');
              }
            }
          );
        });
      }
    });

    console.log('✅ Database initialized successfully');
  });
}

// Initialize on module load
initializeDatabase();

module.exports = db;
