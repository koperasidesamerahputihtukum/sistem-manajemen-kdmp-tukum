const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("koprima", {
  getAppInfo: () => ipcRenderer.invoke("app:info"),
  exportBackup: () => ipcRenderer.invoke("backup:export"),
  importBackup: () => ipcRenderer.invoke("backup:import"),
  logActivity: (action, description) => ipcRenderer.invoke("app:log", action, description)
});
