const { app, BrowserWindow, ipcMain, dialog, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");
const Database = require("better-sqlite3");

let mainWindow;
let db;

function getDataPaths() {
  const root = path.join(app.getPath("userData"), "KOPRIMA");
  const documents = path.join(root, "documents");
  const backups = path.join(root, "backups");
  fs.mkdirSync(documents, { recursive: true });
  fs.mkdirSync(backups, { recursive: true });
  return { root, documents, backups, database: path.join(root, "koprima.db") };
}

function initializeDatabase() {
  const paths = getDataPaths();
  db = new Database(paths.database);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      must_change_password INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      description TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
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
  `);
  return paths;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: "#f5f7f5",
    title: "KOPRIMA — KDMP Tukum",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  if (!app.isPackaged) {
    mainWindow.loadURL("http://127.0.0.1:5173");
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) shell.openExternal(url);
    return { action: "deny" };
  });
}

ipcMain.handle("app:info", () => {
  const paths = getDataPaths();
  return {
    name: "KOPRIMA",
    version: app.getVersion(),
    platform: process.platform,
    databasePath: paths.database,
    documentsPath: paths.documents,
    backupsPath: paths.backups,
    onlineRequired: false
  };
});

ipcMain.handle("auth:status", () => ({
  configured: Boolean(db.prepare("SELECT id FROM admin_users WHERE id = 1").get())
}));

ipcMain.handle("auth:setup", (_event, username, password) => {
  const cleanUsername = String(username || "").trim();
  const cleanPassword = String(password || "");
  if (!/^[a-zA-Z0-9._-]{4,32}$/.test(cleanUsername)) {
    throw new Error("Username harus 4-32 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.");
  }
  if (cleanPassword.length < 10) throw new Error("Password minimal 10 karakter.");
  if (db.prepare("SELECT id FROM admin_users LIMIT 1").get()) {
    throw new Error("Akun Admin sudah dibuat. Pembuatan akun awal hanya dapat dilakukan sekali.");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(cleanPassword, salt, 64).toString("hex");
  db.prepare("INSERT INTO admin_users (id, username, password_hash, must_change_password) VALUES (1, ?, ?, 0)")
    .run(cleanUsername, salt + ":" + hash);
  db.prepare("INSERT INTO activity_logs (action, description) VALUES (?, ?)")
    .run("ADMIN_SETUP", "Akun Admin utama dibuat.");
  return { success: true };
});

ipcMain.handle("auth:login", (_event, username, password) => {
  const user = db.prepare("SELECT username, password_hash FROM admin_users WHERE id = 1").get();
  if (!user || user.username !== String(username || "").trim()) return { success: false };
  const [salt, storedHash] = user.password_hash.split(":");
  const suppliedHash = crypto.scryptSync(String(password || ""), salt, 64).toString("hex");
  const a = Buffer.from(storedHash, "hex");
  const b = Buffer.from(suppliedHash, "hex");
  const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (valid) {
    db.prepare("INSERT INTO activity_logs (action, description) VALUES (?, ?)")
      .run("ADMIN_LOGIN", "Admin berhasil masuk.");
  }
  return { success: valid };
});

ipcMain.handle("backup:export", async () => {
  const paths = getDataPaths();
  const result = await dialog.showSaveDialog(mainWindow, {
    title: "Simpan Backup Database KOPRIMA",
    defaultPath: path.join(paths.backups, `koprima-backup-${new Date().toISOString().slice(0, 10)}.db`),
    filters: [{ name: "SQLite Database", extensions: ["db"] }]
  });
  if (result.canceled || !result.filePath) return { canceled: true };
  db.pragma("wal_checkpoint(TRUNCATE)");
  fs.copyFileSync(paths.database, result.filePath);
  return { canceled: false, filePath: result.filePath };
});

ipcMain.handle("backup:import", async () => {
  const paths = getDataPaths();
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Pilih Backup Database KOPRIMA",
    properties: ["openFile"],
    filters: [{ name: "SQLite Database", extensions: ["db"] }]
  });
  if (result.canceled || !result.filePaths[0]) return { canceled: true };
  const source = result.filePaths[0];
  let check;
  try {
    check = new Database(source, { readonly: true });
    const integrity = check.pragma("quick_check", { simple: true });
    if (integrity !== "ok") throw new Error("Integritas database backup tidak valid.");
    const tables = check.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    if (!tables.some((table) => table.name === "admin_users") ||
        !tables.some((table) => table.name === "app_settings")) {
      throw new Error("File bukan backup KOPRIMA yang valid.");
    }
  } finally {
    if (check) check.close();
  }

  db.pragma("wal_checkpoint(TRUNCATE)");
  db.pragma("wal_checkpoint(TRUNCATE)");
  db.close();
  const safetyCopy = path.join(paths.backups, `before-restore-${Date.now()}.db`);
  if (fs.existsSync(paths.database)) fs.copyFileSync(paths.database, safetyCopy);
  fs.copyFileSync(source, paths.database);
  db = new Database(paths.database);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  app.relaunch();
  app.exit(0);
  return { canceled: false, restored: true, safetyCopy };
});

ipcMain.handle("app:log", (_event, action, description) => {
  if (!db) return false;
  db.prepare("INSERT INTO activity_logs (action, description) VALUES (?, ?)").run(
    String(action).slice(0, 80),
    String(description || "").slice(0, 500)
  );
  return true;
});

app.whenReady().then(() => {
  initializeDatabase();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (db && db.open) db.close();
  if (process.platform !== "darwin") app.quit();
});
