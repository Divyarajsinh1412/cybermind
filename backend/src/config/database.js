require('dotenv').config();
const path = require('path');
const knex = require('knex');

const dbType = process.env.DB_TYPE || 'sqlite';

let dbConfig;

if (dbType === 'mysql') {
  dbConfig = {
    client: 'mysql2',
    connection: {
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'cybermind',
      charset: 'utf8mb4'
    },
    pool: { min: 2, max: 10 }
  };
} else {
  // Default: SQLite3 for zero-configuration, high-reliability local execution
  const sqliteFile = path.resolve(
    __dirname,
    '../../',
    process.env.DB_SQLITE_PATH || 'database/cybermind.sqlite'
  );
  const fs = require('fs');
  const dbDir = path.dirname(sqliteFile);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  dbConfig = {
    client: 'sqlite3',
    connection: {
      filename: sqliteFile
    },
    useNullAsDefault: true,
    pool: {
      afterCreate: (conn, cb) => {
        conn.run('PRAGMA foreign_keys = ON;', cb);
      }
    }
  };
}

const db = knex(dbConfig);

module.exports = {
  db,
  dbType
};

