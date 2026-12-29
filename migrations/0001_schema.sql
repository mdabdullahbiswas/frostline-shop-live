-- FROSTLINE D1 schema. The Pages Function also creates these tables
-- idempotently on first request, so running this migration is optional.
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL, category TEXT NOT NULL, price INTEGER NOT NULL,
  compare_price INTEGER, colors TEXT NOT NULL, fabric TEXT NOT NULL,
  description TEXT NOT NULL, stock TEXT NOT NULL, image_key TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_no TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL, phone TEXT NOT NULL, district TEXT NOT NULL,
  area TEXT NOT NULL, address TEXT NOT NULL, items TEXT NOT NULL,
  subtotal INTEGER NOT NULL, discount INTEGER NOT NULL DEFAULT 0,
  delivery_charge INTEGER NOT NULL, total INTEGER NOT NULL,
  advance_amount INTEGER NOT NULL DEFAULT 0, advance_trxid TEXT,
  coupon TEXT, status TEXT NOT NULL DEFAULT 'new',
  risk_flags TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS incomplete_checkouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, session_key TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL,
  district TEXT NOT NULL DEFAULT '', area TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '', cart_summary TEXT NOT NULL DEFAULT '',
  cart_total INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
  phone TEXT NOT NULL, message TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, salt TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, admin_id INTEGER NOT NULL,
  expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS login_attempts (
  key TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL);
