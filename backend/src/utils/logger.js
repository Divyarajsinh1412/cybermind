/**
 * Centralized Logger for CyberMind Platform
 */

const info = (msg, meta = {}) => {
  console.log(`[INFO]  [${new Date().toISOString()}] ${msg}`, Object.keys(meta).length ? JSON.stringify(meta) : '');
};

const warn = (msg, meta = {}) => {
  console.warn(`[WARN]  [${new Date().toISOString()}] ${msg}`, Object.keys(meta).length ? JSON.stringify(meta) : '');
};

const error = (msg, err = null) => {
  console.error(`[ERROR] [${new Date().toISOString()}] ${msg}`, err ? err.stack || err : '');
};

const security = (msg, meta = {}) => {
  console.log(`[SEC]   [${new Date().toISOString()}] 🛡️  ${msg}`, Object.keys(meta).length ? JSON.stringify(meta) : '');
};

module.exports = {
  info,
  warn,
  error,
  security
};

