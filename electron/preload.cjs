const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("koprima", {
  getAppInfo: () => ipcRenderer.invoke("app:info"),
  getAuthStatus: () => ipcRenderer.invoke("auth:status"),
  setupAdmin: (username, password) => ipcRenderer.invoke("auth:setup", username, password),
  login: (username, password) => ipcRenderer.invoke("auth:login", username, password),
  exportBackup: () => ipcRenderer.invoke("backup:export"),
  importBackup: () => ipcRenderer.invoke("backup:import"),
  logActivity: (action, description) => ipcRenderer.invoke("app:log", action, description),
  listLetters: () => ipcRenderer.invoke("letters:list"),
  listMembers: () => ipcRenderer.invoke("members:list"),
  saveMember: (payload) => ipcRenderer.invoke("members:save", payload),
  deleteMember: (id) => ipcRenderer.invoke("members:delete", id),
  saveLetter: (payload) => ipcRenderer.invoke("letters:save", payload),
  deleteLetter: (id) => ipcRenderer.invoke("letters:delete", id),
  getLetterSettings: () => ipcRenderer.invoke("letters:settings:get"),
  saveLetterSettings: (payload) => ipcRenderer.invoke("letters:settings:save", payload)
});
