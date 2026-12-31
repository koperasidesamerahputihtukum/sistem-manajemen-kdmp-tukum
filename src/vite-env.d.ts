/// <reference types="vite/client" />


type LetterRecord = { id:number; letter_number:string; letter_type:string; subject:string; nature:string; attachment:string; recipient:string; event_day:string; event_date:string; event_time:string; event_place:string; body:string; signatory:string; status:string; created_at:string; updated_at:string };
type MemberRecord = { id:number; member_number:string; full_name:string; national_id:string; phone:string; address:string; join_date:string; status:string; created_at:string; updated_at:string };
type BusinessUnitRecord = { id:number; business_name:string; business_type:string; address:string; person_in_charge:string; phone:string; start_date:string; status:string; description:string; created_at:string; updated_at:string };
type InventoryItem = { id:number; item_code:string; item_name:string; category:string; unit:string; stock:number; minimum_stock:number; purchase_price:number; selling_price:number; supplier:string; notes:string; created_at:string; updated_at:string };
type SaleItem = { inventory_id?:number; item_name:string; quantity:number; unit:string; purchase_price:number; unit_price:number };
type SaleRecord = { id:number; invoice_number:string; sale_date:string; customer:string; payment_method:string; items:SaleItem[]; total_amount:number; notes:string; created_at:string; updated_at:string };
type DocumentRecord = { id:number; title:string; category:string; description:string; file_name:string; mime_type:string; file_size:number; file_data_url:string; created_at:string; updated_at:string };
type LetterSettings = { id:number; organization_name:string; address:string; phone:string; email:string; village_line:string; logo_data_url:string; numbering_format:string; signatory:string };

interface Window {
  koprima: {
    getAuthStatus: () => Promise<{ configured: boolean; authenticated?: boolean }>;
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
    listLetters: () => Promise<LetterRecord[]>;
    listDocuments: () => Promise<DocumentRecord[]>;
    saveDocument: (payload: Partial<DocumentRecord>) => Promise<DocumentRecord>;
    deleteDocument: (id:number) => Promise<{success:boolean}>;
    listMembers: () => Promise<MemberRecord[]>;
    listInventory: () => Promise<InventoryItem[]>;
    listBusinessUnits: () => Promise<BusinessUnitRecord[]>;
    saveBusinessUnit: (payload: Partial<BusinessUnitRecord>) => Promise<BusinessUnitRecord>;
    deleteBusinessUnit: (id:number) => Promise<{success:boolean}>;
    saveInventory: (payload: Partial<InventoryItem>) => Promise<InventoryItem>;
    deleteInventory: (id:number) => Promise<{success:boolean}>;
    listSales: () => Promise<SaleRecord[]>;
    saveSale: (payload: Partial<SaleRecord>) => Promise<SaleRecord>;
    deleteSale: (id:number) => Promise<{success:boolean}>;
    saveMember: (payload: Partial<MemberRecord>) => Promise<MemberRecord>;
    deleteMember: (id:number) => Promise<{success:boolean}>;
    saveLetter: (payload: Partial<LetterRecord>) => Promise<LetterRecord>;
    deleteLetter: (id: number) => Promise<{ success: boolean }>;
    getLetterSettings: () => Promise<LetterSettings>;
    saveLetterSettings: (payload: LetterSettings) => Promise<LetterSettings>;

  };
}
