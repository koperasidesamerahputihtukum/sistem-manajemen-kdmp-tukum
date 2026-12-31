CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  description TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS letters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  letter_number TEXT NOT NULL UNIQUE,
  letter_type TEXT NOT NULL DEFAULT 'Keluar',
  subject TEXT NOT NULL,
  nature TEXT NOT NULL DEFAULT 'Biasa',
  attachment TEXT NOT NULL DEFAULT '',
  recipient TEXT NOT NULL DEFAULT '',
  event_day TEXT NOT NULL DEFAULT '',
  event_date TEXT NOT NULL DEFAULT '',
  event_time TEXT NOT NULL DEFAULT '',
  event_place TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  signatory TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS letter_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  organization_name TEXT NOT NULL DEFAULT 'KOPERASI DESA MERAH PUTIH TUKUM',
  address TEXT NOT NULL DEFAULT 'Desa Tukum, Kecamatan Tekung, Kabupaten Lumajang',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  village_line TEXT NOT NULL DEFAULT '',
  logo_data_url TEXT NOT NULL DEFAULT '',
  numbering_format TEXT NOT NULL DEFAULT '{nomor}/KDMP-TKM/{bulan}/{tahun}',
  signatory TEXT NOT NULL DEFAULT ''
);
INSERT OR IGNORE INTO letter_settings (id) VALUES (1);
