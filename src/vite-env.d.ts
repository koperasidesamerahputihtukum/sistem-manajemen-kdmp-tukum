/// <reference types="vite/client" />

interface Window {
  koprima: {
    getAuthStatus: () => Promise<{ configured: boolean }>;
    setupAdmin: (username: string, password: string) => Promise<{ success: boolean }>;
    login: (username: string, password: string) => Promise<{ success: boolean }>;
    getAppInfo: () => Promise<{
      name: string;
      version: string;
      platform: string;
      databasePath: string;
      documentsPath: string;
      backupsPath: string;
      onlineRequired: boolean;
    }>;
    exportBackup: () => Promise<{ canceled: boolean; filePath?: string }>;
    importBackup: () => Promise<{ canceled: boolean; restored?: boolean; safetyCopy?: string }>;
    logActivity: (action: string, description: string) => Promise<boolean>;
  };
}
