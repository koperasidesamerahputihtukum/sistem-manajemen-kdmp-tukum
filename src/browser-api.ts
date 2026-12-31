const request = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const response = await fetch(`/api/${path}`, {
    ...init,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(init.headers || {}) }
  });
  const body = await response.json().catch(() => ({})) as { error?: string } & T;
  if (!response.ok) throw new Error(body.error || `Permintaan gagal (${response.status}).`);
  return body;
};

if (typeof window !== "undefined" && !window.koprima) {
  Object.defineProperty(window, "koprima", {
    configurable: false,
    value: {
      getAppInfo: async () => ({
        name: "KOPRIMA", version: "0.1.0", platform: "Web / Cloudflare",
        databasePath: "Cloudflare D1 (online)", documentsPath: "Cloudflare R2 (belum dikonfigurasi)",
        backupsPath: "Cloudflare D1", onlineRequired: true
      }),
      getAuthStatus: () => request<{ configured: boolean; authenticated: boolean }>("auth/status"),
      setupAdmin: (username: string, password: string) => request<{ success: boolean }>("auth/setup", { method: "POST", body: JSON.stringify({ username, password }) }),
      login: (username: string, password: string) => request<{ success: boolean }>("auth/login", { method: "POST", body: JSON.stringify({ username, password }) }),
      exportBackup: async () => ({ canceled: true }),
      importBackup: async () => ({ canceled: true }),
      logActivity: (action: string, description: string) => request<boolean>("activity", { method: "POST", body: JSON.stringify({ action, description }) }),
      listLetters: () => request<LetterRecord[]>("letters"),
      listDocuments: () => request<DocumentRecord[]>("documents"),
      saveDocument: (payload: Partial<DocumentRecord>) => request<DocumentRecord>("documents", {method:"POST",body:JSON.stringify(payload)}),
      deleteDocument: (id:number) => request<{success:boolean}>(`documents?id=${id}`, {method:"DELETE"}),
      listMembers: () => request<MemberRecord[]>("members"),
      listInventory: () => request<InventoryItem[]>("inventory"),
      listBusinessUnits: () => request<BusinessUnitRecord[]>("business-units"),
      saveBusinessUnit: (payload: Partial<BusinessUnitRecord>) => request<BusinessUnitRecord>("business-units", {method:"POST",body:JSON.stringify(payload)}),
      deleteBusinessUnit: (id:number) => request<{success:boolean}>(`business-units?id=${id}`, {method:"DELETE"}),
      saveInventory: (payload: Partial<InventoryItem>) => request<InventoryItem>("inventory", {method:"POST",body:JSON.stringify(payload)}),
      deleteInventory: (id:number) => request<{success:boolean}>("inventory?id="+id, {method:"DELETE"}),
      listSales: () => request<SaleRecord[]>("sales"),
      saveSale: (payload: Partial<SaleRecord>) => request<SaleRecord>("sales", {method:"POST",body:JSON.stringify(payload)}),
      deleteSale: (id:number) => request<{success:boolean}>(`sales?id=${id}`, {method:"DELETE"}),
      saveMember: (payload: Partial<MemberRecord>) => request<MemberRecord>("members", {method:"POST",body:JSON.stringify(payload)}),
      deleteMember: (id:number) => request<{success:boolean}>(`members?id=${id}`, {method:"DELETE"}),
      saveLetter: (payload: Partial<LetterRecord>) => request<LetterRecord>("letters", { method: "POST", body: JSON.stringify(payload) }),
      deleteLetter: (id: number) => request<{ success: boolean }>(`letters?id=${id}`, { method: "DELETE" }),
      getLetterSettings: () => request<LetterSettings>("letter-settings"),
      saveLetterSettings: (payload: LetterSettings) => request<LetterSettings>("letter-settings", { method: "POST", body: JSON.stringify(payload) })
    } as typeof window.koprima
  });
}
