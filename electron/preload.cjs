const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("koprima", {
  getAppInfo: () => ipcRenderer.invoke("app:info"),
  getAuthStatus: () => ipcRenderer.invoke("auth:status"),
  setupAdmin: (username, password) => ipcRenderer.invoke("auth:setup", username, password),
  login: (username, password) => ipcRenderer.invoke("auth:login", username, password),
  exportBackup: () => ipcRenderer.invoke("backup:export"),
  importBackup: () => ipcRenderer.invoke("backup:import"),
  logActivity: (action, description) => ipcRenderer.invoke("app:log", action, description)
});
