const mysql = require('mysql2/promise');
let sqlite3=null;
try{
  sqlite3 =require('sqlite3').verbose();
} catch(err){
  console.warn('SQLite unavaible, using MYSQL only:',err.massage);
}
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

let activeDb = null;
let dbType = 'unknown';
let dbStatus = {
  connected: false,
  type: 'none',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'sociosolve_db',
  error: null,
  message: 'Initializing database...'
};

// Seed dataset
const seedProblems = [
  {
    title: 'Contaminated Drinking Water Supply in Sector 14',
    description: 'The municipal water pipeline has been leaking sewage into drinking supply lines for 5 days. Water is discolored and causing illnesses.',
    category: 'Water & Sanitation',
    urgency: 'Critical',
    status: 'Matched',
    location_name: 'Sector 14 Community Center, Rohini',
    latitude: 28.7183,
    longitude: 77.1234,
    citizen_name: 'Ramesh Kumar',
    citizen_contact: 'ramesh.k@example.com',
    upvotes: 48,
    ai_summary: 'High health hazard. Potential pathogen contamination. Recommend immediate filtration unit & pipeline overhaul.',
    ai_urgency_score: 92,
    matched_solver_type: 'University Chemical & Civil Eng Dept'
  },
  {
    title: 'Dangerous Potholes Causing Frequent Bike Accidents',
    description: 'Major crater-sized potholes near Metro Pillar 128 leading to severe traffic congestion and multiple bike skid accidents.',
    category: 'Roads & Infrastructure',
    urgency: 'High',
    status: 'In Progress',
    location_name: 'MG Road Junction, Ward 9',
    latitude: 28.6139,
    longitude: 77.2090,
    citizen_name: 'Priya Sharma',
    citizen_contact: 'priya.s@example.com',
    upvotes: 35,
    ai_summary: 'Structural road base degradation. Traffic risk. Cold mix asphalt polymer repair needed.',
    ai_urgency_score: 78,
    matched_solver_type: 'Civil Engineering Labs & Municipal Contractor'
  },
  {
    title: 'Open Garbage Dumping & Burning Toxic Smog',
    description: 'Illegal dumping of plastic and industrial waste behind government school. Burning creates severe smoke affecting children.',
    category: 'Environment & Pollution',
    urgency: 'Critical',
    status: 'Reported',
    location_name: 'Near Sarvodaya Vidyalaya, Mayur Vihar',
    latitude: 28.6012,
    longitude: 77.2985,
    citizen_name: 'Sunil Verma',
    citizen_contact: 'sunil.v@example.com',
    upvotes: 62,
    ai_summary: 'Severe air quality degradation with hazardous PM2.5 emissions. Needs immediate bio-remediation and waste segregation.',
    ai_urgency_score: 89,
    matched_solver_type: 'Environmental Sciences Faculty + Recycler Network'
  },
  {
    title: 'Frequent Grid Blackouts Disrupting Primary Health Clinic',
    description: 'Primary healthcare center experiences 6-8 hours daily blackout. Vaccines storage refrigerator temperature compromised.',
    category: 'Energy & Health',
    urgency: 'High',
    status: 'Matched',
    location_name: 'PHC Block B, Outer Ring Road',
    latitude: 28.6448,
    longitude: 77.1724,
    citizen_name: 'Dr. Anita Roy',
    citizen_contact: 'dr.anita@phc.org',
    upvotes: 51,
    ai_summary: 'Critical cold-chain vaccine vulnerability. Decentralized rooftop solar microgrid with LiFePO4 battery recommended.',
    ai_urgency_score: 85,
    matched_solver_type: 'Solar Tech Industry & Electrical Engineering Students'
  }
];

const seedAlerts = [
  {
    title: 'Flash Flood Alert & Urban Waterlogging Advisory',
    severity: 'Warning',
    category: 'Weather Hazard (IMD/NDMA)',
    region: 'Yamuna Floodplain Low-lying Sector',
    latitude: 28.6692,
    longitude: 77.2400,
    description: 'Water discharge upstream exceeding safe marks. Citizens advised to avoid underpasses and riverbank access.',
    is_active: 1
  },
  {
    title: 'Severe Air Quality Index (AQI 420) Alert',
    severity: 'Emergency',
    category: 'Environmental Hazard',
    region: 'North & East Metropolitan Zones',
    latitude: 28.6139,
    longitude: 77.2090,
    description: 'Hazardous PM2.5 levels. Anti-smog water mist canons dispatched. Vulnerable groups requested to stay indoors.',
    is_active: 1
  }
];

// Helper to normalize SQL syntax between MySQL and SQLite
function adaptQueryForSQLite(sql) {
  return sql
    .replace(/INT AUTO_INCREMENT PRIMARY KEY/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP/gi, 'DATETIME DEFAULT CURRENT_TIMESTAMP')
    .replace(/TIMESTAMP DEFAULT CURRENT_TIMESTAMP/gi, 'DATETIME DEFAULT CURRENT_TIMESTAMP')
    .replace(/DECIMAL\(\d+,\s*\d+\)/gi, 'REAL')
    .replace(/ENUM\([^)]+\)/gi, 'TEXT')
    .replace(/BOOLEAN/gi, 'INTEGER');
}

async function initMySQL() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  };

  // 1. Connect without database to create it if needed
  const tempConn = await mysql.createConnection(config);
  await tempConn.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'sociosolve_db'}\`;`);
  await tempConn.end();

  // 2. Connect pool to the actual database
  const pool = mysql.createPool({
    ...config,
    database: process.env.DB_NAME || 'sociosolve_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  // Verify connection
  const conn = await pool.getConnection();
  conn.release();

  // 3. Create tables
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      date_of_birth DATE,
      gender VARCHAR(50),
      state VARCHAR(100),
      village VARCHAR(150),
      password_hash VARCHAR(255),
      password_reset_token_hash CHAR(64),
      password_reset_expires_at BIGINT,
      role VARCHAR(50) DEFAULT 'citizen',
      organization VARCHAR(200),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS problems (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      category VARCHAR(100) NOT NULL,
      urgency VARCHAR(50) DEFAULT 'Medium',
      status VARCHAR(50) DEFAULT 'Reported',
      location_name VARCHAR(255) NOT NULL,
      latitude DECIMAL(10, 7) NOT NULL,
      longitude DECIMAL(10, 7) NOT NULL,
      citizen_name VARCHAR(150) NOT NULL,
      citizen_contact VARCHAR(100),
      upvotes INT DEFAULT 1,
      ai_summary TEXT,
      ai_urgency_score INT DEFAULT 50,
      matched_solver_type VARCHAR(100),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS solutions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      problem_id INT NOT NULL,
      solver_name VARCHAR(200) NOT NULL,
      solver_type VARCHAR(100) NOT NULL,
      proposal_title VARCHAR(255) NOT NULL,
      proposal_details TEXT NOT NULL,
      estimated_cost VARCHAR(100),
      estimated_timeline VARCHAR(100),
      status VARCHAR(50) DEFAULT 'Proposed',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS impact_records (
      id INT AUTO_INCREMENT PRIMARY KEY,
      problem_id INT NOT NULL,
      solution_id INT,
      beneficiaries_reached INT DEFAULT 0,
      citizen_satisfaction_rating INT DEFAULT 5,
      outcome_summary TEXT,
      verified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS emergency_alerts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      severity VARCHAR(50) DEFAULT 'Warning',
      category VARCHAR(100) NOT NULL,
      region VARCHAR(200) NOT NULL,
      latitude DECIMAL(10, 7) NOT NULL,
      longitude DECIMAL(10, 7) NOT NULL,
      description TEXT,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const userColumns = [
    ['date_of_birth', 'DATE'],
    ['gender', 'VARCHAR(50)'],
    ['state', 'VARCHAR(100)'],
    ['village', 'VARCHAR(150)'],
    ['password_hash', 'VARCHAR(255)'],
    ['password_reset_token_hash', 'CHAR(64)'],
    ['password_reset_expires_at', 'BIGINT']
  ];
  for (const [columnName, columnType] of userColumns) {
    const [existingColumns] = await pool.query(`SHOW COLUMNS FROM users LIKE '${columnName}'`);
    if (existingColumns.length === 0) {
      await pool.query(`ALTER TABLE users ADD COLUMN ${columnName} ${columnType}`);
    }
  }

  // Check if problems table is empty, if so, seed
  const [rows] = await pool.query('SELECT COUNT(*) as count FROM problems');
  if (rows[0].count === 0) {
    for (const p of seedProblems) {
      await pool.query(
        `INSERT INTO problems (title, description, category, urgency, status, location_name, latitude, longitude, citizen_name, citizen_contact, upvotes, ai_summary, ai_urgency_score, matched_solver_type)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [p.title, p.description, p.category, p.urgency, p.status, p.location_name, p.latitude, p.longitude, p.citizen_name, p.citizen_contact, p.upvotes, p.ai_summary, p.ai_urgency_score, p.matched_solver_type]
      );
    }
    for (const a of seedAlerts) {
      await pool.query(
        `INSERT INTO emergency_alerts (title, severity, category, region, latitude, longitude, description, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [a.title, a.severity, a.category, a.region, a.latitude, a.longitude, a.description, a.is_active]
      );
    }
  }

  return pool;
}

function initSQLite() {
  return new Promise((resolve, reject) => {
    const dbPath = path.join(__dirname, 'sociosolve.sqlite');
    const sqliteDb = new sqlite3.Database(dbPath, async (err) => {
      if (err) return reject(err);

      // Create tables in SQLite
      sqliteDb.serialize(() => {
        sqliteDb.run(`
          CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            date_of_birth TEXT,
            gender TEXT,
            state TEXT,
            village TEXT,
            password_hash TEXT,
            password_reset_token_hash TEXT,
            password_reset_expires_at INTEGER,
            role TEXT DEFAULT 'citizen',
            organization TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `);

        sqliteDb.run(`
          CREATE TABLE IF NOT EXISTS problems (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            category TEXT NOT NULL,
            urgency TEXT DEFAULT 'Medium',
            status TEXT DEFAULT 'Reported',
            location_name TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            citizen_name TEXT NOT NULL,
            citizen_contact TEXT,
            upvotes INTEGER DEFAULT 1,
            ai_summary TEXT,
            ai_urgency_score INTEGER DEFAULT 50,
            matched_solver_type TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `);

        sqliteDb.run(`
          CREATE TABLE IF NOT EXISTS solutions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            problem_id INTEGER NOT NULL,
            solver_name TEXT NOT NULL,
            solver_type TEXT NOT NULL,
            proposal_title TEXT NOT NULL,
            proposal_details TEXT NOT NULL,
            estimated_cost TEXT,
            estimated_timeline TEXT,
            status TEXT DEFAULT 'Proposed',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
          )
        `);

        sqliteDb.run(`
          CREATE TABLE IF NOT EXISTS impact_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            problem_id INTEGER NOT NULL,
            solution_id INTEGER,
            beneficiaries_reached INTEGER DEFAULT 0,
            citizen_satisfaction_rating INTEGER DEFAULT 5,
            outcome_summary TEXT,
            verified_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `);

        sqliteDb.run(`
          CREATE TABLE IF NOT EXISTS emergency_alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            severity TEXT DEFAULT 'Warning',
            category TEXT NOT NULL,
            region TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            description TEXT,
            is_active INTEGER DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `);

        sqliteDb.all('PRAGMA table_info(users)', (columnsErr, columns) => {
          if (columnsErr) return reject(columnsErr);

          const userColumns = [
            ['date_of_birth', 'TEXT'],
            ['gender', 'TEXT'],
            ['state', 'TEXT'],
            ['village', 'TEXT'],
            ['password_hash', 'TEXT'],
            ['password_reset_token_hash', 'TEXT'],
            ['password_reset_expires_at', 'INTEGER']
          ];
          const ensureUserColumns = (index) => {
            if (index >= userColumns.length) return seedDatabase();
            const [columnName, columnType] = userColumns[index];
            if (columns.some(column => column.name === columnName)) {
              return ensureUserColumns(index + 1);
            }
            sqliteDb.run(`ALTER TABLE users ADD COLUMN ${columnName} ${columnType}`, (alterErr) => {
              if (alterErr) return reject(alterErr);
              ensureUserColumns(index + 1);
            });
          };

          const seedDatabase = () => {
            sqliteDb.get('SELECT COUNT(*) as count FROM problems', (err, row) => {
              if (err) return reject(err);
              if (row && row.count === 0) {
                const stmt = sqliteDb.prepare(`
                  INSERT INTO problems (title, description, category, urgency, status, location_name, latitude, longitude, citizen_name, citizen_contact, upvotes, ai_summary, ai_urgency_score, matched_solver_type)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `);
                seedProblems.forEach(p => {
                  stmt.run(p.title, p.description, p.category, p.urgency, p.status, p.location_name, p.latitude, p.longitude, p.citizen_name, p.citizen_contact, p.upvotes, p.ai_summary, p.ai_urgency_score, p.matched_solver_type);
                });
                stmt.finalize();

                const alertStmt = sqliteDb.prepare(`
                  INSERT INTO emergency_alerts (title, severity, category, region, latitude, longitude, description, is_active)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                `);
                seedAlerts.forEach(a => {
                  alertStmt.run(a.title, a.severity, a.category, a.region, a.latitude, a.longitude, a.description, a.is_active);
                });
                alertStmt.finalize();
              }
              resolve(sqliteDb);
            });
          };

          ensureUserColumns(0);
        });
      });
    });
  });
}

// Unified initialization
async function setupDatabase() {
  console.log('[DB] Connecting to database...');
  try {
    const pool = await initMySQL();
    activeDb = pool;
    dbType = 'MySQL';
    dbStatus = {
      connected: true,
      type: 'MySQL (Dedicated Server)',
      host: `${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 3306}`,
      database: process.env.DB_NAME || 'sociosolve_db',
      error: null,
      message: 'Successfully connected to MySQL database engine!'
    };
    console.log('[DB] Connected to MySQL successfully!');
  } catch (mysqlErr) {
    console.warn(`[DB] MySQL connection attempt failed (${mysqlErr.message}).`);
    console.log('[DB] Activating SQLite fallback engine so server runs seamlessly...');

    try {
      const sqliteDb = await initSQLite();
      activeDb = sqliteDb;
      dbType = 'SQLite';
      dbStatus = {
        connected: true,
        type: 'SQLite (Embedded Fallback)',
        host: 'Local Embedded File (sociosolve.sqlite)',
        database: 'sociosolve.sqlite',
        error: `MySQL: ${mysqlErr.message}`,
        message: 'Running in SQLite mode. To switch to MySQL, update DB_PASSWORD in backend/.env'
      };
      console.log('[DB] SQLite initialized and operational!');
    } catch (sqliteErr) {
      dbStatus = {
        connected: false,
        type: 'Failed',
        host: 'None',
        database: 'None',
        error: sqliteErr.message,
        message: 'Failed to initialize both MySQL and SQLite'
      };
      console.error('[DB] Failed to initialize database:', sqliteErr);
    }
  }
}

// Unified Query Function
async function query(sql, params = []) {
  if (!activeDb) {
    await setupDatabase();
  }

  if (dbType === 'MySQL') {
    const [results] = await activeDb.query(sql, params);
    if (results && results.insertId !== undefined) {
      return { insertId: results.insertId, affectedRows: results.affectedRows, rows: results };
    }
    return results;
  } else if (dbType === 'SQLite') {
    const adaptedSql = adaptQueryForSQLite(sql);
    return new Promise((resolve, reject) => {
      const isSelect = /^\s*(SELECT|PRAGMA)/i.test(adaptedSql);
      if (isSelect) {
        activeDb.all(adaptedSql, params, (err, rows) => {
          if (err) return reject(err);
          resolve(rows || []);
        });
      } else {
        activeDb.run(adaptedSql, params, function(err) {
          if (err) return reject(err);
          resolve({ insertId: this.lastID, affectedRows: this.changes });
        });
      }
    });
  } else {
    throw new Error('Database is not initialized.');
  }
}

module.exports = {
  setupDatabase,
  query,
  getDbType: () => dbType,
  getStatus: () => dbStatus
};
