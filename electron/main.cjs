const { app, BrowserWindow, ipcMain, dialog, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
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

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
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
    check.pragma("quick_check");
    const tables = check.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    if (!tables.some((table) => table.name === "admin_users") ||
        !tables.some((table) => table.name === "app_settings")) {
      throw new Error("File bukan backup KOPRIMA yang valid.");
    }
  } finally {
    if (check) check.close();
  }

  db.pragma("wal_checkpoint(TRUNCATE)");
  db.close();
  const safetyCopy = path.join(paths.backups, `before-restore-${Date.now()}.db`);
  if (fs.existsSync(paths.database)) fs.copyFileSync(paths.database, safetyCopy);
  fs.copyFileSync(source, paths.database);
  db = new Database(paths.database);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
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
