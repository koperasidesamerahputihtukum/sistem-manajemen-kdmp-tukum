import { useEffect, useState, type FormEvent } from "react";
import {
  Activity, Archive, ArrowDownToLine, ArrowUpFromLine, Bell, BookOpen,
  BriefcaseBusiness, CalendarDays, ChartNoAxesCombined, ChevronDown,
  CircleHelp, FileText, FolderOpen, LayoutDashboard, Menu,
  Package, Settings, ShieldCheck, Users, X, LockKeyhole,
  Plus, Search, Pencil, Trash2, Save, ArrowLeft
} from "lucide-react";

type AppInfo = Awaited<ReturnType<typeof window.koprima.getAppInfo>>;

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard, section: "UTAMA" },
  { label: "Persuratan", icon: FileText, section: "ADMINISTRASI" },
  { label: "Keanggotaan", icon: Users, section: "ADMINISTRASI" },
  { label: "Pencatatan Penjualan", icon: ChartNoAxesCombined, section: "USAHA" },
  { label: "Manajemen Persediaan", icon: Package, section: "USAHA" },
  { label: "Administrasi Usaha", icon: BriefcaseBusiness, section: "USAHA" },
  { label: "Laporan Manajemen", icon: BookOpen, section: "PELAPORAN" },
  { label: "Dokumentasi", icon: Archive, section: "PELAPORAN" },
  { label: "Pengaturan", icon: Settings, section: "SISTEM" }
];

function App() {
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [authConfigured, setAuthConfigured] = useState<boolean | null>(null);
  const [initializationError, setInitializationError] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [active, setActive] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [backupMessage, setBackupMessage] = useState("");
  const [letters, setLetters] = useState<LetterRecord[]>([]);
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [businessUnits, setBusinessUnits] = useState<BusinessUnitRecord[]>([]);
  const [managementReportMessage, setManagementReportMessage] = useState("");
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [documentSearch, setDocumentSearch] = useState("");
  const [documentMessage, setDocumentMessage] = useState("");
  const [documentBusy, setDocumentBusy] = useState(false);
  const [documentForm, setDocumentForm] = useState({title:"",category:"Umum",description:"",file_name:"",mime_type:"",file_size:0,file_data_url:""});
  const [businessSearch, setBusinessSearch] = useState("");
  const [businessFormOpen, setBusinessFormOpen] = useState(false);
  const [editingBusiness, setEditingBusiness] = useState<number | null>(null);
  const [businessMessage, setBusinessMessage] = useState("");
  const emptyBusiness = { business_name:"", business_type:"Perdagangan", address:"", person_in_charge:"", phone:"", start_date:new Date().toISOString().slice(0,10), status:"Aktif", description:"" };
  const [businessForm, setBusinessForm] = useState(emptyBusiness);
  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryFormOpen, setInventoryFormOpen] = useState(false);
  const [editingInventory, setEditingInventory] = useState<number | null>(null);
  const [inventoryMessage, setInventoryMessage] = useState("");
  const emptyInventory = { item_name:"", item_code:"", category:"", unit:"pcs", stock:0, minimum_stock:0, purchase_price:0, selling_price:0, supplier:"", notes:"" };
  const [inventoryForm, setInventoryForm] = useState(emptyInventory);
  const [saleSearch, setSaleSearch] = useState("");
  const todayForReport = new Date().toISOString().slice(0,10);
  const [reportStart, setReportStart] = useState(todayForReport.slice(0,8)+"01");
  const [reportEnd, setReportEnd] = useState(todayForReport);
  const [saleFormOpen, setSaleFormOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<number | null>(null);
  const [saleMessage, setSaleMessage] = useState("");
  const emptySale = { sale_date:new Date().toISOString().slice(0,10), customer:"", payment_method:"Tunai", notes:"" };
  const [saleForm, setSaleForm] = useState(emptySale);
  const [saleItems, setSaleItems] = useState<SaleItem[]>([{item_name:"",inventory_id:undefined,quantity:1,unit:"pcs",purchase_price:0,unit_price:0}]);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberFormOpen, setMemberFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<number | null>(null);
  const [memberMessage, setMemberMessage] = useState("");
  const emptyMember = { full_name:"", national_id:"", phone:"", address:"", join_date:new Date().toISOString().slice(0,10), status:"Aktif" };
  const [memberForm, setMemberForm] = useState(emptyMember);
  const [letterSearch, setLetterSearch] = useState("");
  const [letterFormOpen, setLetterFormOpen] = useState(false);
  const [editingLetter, setEditingLetter] = useState<number | null>(null);
  const [letterMessage, setLetterMessage] = useState("");
  const [paperSize, setPaperSize] = useState<"A4" | "F4">("A4");
  const defaultLetterSettings: LetterSettings = { id:1, organization_name:"KOPERASI DESA MERAH PUTIH TUKUM", address:"Desa Tukum, Kecamatan Tekung, Kabupaten Lumajang", phone:"", email:"", village_line:"", logo_data_url:"", numbering_format:"{nomor}/KDMP-TKM/{bulan}/{tahun}", signatory:"" };
  const [letterSettings, setLetterSettings] = useState<LetterSettings>(defaultLetterSettings);
  const [settingsMessage, setSettingsMessage] = useState("");
  const [generatedNumber, setGeneratedNumber] = useState("");
  const emptyLetter = { letter_type:"Keluar", subject:"", nature:"Biasa", attachment:"", recipient:"", event_day:"", event_date:"", event_time:"", event_place:"", body:"", closing:"Demikian surat ini kami sampaikan, atas perhatiannya kami sampaikan terima kasih.", signatory:"", status:"Draft" };
  const [letterForm, setLetterForm] = useState(emptyLetter);
  const [signers, setSigners] = useState<Array<{name:string; title:string; knowing:boolean}>>([{name:"", title:"Ketua", knowing:false}]);

  useEffect(() => {
    let active = true;
    Promise.all([window.koprima.getAppInfo(), window.koprima.getAuthStatus()])
      .then(([appInfo, status]) => {
        if (!active) return;
        setInfo(appInfo);
        setAuthConfigured(status.configured);
        setAuthenticated(Boolean(status.authenticated));
      })
      .catch((error: unknown) => {
        if (!active) return;
        setInitializationError(error instanceof Error ? error.message : "Layanan KOPRIMA belum dapat dihubungi.");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (authenticated) {
      window.koprima.getLetterSettings().then(value => setLetterSettings({ ...defaultLetterSettings, ...value })).catch(() => setSettingsMessage("Pengaturan kop surat gagal dimuat."));
    }
    if (authenticated && active === "Keanggotaan") {
      window.koprima.listMembers().then(setMembers).catch(() => setMemberMessage("Gagal memuat data anggota."));
    }
    if (authenticated && active === "Persuratan") {
      window.koprima.listLetters().then(setLetters).catch(() => setLetterMessage("Gagal memuat arsip surat."));
    }
    if (authenticated && active === "Dokumentasi") {
      window.koprima.listDocuments().then(setDocuments).catch(() => setDocumentMessage("Gagal memuat arsip dokumentasi."));
    }
    if (authenticated && active === "Laporan Manajemen") {
      Promise.all([window.koprima.listMembers(),window.koprima.listSales(),window.koprima.listInventory(),window.koprima.listBusinessUnits(),window.koprima.getLetterSettings()]).then(([m,sa,inv,biz,settings])=>{setMembers(m);setSales(sa);setInventory(inv);setBusinessUnits(biz);setLetterSettings({...defaultLetterSettings,...settings});}).catch(()=>setManagementReportMessage("Sebagian data laporan gagal dimuat. Silakan buka kembali menu Laporan Manajemen."));
    }
    if (authenticated && active === "Administrasi Usaha") {
      window.koprima.listBusinessUnits().then(setBusinessUnits).catch(() => setBusinessMessage("Gagal memuat data unit usaha."));
    }
    if (authenticated && active === "Manajemen Persediaan") {
      window.koprima.listInventory().then(setInventory).catch(() => setInventoryMessage("Gagal memuat data persediaan."));
    }
    if (authenticated && active === "Pencatatan Penjualan") {
      window.koprima.listSales().then(setSales).catch(() => setSaleMessage("Gagal memuat data penjualan."));
      window.koprima.listInventory().then(setInventory).catch(() => setSaleMessage("Gagal memuat data persediaan barang."));
    }
  }, [authenticated, active]);


  async function saveMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await window.koprima.saveMember({ ...memberForm, ...(editingMember ? { id:editingMember } : {}) });
      setMembers(await window.koprima.listMembers());
      setMemberMessage(editingMember ? "Data anggota berhasil diperbarui." : "Anggota berhasil didaftarkan.");
      setMemberFormOpen(false); setEditingMember(null); setMemberForm(emptyMember);
    } catch (error) { setMemberMessage(error instanceof Error ? error.message : "Data anggota gagal disimpan."); }
  }
  function editMember(member:MemberRecord) {
    setMemberForm({full_name:member.full_name,national_id:member.national_id,phone:member.phone,address:member.address,join_date:member.join_date,status:member.status});
    setEditingMember(member.id); setMemberFormOpen(true); setMemberMessage("");
  }
  async function removeMember(id:number) {
    if(!window.confirm("Hapus data anggota ini?")) return;
    try { await window.koprima.deleteMember(id); setMembers(await window.koprima.listMembers()); setMemberMessage("Data anggota berhasil dihapus."); }
    catch(error) { setMemberMessage(error instanceof Error?error.message:"Data anggota gagal dihapus."); }
  }

  async function saveDocument(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!documentForm.file_data_url){setDocumentMessage("Pilih berkas yang akan diarsipkan.");return;}
    setDocumentBusy(true);
    try {
      await window.koprima.saveDocument(documentForm);
      setDocuments(await window.koprima.listDocuments());
      setDocumentMessage("Dokumen berhasil disimpan ke arsip koperasi.");
      setDocumentForm({title:"",category:"Umum",description:"",file_name:"",mime_type:"",file_size:0,file_data_url:""});
    } catch(error) { setDocumentMessage(error instanceof Error?error.message:"Dokumen gagal disimpan."); }
    finally { setDocumentBusy(false); }
  }
  async function removeDocument(id:number) {
    if(!window.confirm("Hapus dokumen ini dari arsip?")) return;
    try { await window.koprima.deleteDocument(id); setDocuments(await window.koprima.listDocuments()); setDocumentMessage("Dokumen berhasil dihapus."); }
    catch(error) { setDocumentMessage(error instanceof Error?error.message:"Dokumen gagal dihapus."); }
  }
  function downloadDocument(item:DocumentRecord) {
    const link=document.createElement("a"); link.href=item.file_data_url; link.download=item.file_name; document.body.appendChild(link); link.click(); link.remove();
  }
  async function saveBusiness(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await window.koprima.saveBusinessUnit({...businessForm,...(editingBusiness?{id:editingBusiness}:{})});
      setBusinessUnits(await window.koprima.listBusinessUnits());
      setBusinessMessage(editingBusiness?"Data unit usaha berhasil diperbarui.":"Unit usaha berhasil ditambahkan.");
      setBusinessFormOpen(false); setEditingBusiness(null); setBusinessForm(emptyBusiness);
    } catch(error) { setBusinessMessage(error instanceof Error?error.message:"Data unit usaha gagal disimpan."); }
  }
  function editBusiness(item:BusinessUnitRecord) {
    setBusinessForm({business_name:item.business_name,business_type:item.business_type,address:item.address,person_in_charge:item.person_in_charge,phone:item.phone,start_date:item.start_date,status:item.status,description:item.description});
    setEditingBusiness(item.id); setBusinessFormOpen(true); setBusinessMessage("");
  }
  async function removeBusiness(id:number) {
    if(!window.confirm("Hapus data unit usaha ini?")) return;
    try { await window.koprima.deleteBusinessUnit(id); setBusinessUnits(await window.koprima.listBusinessUnits()); setBusinessMessage("Unit usaha berhasil dihapus."); }
    catch(error) { setBusinessMessage(error instanceof Error?error.message:"Unit usaha gagal dihapus."); }
  }
  async function saveInventory(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await window.koprima.saveInventory({...inventoryForm,...(editingInventory?{id:editingInventory}:{})});
      setInventory(await window.koprima.listInventory());
      setInventoryMessage(editingInventory?"Data barang berhasil diperbarui.":"Barang berhasil ditambahkan.");
      setInventoryFormOpen(false); setEditingInventory(null); setInventoryForm(emptyInventory);
    } catch(error) { setInventoryMessage(error instanceof Error?error.message:"Data persediaan gagal disimpan."); }
  }
  function editInventory(item:InventoryItem) {
    setInventoryForm({item_name:item.item_name,item_code:item.item_code,category:item.category,unit:item.unit,stock:item.stock,minimum_stock:item.minimum_stock,purchase_price:item.purchase_price,selling_price:item.selling_price,supplier:item.supplier,notes:item.notes});
    setEditingInventory(item.id); setInventoryFormOpen(true); setInventoryMessage("");
  }
  async function removeInventory(id:number) {
    if(!window.confirm("Hapus barang ini dari persediaan?")) return;
    try { await window.koprima.deleteInventory(id); setInventory(await window.koprima.listInventory()); setInventoryMessage("Barang berhasil dihapus."); }
    catch(error) { setInventoryMessage(error instanceof Error?error.message:"Barang gagal dihapus."); }
  }
  async function saveSale(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await window.koprima.saveSale({...saleForm,items:saleItems,...(editingSale?{id:editingSale}:{})});
      setInventory(await window.koprima.listInventory());
      setSales(await window.koprima.listSales());
      setSaleMessage(editingSale?"Transaksi berhasil diperbarui.":"Penjualan berhasil dicatat.");
      setSaleFormOpen(false); setEditingSale(null); setSaleForm(emptySale); setSaleItems([{item_name:"",quantity:1,unit:"pcs",purchase_price:0,unit_price:0}]);
    } catch(error) { setSaleMessage(error instanceof Error?error.message:"Transaksi gagal disimpan."); }
  }
  function editSale(sale:SaleRecord) {
    setSaleForm({sale_date:sale.sale_date,customer:sale.customer,payment_method:sale.payment_method,notes:sale.notes});
    setSaleItems(sale.items.length?sale.items:[{item_name:"",quantity:1,unit:"pcs",purchase_price:0,unit_price:0}]);
    setEditingSale(sale.id); setSaleFormOpen(true); setSaleMessage("");
  }
  async function removeSale(id:number) {
    if(!window.confirm("Hapus transaksi penjualan ini?")) return;
    try { await window.koprima.deleteSale(id); setSales(await window.koprima.listSales()); setInventory(await window.koprima.listInventory()); setSaleMessage("Transaksi berhasil dihapus."); }
    catch(error) { setSaleMessage(error instanceof Error?error.message:"Transaksi gagal dihapus."); }
  }
  const managementSales = sales.filter(s=>s.sale_date>=reportStart && s.sale_date<=reportEnd);
  const managementRevenue = managementSales.reduce((sum,s)=>sum+s.items.reduce((v,i)=>v+(Number(i.quantity)||0)*(Number(i.unit_price)||0),0),0);
  const managementCost = managementSales.reduce((sum,s)=>sum+s.items.reduce((v,i)=>v+(Number(i.purchase_price)||0)*(Number(i.quantity)||0),0),0);
  const managementStockValue = inventory.reduce((sum,i)=>sum+(Number(i.stock)||0)*(Number(i.purchase_price)||0),0);
  const managementLowStock = inventory.filter(i=>Number(i.stock)<=Number(i.minimum_stock));
  function downloadManagementReport() {
    if(!reportStart||!reportEnd||reportStart>reportEnd){setManagementReportMessage("Periode laporan tidak valid. Periksa tanggal mulai dan akhir.");return;}
    const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
    const date=(v:string)=>new Intl.DateTimeFormat("id-ID",{day:"2-digit",month:"long",year:"numeric"}).format(new Date(v+"T00:00:00"));
    const inventoryRows=inventory.length?inventory.map(i=>`<tr><td>${esc(i.item_code)}</td><td>${esc(i.item_name)}</td><td>${esc(i.stock)} ${esc(i.unit)}</td><td class="n">${(Number(i.purchase_price)||0).toLocaleString("id-ID")}</td><td class="n">${((Number(i.stock)||0)*(Number(i.purchase_price)||0)).toLocaleString("id-ID")}</td><td>${Number(i.stock)<=Number(i.minimum_stock)?"Stok menipis":"Aman"}</td></tr>`).join(""):'<tr><td colspan="6">Belum ada data persediaan.</td></tr>';
    const businessRows=businessUnits.length?businessUnits.map(b=>`<tr><td>${esc(b.business_name)}</td><td>${esc(b.business_type)}</td><td>${esc(b.person_in_charge||"—")}</td><td>${esc(b.status)}</td></tr>`).join(""):'<tr><td colspan="4">Belum ada unit usaha.</td></tr>';
    const html=`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan Manajemen KOPRIMA</title><style>@page{size:215mm 330mm portrait;margin:12mm}body{margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}table{break-inside:auto}tr{break-inside:avoid;break-after:auto}thead{display:table-header-group}tfoot{display:table-footer-group}h3{break-after:avoid}*{box-sizing:border-box}body{font:10px Arial,sans-serif;color:#222}header{display:flex;align-items:center;gap:14px;border-bottom:3px double #222;padding-bottom:10px}.logo{width:64px;height:64px;object-fit:contain}.kop h1{font-size:17px;margin:0 0 5px}.kop p{margin:2px 0;font-size:9px}.heading{text-align:center;margin:20px 0 12px}.heading h2{font-size:15px;margin:0 0 5px}.muted{color:#555}.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}.card{border:1px solid #888;padding:9px}.card b{display:block;font-size:9px;margin-bottom:6px}.card strong{font-size:15px}h3{font-size:12px;margin:17px 0 7px}table{width:100%;border-collapse:collapse;margin-bottom:12px}th,td{border:1px solid #777;padding:5px;text-align:left}th{background:#eee}.n{text-align:right}.sign{text-align:right;margin:30px 20px 0}.sign strong{display:inline-block;margin-top:38px;text-decoration:underline}@media print{.print{display:none}}.print{padding:8px 13px;background:#245b3a;color:white;border:0;border-radius:4px;margin-bottom:10px;cursor:pointer}</style></head><body><button class="print" onclick="window.print()">Cetak / Simpan PDF</button><header>${letterSettings.logo_data_url?`<img class="logo" src="${letterSettings.logo_data_url}">`:""}<div class="kop"><h1>${esc(letterSettings.organization_name)}</h1><p>${esc(letterSettings.address)}</p><p>${esc([letterSettings.village_line,letterSettings.phone,letterSettings.email].filter(Boolean).join(" · "))}</p></div></header><div class="heading"><h2>LAPORAN MANAJEMEN KOPERASI</h2><div>Periode ${date(reportStart)} s.d. ${date(reportEnd)}</div></div><div class="cards"><div class="card"><b>OMZET PENJUALAN</b><strong>Rp ${managementRevenue.toLocaleString("id-ID")}</strong></div><div class="card"><b>ESTIMASI LABA KOTOR</b><strong>Rp ${(managementRevenue-managementCost).toLocaleString("id-ID")}</strong></div><div class="card"><b>NILAI PERSEDIAAN</b><strong>Rp ${managementStockValue.toLocaleString("id-ID")}</strong></div><div class="card"><b>ANGGOTA AKTIF</b><strong>${members.filter(m=>m.status==="Aktif").length}</strong></div><div class="card"><b>UNIT USAHA AKTIF</b><strong>${businessUnits.filter(b=>b.status==="Aktif").length}</strong></div><div class="card"><b>TRANSAKSI PENJUALAN</b><strong>${managementSales.length}</strong></div></div><h3>A. Ringkasan Penjualan</h3><table><tr><th>Jumlah transaksi</th><th>Omzet</th><th>Modal barang terjual</th><th>Estimasi laba kotor</th></tr><tr><td>${managementSales.length}</td><td class="n">Rp ${managementRevenue.toLocaleString("id-ID")}</td><td class="n">Rp ${managementCost.toLocaleString("id-ID")}</td><td class="n">Rp ${(managementRevenue-managementCost).toLocaleString("id-ID")}</td></tr></table><h3>B. Kondisi Persediaan</h3><p>Total jenis barang: ${inventory.length}. Barang dengan stok mencapai/bawah batas minimum: ${managementLowStock.length}.</p><table><thead><tr><th>Kode</th><th>Nama Barang</th><th>Stok</th><th>Harga Beli</th><th>Nilai Stok</th><th>Keterangan</th></tr></thead><tbody>${inventoryRows}</tbody></table><h3>C. Unit Usaha</h3><table><thead><tr><th>Nama Unit</th><th>Jenis</th><th>Penanggung Jawab</th><th>Status</th></tr></thead><tbody>${businessRows}</tbody></table><h3>D. Keanggotaan</h3><p>Total anggota terdaftar: <b>${members.length}</b> orang; anggota aktif: <b>${members.filter(m=>m.status==="Aktif").length}</b> orang; nonaktif: <b>${members.filter(m=>m.status!=="Aktif").length}</b> orang.</p><div class="sign">Tukum, ${date(reportEnd)}<br>Pengurus Koperasi<br><strong>${esc(letterSettings.signatory||"........................................")}</strong></div></body></html>`;
    const win=window.open("","_blank","width=1100,height=850");
    if(!win){setManagementReportMessage("Jendela laporan diblokir browser. Izinkan pop-up untuk situs ini.");return;}
    win.document.write(html);win.document.close();setManagementReportMessage("Laporan siap dicetak atau disimpan sebagai PDF.");
  }
  const rupiah=(value:number)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(value||0);
  const saleTotal=saleItems.reduce((sum,item)=>sum+(Number(item.quantity)||0)*(Number(item.unit_price)||0),0);
  const reportSales = sales.filter(s=>s.sale_date>=reportStart && s.sale_date<=reportEnd);
  const reportRevenue = reportSales.reduce((sum,s)=>sum+s.items.reduce((v,i)=>v+(Number(i.quantity)||0)*(Number(i.unit_price)||0),0),0);
  const reportCost = reportSales.reduce((sum,s)=>sum+s.items.reduce((v,i)=>v+(Number(i.quantity)||0)*(Number(i.purchase_price)||0),0),0);
  const reportProfit = reportRevenue-reportCost;
  function downloadSalesReport() {
    if (!reportStart || !reportEnd || reportStart>reportEnd) { setSaleMessage("Periode laporan tidak valid. Periksa tanggal mulai dan akhir."); return; }
    const safe=(value:unknown)=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]||ch));
    const dateText=(value:string)=>new Intl.DateTimeFormat("id-ID",{day:"2-digit",month:"long",year:"numeric"}).format(new Date(value+"T00:00:00"));
    const rows=reportSales.flatMap(s=>s.items.map((item,index)=>({invoice:s.invoice_number,date:s.sale_date,customer:s.customer||"Umum",item:item.item_name,quantity:item.quantity,unit:item.unit,purchase:Number(item.purchase_price)||0,price:Number(item.unit_price)||0,subtotal:(Number(item.quantity)||0)*(Number(item.unit_price)||0),cost:(Number(item.quantity)||0)*(Number(item.purchase_price)||0),index})));
    const body=rows.length?rows.map(r=>`<tr><td>${safe(r.invoice)}</td><td>${safe(dateText(r.date))}</td><td>${safe(r.customer)}</td><td>${safe(r.item)}</td><td class="num">${safe(r.quantity)} ${safe(r.unit)}</td><td class="num">${safe(r.purchase.toLocaleString("id-ID"))}</td><td class="num">${safe(r.price.toLocaleString("id-ID"))}</td><td class="num">${safe(r.subtotal.toLocaleString("id-ID"))}</td><td class="num">${safe(r.cost.toLocaleString("id-ID"))}</td><td class="num">${safe((r.subtotal-r.cost).toLocaleString("id-ID"))}</td></tr>`).join(""):`<tr><td colspan="10" class="empty">Tidak ada transaksi pada periode ini.</td></tr>`;
    const logo=letterSettings.logo_data_url?`<img class="logo" src="${letterSettings.logo_data_url}" alt="Logo koperasi">`:"";
    const win=window.open("","_blank","width=1100,height=800");
    if(!win){setSaleMessage("Jendela laporan diblokir browser. Izinkan pop-up untuk mengunduh laporan.");return;}
    win.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan Penjualan KOPRIMA</title><style>
      @page{size:330mm 215mm landscape;margin:10mm}*{box-sizing:border-box}html,body{margin:0;padding:0;width:100%;font:9px Arial,sans-serif;color:#171717;-webkit-print-color-adjust:exact;print-color-adjust:exact}table{table-layout:fixed;break-inside:auto}thead{display:table-header-group}tr{break-inside:avoid;break-after:auto}th,td{overflow-wrap:anywhere;padding:4px 3px;font-size:7.2px}.kop{display:flex;align-items:center;gap:16px;border-bottom:4px double #222;padding:0 0 12px;margin-bottom:18px}.logo{width:78px;height:78px;object-fit:contain}.koptext{flex:1;text-align:center}.koptext h1{font-size:16px;margin:0 0 5px}.koptext p{font-size:10px;margin:3px 0}.report-title{text-align:center;margin:18px 0}.report-title h2{font-size:15px;margin:0 0 5px;text-decoration:underline}.report-title p{margin:4px 0}.summary{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:15px 0}.summary div{border:1px solid #777;padding:9px}.summary b{display:block;font-size:9px;margin-bottom:5px}.summary strong{font-size:12px}table{width:100%;border-collapse:collapse;font-size:8px}th,td{border:1px solid #555;padding:5px 4px;vertical-align:top}th{background:#eee;text-align:center}.num{text-align:right;white-space:nowrap}.empty{text-align:center;padding:20px}.foot{margin-top:12px;font-size:8px;text-align:right;color:#555}.sign{text-align:right;margin:30px 20px 0 0}.sign p{margin:3px}.sign strong{display:inline-block;margin-top:45px;text-decoration:underline}@media screen{body{padding:18px}.print{margin-bottom:12px;background:#1d5737;color:white;border:0;padding:9px 14px;border-radius:5px;cursor:pointer}}@media print{.print{display:none}}
    </style></head><body><button class="print" onclick="window.print()">Cetak / Simpan sebagai PDF</button><header class="kop">${logo}<div class="koptext"><h1>${safe(letterSettings.organization_name)}</h1><p>${safe(letterSettings.address)}</p>${letterSettings.village_line?`<p>${safe(letterSettings.village_line)}</p>`:""}<p>${safe([letterSettings.phone,letterSettings.email].filter(Boolean).join(" · "))}</p></div></header><div class="report-title"><h2>LAPORAN PENJUALAN</h2><p>Periode: ${safe(dateText(reportStart))} s.d. ${safe(dateText(reportEnd))}</p></div><section class="summary"><div><b>OMZET / PENJUALAN</b><strong>Rp ${reportRevenue.toLocaleString("id-ID")}</strong></div><div><b>MODAL BARANG TERJUAL</b><strong>Rp ${reportCost.toLocaleString("id-ID")}</strong></div><div><b>KEUNTUNGAN KOTOR</b><strong>Rp ${reportProfit.toLocaleString("id-ID")}</strong></div></section><table><thead><tr><th>No. Transaksi</th><th>Tanggal</th><th>Pelanggan</th><th>Nama Barang</th><th>Jumlah</th><th>Harga Beli (Rp)</th><th>Harga Jual (Rp)</th><th>Omzet (Rp)</th><th>Modal (Rp)</th><th>Laba Kotor (Rp)</th></tr></thead><tbody>${body}</tbody></table><p class="foot">Jumlah transaksi: ${reportSales.length} · Jumlah rincian barang: ${rows.length}</p><div class="sign"><p>Tukum, ${safe(dateText(new Date().toISOString().slice(0,10)))}</p><p>Pengurus Koperasi</p><strong>(........................................)</strong></div></body></html>`);
    win.document.close();
    win.focus();
    setSaleMessage("Laporan siap dicetak atau disimpan sebagai PDF melalui pilihan printer browser.");
  }

  async function downloadMemberCard(member:MemberRecord) {
    const canvas = document.createElement("canvas");
    canvas.width = 1011;
    canvas.height = 638;
    const ctx = canvas.getContext("2d");
    if (!ctx) { setMemberMessage("Kartu PDF tidak dapat dibuat di browser ini."); return; }

    const roundedRect = (x:number,y:number,w:number,h:number,r:number) => {
      ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill();
    };
    ctx.fillStyle = "#ffffff"; roundedRect(0,0,1011,638,34);
    ctx.save(); ctx.beginPath(); ctx.roundRect(0,0,1011,638,34); ctx.clip();
    const header = ctx.createLinearGradient(0,0,1011,190);
    header.addColorStop(0,"#a71930"); header.addColorStop(1,"#d52b42");
    ctx.fillStyle = header; ctx.fillRect(0,0,1011,194);
    ctx.fillStyle = "#d7ad55"; ctx.fillRect(0,188,1011,7);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 35px Arial"; ctx.fillText("KARTU TANDA ANGGOTA",55,85,720);
    ctx.font = "bold 22px Arial"; ctx.fillText("KOPERASI DESA MERAH PUTIH TUKUM",55,126,720);
    ctx.font = "17px Arial"; ctx.fillStyle = "#fff0f1";
    const address = letterSettings.address?.trim() || "Alamat koperasi belum diatur";
    ctx.fillText("Alamat : " + address,55,160,735);
    ctx.restore();

    if (letterSettings.logo_data_url) {
      try {
        const logo = new Image();
        await new Promise<void>((resolve,reject)=>{logo.onload=()=>resolve();logo.onerror=()=>reject(new Error("Logo tidak dapat dibaca"));logo.src=letterSettings.logo_data_url;});
        ctx.fillStyle="#ffffff"; roundedRect(824,35,145,145,22);
        const ratio=Math.min(116/logo.width,116/logo.height);
        const w=logo.width*ratio,h=logo.height*ratio;
        ctx.drawImage(logo,838+(116-w)/2,49+(116-h)/2,w,h);
      } catch { setMemberMessage("Logo tidak dapat dimuat ke kartu. Periksa kembali logo pada Pengaturan Kop Surat."); return; }
    }

    ctx.fillStyle="#fff8f0"; roundedRect(36,220,939,300,22);
    ctx.fillStyle="#a71930"; ctx.font="bold 17px Arial"; ctx.fillText("NOMOR ANGGOTA",65,267);
    ctx.fillStyle="#242424"; ctx.font="bold 31px Arial"; ctx.fillText(member.member_number,65,307,850);
    ctx.fillStyle="#a71930"; ctx.font="bold 17px Arial"; ctx.fillText("NAMA LENGKAP",65,365);
    ctx.fillStyle="#202020"; ctx.font="bold 27px Arial"; ctx.fillText(member.full_name,65,405,850);
    ctx.fillStyle="#a71930"; ctx.font="bold 16px Arial"; ctx.fillText("NIK",65,458);
    ctx.fillStyle="#252525"; ctx.font="21px Arial"; ctx.fillText(member.national_id||"-",65,490,390);
    ctx.fillStyle="#a71930"; ctx.font="bold 16px Arial"; ctx.fillText("TANGGAL BERGABUNG",530,458);
    ctx.fillStyle="#252525"; ctx.font="21px Arial"; ctx.fillText(member.join_date||"-",530,490,390);
    ctx.fillStyle="#a71930"; ctx.fillRect(0,550,1011,88);
    ctx.fillStyle="#ffffff"; ctx.font="bold 20px Arial"; ctx.fillText("STATUS KEANGGOTAAN: "+member.status.toUpperCase(),55,603,900);
    ctx.fillStyle="#d7ad55"; ctx.fillRect(0,546,1011,5);

    const jpegData=canvas.toDataURL("image/jpeg",0.94).split(",")[1];
    const binary=atob(jpegData);
    const imageBytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++) imageBytes[i]=binary.charCodeAt(i);
    const encoder=new TextEncoder();
    const chunks:Uint8Array[]=[];
    const offsets:number[]=[0];
    let length=0;
    const push=(part:Uint8Array)=>{chunks.push(part);length+=part.length;};
    const ascii=(s:string)=>encoder.encode(s);
    const object=(id:number,parts:Uint8Array[])=>{
      offsets[id]=length; push(ascii(id+" 0 obj\n"));
      for(const part of parts) push(part);
      push(ascii("\nendobj\n"));
    };
    push(ascii("%PDF-1.4\n%KOPRIMA\n"));
    object(1,[ascii("<< /Type /Catalog /Pages 2 0 R >>")]);
    object(2,[ascii("<< /Type /Pages /Kids [3 0 R] /Count 1 >>")]);
    object(3,[ascii("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 242.65 153.02] /Resources << /XObject << /Card 4 0 R >> >> /Contents 5 0 R >>")]);
    object(4,[ascii("<< /Type /XObject /Subtype /Image /Width 1011 /Height 638 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+imageBytes.length+" >>\nstream\n"),imageBytes,ascii("\nendstream")]);
    const content=ascii("q\n242.65 0 0 153.02 0 0 cm\n/Card Do\nQ");
    object(5,[ascii("<< /Length "+content.length+" >>\nstream\n"),content,ascii("\nendstream")]);
    const xref=length;
    push(ascii("xref\n0 6\n0000000000 65535 f \n"));
    for(let i=1;i<=5;i++) push(ascii(String(offsets[i]).padStart(10,"0")+" 00000 n \n"));
    push(ascii("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF"));
    const pdfBytes=new Uint8Array(length);
    let cursor=0;
    for(const chunk of chunks){pdfBytes.set(chunk,cursor);cursor+=chunk.length;}
    const pdf=new Blob([pdfBytes.buffer as ArrayBuffer],{type:"application/pdf"});
    const url=URL.createObjectURL(pdf);
    const link=document.createElement("a"); link.href=url; link.download="Kartu-Anggota-"+member.member_number+".pdf";
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  async function saveLetter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const eventDay = letterForm.event_date ? new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(new Date(letterForm.event_date + "T00:00:00")) : "";
      const saved = await window.koprima.saveLetter({ ...letterForm, event_day:eventDay, signatory:JSON.stringify({ signers, closing:letterForm.closing }), ...(editingLetter ? { id: editingLetter } : {}) });
      setLetters(await window.koprima.listLetters());
      setGeneratedNumber(saved.letter_number);
      setEditingLetter(saved.id);
      setLetterMessage(`Surat ${saved.letter_number} berhasil disimpan. Pratinjau siap dicetak atau disimpan sebagai PDF.`);
    } catch (error) {
      setLetterMessage(error instanceof Error ? error.message : "Surat gagal disimpan.");
    }
  }

  function editLetter(letter: LetterRecord) {
    setLetterForm({ letter_type:letter.letter_type, subject:letter.subject, nature:letter.nature, attachment:letter.attachment, recipient:letter.recipient, event_day:letter.event_day, event_date:letter.event_date, event_time:letter.event_time, event_place:letter.event_place, body:letter.body, closing:"Demikian surat ini kami sampaikan, atas perhatiannya kami sampaikan terima kasih.", signatory:letter.signatory, status:letter.status });
    try { const parsed = JSON.parse(letter.signatory); if (Array.isArray(parsed)) setSigners(parsed); else if (parsed && Array.isArray(parsed.signers)) { setSigners(parsed.signers); setLetterForm(current=>({...current,closing:typeof parsed.closing === "string" ? parsed.closing : current.closing})); } else setSigners([{name:letter.signatory || "",title:letterSettings.signatory || "Ketua",knowing:false}]); } catch { setSigners([{name:letter.signatory || "",title:letterSettings.signatory || "Ketua",knowing:false}]); }
    setEditingLetter(letter.id);
    setLetterFormOpen(true);
    setGeneratedNumber(letter.letter_number);
    setLetterMessage("");
  }

  async function removeLetter(id: number) {
    if (!window.confirm("Hapus surat ini dari arsip KOPRIMA?")) return;
    await window.koprima.deleteLetter(id);
    setLetters(await window.koprima.listLetters());
    setLetterMessage("Surat berhasil dihapus.");
  }

  async function exportBackup() {
    const result = await window.koprima.exportBackup();
    setBackupMessage(result.canceled ? "Ekspor dibatalkan." : "Backup database berhasil disimpan.");
  }

  async function importBackup() {
    const result = await window.koprima.importBackup();
    setBackupMessage(result.canceled ? "Impor dibatalkan." : "Database berhasil dipulihkan. Silakan mulai ulang aplikasi.");
  }

  const hasEventDetails = Boolean(letterForm.event_date || letterForm.event_time || letterForm.event_place);

  const sections = [...new Set(navigation.map((item) => item.section))];

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    try {
      if (!authConfigured) {
        if (password !== confirmPassword) throw new Error("Konfirmasi password tidak sama.");
        await window.koprima.setupAdmin(username, password);
        setAuthConfigured(true);
        setAuthenticated(true);
        await window.koprima.logActivity("ADMIN_SETUP", "Admin utama dikonfigurasi.");
      } else {
        const result = await window.koprima.login(username, password);
        if (!result.success) throw new Error("Username atau password tidak sesuai.");
        setAuthenticated(true);
      }
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Terjadi kesalahan autentikasi.");
    } finally {
      setAuthBusy(false);
    }
  }

  if (authConfigured === null) {
    return <div className="auth-screen"><div className="auth-card"><div className="brand-mark auth-mark">K</div><h1>KOPRIMA</h1><p>{initializationError ? "Layanan online belum siap." : "Menghubungkan ke layanan KOPRIMA..."}</p>{initializationError && <div className="auth-error">{initializationError}</div>}</div></div>;
  }

  if (!authenticated) {
    return <div className="auth-screen">
      <form className="auth-card" onSubmit={submitAuth}>
        <div className="brand-mark auth-mark">K</div>
        <div className="auth-eyebrow">KDMP TUKUM · SISTEM MANAJEMEN ONLINE</div>
        <h1>{authConfigured ? "Selamat Datang" : "Buat Akun Admin"}</h1>
        <p>{authConfigured ? "Masuk untuk mengelola administrasi koperasi." : "Buat satu akun Admin utama untuk mengamankan KOPRIMA."}</p>
        <label>Username</label>
        <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required minLength={4} maxLength={32} />
        <label>Password</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={authConfigured ? "current-password" : "new-password"} required minLength={10} />
        {!authConfigured && <><label>Konfirmasi Password</label><input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" required minLength={10} /><small>Password minimal 10 karakter.</small></>}
        {authError && <div className="auth-error">{authError}</div>}
        <button className="auth-submit" type="submit" disabled={authBusy}>{authBusy ? "Memproses..." : authConfigured ? "Masuk ke KOPRIMA" : "Buat Admin dan Masuk"}</button>
        <div className="auth-local"><LockKeyhole size={14} /> Akses khusus Admin · Database online</div>
      </form>
    </div>;
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="mobile-scrim" onClick={() => setSidebarOpen(false)} aria-label="Tutup menu" />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">{letterSettings.logo_data_url ? <img src={letterSettings.logo_data_url} alt="Logo koperasi"/> : "K"}</div>
          <div><strong>KOPRIMA</strong><span>KDMP TUKUM</span></div>
          <button className="icon-button mobile-close" onClick={() => setSidebarOpen(false)} aria-label="Tutup"><X size={18} /></button>
        </div>
        <div className="sidebar-caption">WORKSPACE KOPERASI</div>
        <nav>
          {sections.map((section) => (
            <div className="nav-section" key={section}>
              <div className="nav-heading">{section}</div>
              {navigation.filter((item) => item.section === section).map((item) => {
                const Icon = item.icon;
                return <button key={item.label} className={`nav-item ${active === item.label ? "active" : ""}`} onClick={() => { setActive(item.label); setSidebarOpen(false); }}>
                  <Icon size={18} strokeWidth={1.8} /><span>{item.label}</span>
                </button>;
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer"><ShieldCheck size={16} /><span>KOPRIMA · Akses Admin</span></div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button menu-toggle" onClick={() => setSidebarOpen(true)} aria-label="Buka menu"><Menu size={20} /></button>
            <div className="breadcrumb">KOPRIMA <span>/</span> {active}</div>
          </div>
          <div className="topbar-actions">
            <div className="local-status"><span /> Online</div>
            <button className="icon-button" aria-label="Notifikasi"><Bell size={18} /></button>
            <div className="admin-chip"><div className="admin-avatar">A</div><div><strong>Administrator</strong><span>Admin Sistem</span></div><ChevronDown size={15} /></div>
          </div>
        </header>

        <div className="page-content">
          <div className="welcome-row">
            <div><div className="eyebrow">SISTEM MANAJEMEN KOPERASI</div><h1>{active}</h1><p>Kelola administrasi dan operasional Koperasi Desa Merah Putih Tukum.</p></div>
            <div className="date-pill"><CalendarDays size={16} /> {new Intl.DateTimeFormat("id-ID", { dateStyle: "full" }).format(new Date())}</div>
          </div>

          {active === "Dashboard" ? (
            <>
              <div className="stats-grid">
                {[
                  { label: "Total Anggota", value: "—", note: "Data anggota koperasi", icon: Users },
                  { label: "Surat Tersimpan", value: "—", note: "Arsip persuratan", icon: FileText },
                  { label: "Penjualan Bulan Ini", value: "—", note: "Catatan penjualan", icon: ChartNoAxesCombined },
                  { label: "Item Persediaan", value: "—", note: "Master barang", icon: Package }
                ].map((stat) => { const Icon = stat.icon; return <div className="stat-card" key={stat.label}><div className="stat-icon"><Icon size={19} /></div><div className="stat-label">{stat.label}</div><div className="stat-value">{stat.value}</div><div className="stat-note">{stat.note}</div></div>; })}
              </div>
              <div className="dashboard-grid">
                <section className="panel"><div className="panel-heading"><div><h2>Aktivitas Terbaru</h2><p>Riwayat aktivitas administrasi koperasi</p></div><Activity size={19} /></div><div className="empty-state"><div className="empty-icon"><Activity size={23} /></div><strong>Belum ada aktivitas</strong><span>Aktivitas sistem akan muncul di sini.</span></div></section>
                <section className="panel"><div className="panel-heading"><div><h2>Akses Cepat</h2><p>Fitur utama KOPRIMA</p></div><FolderOpen size={19} /></div><div className="quick-actions">
                  <button onClick={() => setActive("Persuratan")}><FileText size={18} /><span>Buat Surat</span></button>
                  <button onClick={() => setActive("Keanggotaan")}><Users size={18} /><span>Data Anggota</span></button>
                  <button onClick={() => setActive("Pencatatan Penjualan")}><ChartNoAxesCombined size={18} /><span>Catat Penjualan</span></button>
                  <button onClick={() => setActive("Laporan Manajemen")}><BookOpen size={18} /><span>Laporan</span></button>
                </div></section>
              </div>
              <section className="panel system-panel"><div className="panel-heading"><div><h2>Status Sistem</h2><p>Informasi lingkungan aplikasi</p></div><ShieldCheck size={19} /></div><div className="system-details"><div><span>Status database</span><strong><i className="status-dot" /> Cloudflare D1</strong></div><div><span>Koneksi internet</span><strong>Terhubung melalui internet</strong></div><div><span>Versi aplikasi</span><strong>{info?.version ?? "0.1.0"}</strong></div><div><span>Platform</span><strong>{info?.platform ?? "Windows"}</strong></div></div></section>
            </>
          ) : active === "Persuratan" ? (
            <div className="letters-module">
              <section className="panel">
                <div className="panel-heading">
                  <div><h2>Administrasi Persuratan</h2><p>Kelola surat masuk, surat keluar, dan arsip surat KDMP Tukum.</p></div>
                  <button className="primary-button" onClick={() => { setLetterForm(emptyLetter); setSigners([{name:"",title:"Ketua",knowing:false}]); setEditingLetter(null); setGeneratedNumber(""); setLetterFormOpen(true); setLetterMessage(""); }}><Plus size={16}/> Buat Surat</button>
                </div>
                {letterMessage && <div className="inline-message">{letterMessage}</div>}
                {letterFormOpen ? (
                  <form className="letter-form" onSubmit={saveLetter}>
                    <div className="letter-form-heading"><div><h2>{editingLetter ? "Ubah Surat" : "Buat Surat Baru"}</h2><p>Lengkapi data, simpan surat, lalu cetak hasil surat resmi dari pratinjau.</p></div><button type="button" className="secondary-button" onClick={() => setLetterFormOpen(false)}><ArrowLeft size={15}/> Kembali ke arsip</button></div>
                    <div className="letter-fields">
                      <label>Ukuran Kertas<select value={paperSize} onChange={e=>setPaperSize(e.target.value as "A4" | "F4")}><option value="A4">A4 (21 × 29,7 cm)</option><option value="F4">F4 / Folio (21,5 × 33 cm)</option></select></label>
                      <label>Jenis Surat<select value={letterForm.letter_type} onChange={e=>setLetterForm({...letterForm,letter_type:e.target.value})}><option>Keluar</option><option>Masuk</option></select></label>
                      <label>Sifat Surat<select value={letterForm.nature} onChange={e=>setLetterForm({...letterForm,nature:e.target.value})}><option>Biasa</option><option>Penting</option><option>Segera</option><option>Rahasia</option></select></label>
                      <label className="field-wide">Perihal Surat<input required value={letterForm.subject} onChange={e=>setLetterForm({...letterForm,subject:e.target.value})} placeholder="Masukkan perihal surat"/></label>
                      <label>Nomor Lampiran<input value={letterForm.attachment} onChange={e=>setLetterForm({...letterForm,attachment:e.target.value})} placeholder="Contoh: 1 berkas"/></label>
                      <label>Tujuan / Pengirim<input value={letterForm.recipient} onChange={e=>setLetterForm({...letterForm,recipient:e.target.value})} placeholder="Nama instansi atau pihak terkait"/></label>
                      <label>Hari, Tanggal<input type="date" value={letterForm.event_date} onChange={e=>setLetterForm({...letterForm,event_date:e.target.value})}/>{letterForm.event_date && <small>{new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date(letterForm.event_date+"T00:00:00"))}</small>}</label>
                      <label>Waktu<input value={letterForm.event_time} onChange={e=>setLetterForm({...letterForm,event_time:e.target.value})} placeholder="08.00 WIB"/></label>
                      <label>Tempat<input value={letterForm.event_place} onChange={e=>setLetterForm({...letterForm,event_place:e.target.value})} placeholder="Lokasi kegiatan"/></label>
                      <label className="field-wide">Isi / Uraian Surat<textarea rows={8} value={letterForm.body} onChange={e=>setLetterForm({...letterForm,body:e.target.value})} placeholder="Tuliskan maksud dan tujuan surat. Hari, tanggal, waktu, dan tempat dapat diisi pada kolom di atas."/></label>
                      <label className="field-wide">Penutup Surat<textarea rows={3} value={letterForm.closing} onChange={e=>setLetterForm({...letterForm,closing:e.target.value})} placeholder="Masukkan kalimat penutup surat"/></label>
                      <div className="field-wide signer-editor">
                        <div className="signer-editor-heading"><strong>Penandatangan dan Jabatan</strong><button type="button" className="secondary-button" onClick={()=>setSigners([...signers,{name:"",title:"",knowing:signers.length===2}])}><Plus size={15}/> Tambah Penandatangan</button></div>
                        {signers.map((signer,index)=><div className="signer-row" key={index}>
                          <label>Nama<input value={signer.name} onChange={e=>setSigners(signers.map((x,i)=>i===index?{...x,name:e.target.value}:x))} placeholder="Nama lengkap"/></label>
                          <label>Jabatan<input value={signer.title} onChange={e=>setSigners(signers.map((x,i)=>i===index?{...x,title:e.target.value}:x))} placeholder="Contoh: Ketua"/></label>
                          <label className="knowing-check"><input type="checkbox" checked={signer.knowing} onChange={e=>setSigners(signers.map((x,i)=>({...x,knowing:i===index?e.target.checked:false} )))}/> Mengetahui</label>
                          {signers.length>1 && <button type="button" className="table-icon-button" title="Hapus penandatangan" onClick={()=>setSigners(signers.filter((_,i)=>i!==index))}><Trash2 size={16}/></button>}
                        </div>)}
                        <small>Jika ada dua penandatangan, centang orang yang bertugas mengetahui. Jika ada tiga, penandatangan ketiga otomatis ditandai Mengetahui.</small>
                      </div>
                      <label>Status<select value={letterForm.status} onChange={e=>setLetterForm({...letterForm,status:e.target.value})}><option>Draft</option><option>Final</option><option>Terkirim</option></select></label>
                    </div>
                    <div className="form-actions"><button type="submit" className="primary-button"><Save size={16}/> Simpan Surat</button><button type="button" className="secondary-button" onClick={()=>{const article=document.querySelector(".print-document");if(!article)return;const printFrame=document.createElement("iframe");printFrame.style.position="fixed";printFrame.style.right="0";printFrame.style.bottom="0";printFrame.style.width="0";printFrame.style.height="0";printFrame.style.border="0";document.body.appendChild(printFrame);const printWindow=printFrame.contentWindow;if(!printWindow){printFrame.remove();return;}printWindow.document.open();printWindow.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Cetak Surat KOPRIMA</title><style>@page{size:${paperSize==="F4"?"215mm 330mm":"210mm 297mm"} portrait;margin:20mm}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#e5e7eb;color:#111;font:10pt/1.35 Arial,sans-serif}.print-document{display:block;width:215mm!important;max-width:215mm!important;min-height:330mm!important;margin:20px auto!important;padding:10mm!important;border:0!important;border-radius:0!important;box-shadow:0 2px 8px #0003!important;background:#fff!important;font:10pt/1.35 Arial,sans-serif}@media print{html,body{margin:0!important;padding:0!important;background:#fff!important}.print-document{width:auto!important;max-width:none!important;min-height:0!important;margin:0!important;padding:0!important;box-shadow:none!important}}.preview-caption{display:none}.print-letterhead{min-height:0;text-align:center;margin:0 0 12px}.print-letterhead h1{font-size:15pt;margin:0 0 4px}.print-letterhead p{font-size:9pt;margin:0 0 3px}.print-letterhead hr{border:0;border-top:3px double #111;margin:8px 0 0}.print-logo{float:left;max-width:75px;max-height:75px;object-fit:contain;margin:0 14px 6px 0}.print-letter-meta{width:100%;margin:18px 0 24px;text-align:left}.print-letter-meta p,.print-event-details>p:not(:first-child){display:grid;grid-template-columns:86px 12px minmax(0,1fr);column-gap:0;margin:2px 0}.print-letter-meta .meta-label,.print-event-details>p:not(:first-child)>span:first-child{grid-column:1}.print-letter-meta .meta-colon,.print-event-details>p:not(:first-child)>span:nth-child(2){grid-column:2;text-align:center}.print-letter-meta .meta-value,.print-event-details>p:not(:first-child)>span:nth-child(3){grid-column:3;min-width:0}.print-document>p{margin:3px 0}.print-letter-body{white-space:pre-wrap;margin:10px 0;min-height:0;text-align:justify;text-justify:inter-word}.print-event-details{margin:12px 0 18px;line-height:1.45}.print-event-details>p:first-child{margin:0 0 5px}.print-signature{width:100%;margin:18px 0 0;text-align:right;break-inside:avoid}.print-signature .signature-date{text-align:left;width:30%;margin:0 0 8px auto}.print-signature .signature-primary{width:70%;margin-left:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}.print-signature .signature-primary.signature-single{width:30%;grid-template-columns:1fr}.print-signature .signature-primary.signature-single .signature-person,.print-signature .signature-primary.signature-single .signature-person p{text-align:left}.print-signature .signature-person{text-align:center}.print-signature .signature-knowing{width:100%;margin:24px 0 0;display:flex;flex-direction:column;align-items:center;text-align:center}.print-signature .signature-third{width:50%;max-width:320px;margin:0 auto}.print-letterhead,.print-event-details,.print-signature{break-inside:avoid}p{orphans:3;widows:3}</style></head><body>${article.outerHTML}</body></html>`);printWindow.document.close();window.setTimeout(()=>{printWindow.focus();printWindow.print();printFrame.remove();},500);}}><FileText size={16}/> Cetak / Simpan PDF</button><button type="button" className="secondary-button" onClick={()=>{setLetterForm(emptyLetter);setEditingLetter(null);setLetterFormOpen(false);}}>Batal</button></div>
                    <style>{`@page { size: ${paperSize === "F4" ? "215mm 330mm" : "A4"} portrait; margin: 15mm; }`}</style>
                    <article className="print-document letter-preview-screen" style={{width:paperSize==="F4"?"215mm":"210mm",minHeight:paperSize==="F4"?"330mm":"297mm"}}><div className="preview-caption">PRATINJAU HASIL SURAT</div>
                      <header className="print-letterhead">
                        {letterSettings.logo_data_url && <img className="print-logo" src={letterSettings.logo_data_url} alt="Logo koperasi"/>}
                        <h1>{letterSettings.organization_name}</h1><p>{letterSettings.address}</p>
                        {letterSettings.village_line && <p>{letterSettings.village_line}</p>}
                        {(letterSettings.phone || letterSettings.email) && <p>{[letterSettings.phone,letterSettings.email].filter(Boolean).join(" · ")}</p>}
                        <hr/>
                      </header>
                      <div className="print-letter-meta"><p><span className="meta-label">Nomor</span><span className="meta-colon">:</span><span className="meta-value">{generatedNumber || "Akan dibuat setelah disimpan"}</span></p><p><span className="meta-label">Lampiran</span><span className="meta-colon">:</span><span className="meta-value">{letterForm.attachment || "-"}</span></p><p><span className="meta-label">Perihal</span><span className="meta-colon">:</span><span className="meta-value">{letterForm.subject || "-"}</span></p></div>
                      <p>Kepada Yth.</p><p>{letterForm.recipient || "[Tujuan surat]"}</p><p>di Tempat</p>
                      <p>Dengan hormat,</p><div className="print-letter-body">{letterForm.body.trim() || "[Isi surat]"}</div>{hasEventDetails && <div className="print-event-details"><p>Kegiatan tersebut akan dilaksanakan pada:</p>{letterForm.event_date && <p><span>Hari/Tanggal</span><span>:</span><span>{new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date(letterForm.event_date+"T00:00:00"))}</span></p>}{letterForm.event_time && <p><span>Waktu</span><span>:</span><span>{letterForm.event_time}</span></p>}{letterForm.event_place && <p><span>Tempat</span><span>:</span><span>{letterForm.event_place}</span></p>}</div>}<div className="print-letter-body">{letterForm.closing.trim()}</div>
                      <div className={`print-signature signature-count-${signers.length}`}><p className="signature-date">Tukum, {new Intl.DateTimeFormat("id-ID",{day:"numeric",month:"long",year:"numeric"}).format(new Date())}</p>
                        <div className={`signature-primary ${signers.length===1 ? "signature-single" : "signature-multiple"}`}>
                          {signers.slice(0, signers.length > 2 ? 2 : signers.length).map((x,i)=><div className="signature-person" key={i}>{x.knowing && signers.length===2 && <p>Mengetahui,</p>}<p>{x.title || "[Jabatan]"}</p><br/><br/><p><strong>{x.name || "[Nama Penandatangan]"}</strong></p></div>)}
                        </div>
                        {signers.length>2 && <div className="signature-knowing"><p>Mengetahui,</p>{signers.slice(2).map((x,i)=><div className="signature-person signature-third" key={i}><p>{x.title || "[Jabatan]"}</p><br/><br/><p><strong>{x.name || "[Nama Penandatangan]"}</strong></p></div>)}</div>}
                      </div>
                    </article>
                  </form>
                ) : (
                  <>
                    <div className="letter-toolbar"><div className="search-box"><Search size={16}/><input value={letterSearch} onChange={e=>setLetterSearch(e.target.value)} placeholder="Cari nomor atau perihal surat..."/></div><span>{letters.length} surat tersimpan</span></div>
                    <div className="table-wrap"><table className="data-table"><thead><tr><th>Nomor Surat</th><th>Perihal</th><th>Jenis</th><th>Tujuan / Pengirim</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
                      {letters.filter(l=>`${l.letter_number} ${l.subject} ${l.recipient}`.toLowerCase().includes(letterSearch.toLowerCase())).map(letter=><tr key={letter.id}><td><strong>{letter.letter_number}</strong></td><td>{letter.subject}</td><td>{letter.letter_type}</td><td>{letter.recipient || "—"}</td><td><span className="letter-status">{letter.status}</span></td><td><div className="table-actions"><button title="Ubah" onClick={()=>editLetter(letter)}><Pencil size={15}/></button><button title="Hapus" onClick={()=>removeLetter(letter.id)}><Trash2 size={15}/></button></div></td></tr>)}
                      {letters.length===0 && <tr><td colSpan={6} className="table-empty">Belum ada surat. Klik “Buat Surat” untuk menambahkan arsip pertama.</td></tr>}
                    </tbody></table></div>
                  </>
                )}
              </section>
            </div>
          ) : active === "Laporan Manajemen" ? (
            <div className="members-module inventory-module"><section className="panel">
              <div className="panel-heading"><div><h2>Laporan Manajemen</h2><p>Ringkasan kinerja koperasi berdasarkan penjualan, persediaan, keanggotaan, dan unit usaha.</p></div><button className="primary-button" onClick={downloadManagementReport}><ArrowDownToLine size={16}/> Cetak / Unduh Laporan</button></div>
              {managementReportMessage&&<div className="inline-message">{managementReportMessage}</div>}
              <div className="letter-toolbar"><label>Mulai periode<input type="date" value={reportStart} onChange={e=>setReportStart(e.target.value)}/></label><label>Akhir periode<input type="date" value={reportEnd} onChange={e=>setReportEnd(e.target.value)}/></label></div>
              <div className="stats-grid sales-summary">
                <div className="stat-card"><div className="stat-icon"><ChartNoAxesCombined size={19}/></div><div className="stat-label">Omzet Penjualan</div><div className="stat-value">{rupiah(managementRevenue)}</div><div className="stat-note">{managementSales.length} transaksi pada periode</div></div>
                <div className="stat-card"><div className="stat-icon"><Activity size={19}/></div><div className="stat-label">Estimasi Laba Kotor</div><div className="stat-value">{rupiah(managementRevenue-managementCost)}</div><div className="stat-note">Omzet dikurangi modal barang terjual</div></div>
                <div className="stat-card"><div className="stat-icon"><Package size={19}/></div><div className="stat-label">Nilai Persediaan</div><div className="stat-value">{rupiah(managementStockValue)}</div><div className="stat-note">Berdasarkan harga beli dan stok saat ini</div></div>
                <div className="stat-card"><div className="stat-icon"><Users size={19}/></div><div className="stat-label">Anggota Aktif</div><div className="stat-value">{members.filter(m=>m.status==="Aktif").length}</div><div className="stat-note">Dari {members.length} anggota terdaftar</div></div>
                <div className="stat-card"><div className="stat-icon"><BriefcaseBusiness size={19}/></div><div className="stat-label">Unit Usaha Aktif</div><div className="stat-value">{businessUnits.filter(b=>b.status==="Aktif").length}</div><div className="stat-note">Dari {businessUnits.length} unit usaha</div></div>
                <div className="stat-card"><div className="stat-icon"><Bell size={19}/></div><div className="stat-label">Stok Perlu Perhatian</div><div className="stat-value">{managementLowStock.length}</div><div className="stat-note">Barang mencapai/bawah stok minimum</div></div>
              </div>
              <div className="panel-heading section-subheading"><div><h2>Ringkasan Penjualan</h2><p>Akumulasi transaksi dalam periode terpilih.</p></div></div>
              <div className="table-wrap"><table className="data-table"><thead><tr><th>Indikator</th><th>Nilai</th></tr></thead><tbody><tr><td>Jumlah transaksi</td><td>{managementSales.length}</td></tr><tr><td>Omzet penjualan</td><td>{rupiah(managementRevenue)}</td></tr><tr><td>Modal barang terjual</td><td>{rupiah(managementCost)}</td></tr><tr><td>Estimasi laba kotor</td><td>{rupiah(managementRevenue-managementCost)}</td></tr></tbody></table></div>
              <div className="panel-heading section-subheading"><div><h2>Persediaan Perlu Perhatian</h2><p>Barang dengan stok sama dengan atau di bawah batas minimum.</p></div></div>
              <div className="table-wrap"><table className="data-table"><thead><tr><th>Barang</th><th>Stok</th><th>Minimum</th><th>Status</th></tr></thead><tbody>{managementLowStock.map(item=><tr key={item.id}><td>{item.item_name}</td><td>{item.stock} {item.unit}</td><td>{item.minimum_stock} {item.unit}</td><td><span className="letter-status">Perlu restok</span></td></tr>)}{managementLowStock.length===0&&<tr><td colSpan={4} className="table-empty">Tidak ada barang yang berada di bawah batas minimum.</td></tr>}</tbody></table></div>
            </section></div>
          ) : active === "Dokumentasi" ? (
            <div className="members-module inventory-module"><section className="panel">
              <div className="panel-heading"><div><h2>Dokumentasi Koperasi</h2><p>Simpan dan kelola foto kegiatan, surat, berita acara, laporan, serta dokumen penting koperasi.</p></div><Archive size={20}/></div>
              {documentMessage&&<div className="inline-message">{documentMessage}</div>}
              <form className="letter-form" onSubmit={saveDocument}>
                <div className="letter-form-heading"><div><h2>Tambah Arsip Dokumentasi</h2><p>Berkas tersimpan pada database KOPRIMA dan dapat diunduh kembali.</p></div></div>
                <div className="letter-fields">
                  <label>Nama / Judul Dokumen<input required maxLength={150} value={documentForm.title} onChange={e=>setDocumentForm({...documentForm,title:e.target.value})} placeholder="Contoh: Rapat Anggota Tahunan 2026"/></label>
                  <label>Kategori<select value={documentForm.category} onChange={e=>setDocumentForm({...documentForm,category:e.target.value})}><option>Umum</option><option>Foto Kegiatan</option><option>Surat</option><option>Berita Acara</option><option>Laporan</option><option>Legalitas</option><option>Keuangan</option><option>Keanggotaan</option><option>Unit Usaha</option><option>Lainnya</option></select></label>
                  <label className="field-wide">Keterangan<textarea rows={2} maxLength={1000} value={documentForm.description} onChange={e=>setDocumentForm({...documentForm,description:e.target.value})} placeholder="Keterangan singkat dokumen (opsional)"/></label>
                  <label className="field-wide">Pilih Berkas<input required type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.txt" onChange={e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>1000000){setDocumentMessage("Ukuran maksimal setiap berkas adalah 1 MB.");e.target.value="";return;}const reader=new FileReader();reader.onload=()=>setDocumentForm(v=>({...v,file_name:file.name,mime_type:file.type||"application/octet-stream",file_size:file.size,file_data_url:String(reader.result||"")}));reader.onerror=()=>setDocumentMessage("Berkas gagal dibaca.");reader.readAsDataURL(file);}}/><small>Maksimal 1 MB. Format: PDF, Office, gambar, atau TXT.</small></label>
                </div>
                {documentForm.file_name&&<p className="report-hint">Berkas dipilih: <strong>{documentForm.file_name}</strong> ({(documentForm.file_size/1024).toFixed(1)} KB)</p>}
                <div className="form-actions"><button type="submit" className="primary-button" disabled={documentBusy}><Save size={16}/> {documentBusy?"Menyimpan...":"Simpan ke Arsip"}</button><button type="button" className="secondary-button" onClick={()=>setDocumentForm({title:"",category:"Umum",description:"",file_name:"",mime_type:"",file_size:0,file_data_url:""})}>Kosongkan</button></div>
              </form>
              <div className="letter-toolbar"><div className="search-box"><Search size={16}/><input value={documentSearch} onChange={e=>setDocumentSearch(e.target.value)} placeholder="Cari judul, kategori, atau nama berkas..."/></div><span>{documents.length} dokumen tersimpan</span></div>
              <div className="table-wrap"><table className="data-table"><thead><tr><th>Dokumen</th><th>Kategori</th><th>Keterangan</th><th>Ukuran</th><th>Tanggal Arsip</th><th>Aksi</th></tr></thead><tbody>
                {documents.filter(d=>`${d.title} ${d.category} ${d.file_name} ${d.description}`.toLowerCase().includes(documentSearch.toLowerCase())).map(item=><tr key={item.id}><td><strong>{item.title}</strong><div className="inventory-subtext">{item.file_name}</div></td><td>{item.category}</td><td>{item.description||"—"}</td><td>{(item.file_size/1024).toFixed(1)} KB</td><td>{new Intl.DateTimeFormat("id-ID",{day:"2-digit",month:"short",year:"numeric"}).format(new Date(item.created_at.replace(" ","T")+"Z"))}</td><td><div className="table-actions"><button title="Unduh dokumen" onClick={()=>downloadDocument(item)}><ArrowDownToLine size={15}/></button><button title="Hapus dokumen" onClick={()=>removeDocument(item.id)}><Trash2 size={15}/></button></div></td></tr>)}
                {documents.length===0&&<tr><td colSpan={6} className="table-empty">Belum ada dokumentasi. Unggah berkas di atas untuk membuat arsip pertama.</td></tr>}
              </tbody></table></div>
            </section></div>
          ) : active === "Administrasi Usaha" ? (
            <div className="members-module inventory-module"><section className="panel">
              <div className="panel-heading"><div><h2>Administrasi Usaha</h2><p>Kelola unit usaha koperasi, penanggung jawab, informasi operasional, dan status usaha.</p></div><button className="primary-button" onClick={()=>{setBusinessForm(emptyBusiness);setEditingBusiness(null);setBusinessFormOpen(true);setBusinessMessage("");}}><Plus size={16}/> Tambah Unit Usaha</button></div>
              {businessMessage && <div className="inline-message">{businessMessage}</div>}
              <div className="stats-grid sales-summary">
                <div className="stat-card"><div className="stat-icon"><BriefcaseBusiness size={19}/></div><div className="stat-label">Total Unit Usaha</div><div className="stat-value">{businessUnits.length}</div><div className="stat-note">Terdaftar di koperasi</div></div>
                <div className="stat-card"><div className="stat-icon"><Activity size={19}/></div><div className="stat-label">Usaha Aktif</div><div className="stat-value">{businessUnits.filter(x=>x.status==="Aktif").length}</div><div className="stat-note">Sedang beroperasi</div></div>
                <div className="stat-card"><div className="stat-icon"><Archive size={19}/></div><div className="stat-label">Tidak Aktif</div><div className="stat-value">{businessUnits.filter(x=>x.status!=="Aktif").length}</div><div className="stat-note">Tidak sedang beroperasi</div></div>
              </div>
              {businessFormOpen ? <form className="letter-form" onSubmit={saveBusiness}>
                <div className="letter-form-heading"><div><h2>{editingBusiness?"Ubah Unit Usaha":"Tambah Unit Usaha"}</h2><p>Masukkan identitas dan informasi pengelolaan unit usaha.</p></div><button type="button" className="secondary-button" onClick={()=>setBusinessFormOpen(false)}><ArrowLeft size={15}/> Kembali</button></div>
                <div className="letter-fields">
                  <label>Nama Unit Usaha<input required maxLength={120} value={businessForm.business_name} onChange={e=>setBusinessForm({...businessForm,business_name:e.target.value})} placeholder="Contoh: Toko Koperasi"/></label>
                  <label>Jenis Usaha<select value={businessForm.business_type} onChange={e=>setBusinessForm({...businessForm,business_type:e.target.value})}><option>Perdagangan</option><option>Sembako</option><option>Pertanian</option><option>Peternakan</option><option>Jasa</option><option>Distribusi</option><option>Lainnya</option></select></label>
                  <label>Penanggung Jawab<input value={businessForm.person_in_charge} onChange={e=>setBusinessForm({...businessForm,person_in_charge:e.target.value})} placeholder="Nama pengelola / penanggung jawab"/></label>
                  <label>Nomor Telepon<input value={businessForm.phone} onChange={e=>setBusinessForm({...businessForm,phone:e.target.value})} placeholder="Nomor yang dapat dihubungi"/></label>
                  <label className="field-wide">Alamat / Lokasi Usaha<input value={businessForm.address} onChange={e=>setBusinessForm({...businessForm,address:e.target.value})} placeholder="Alamat lengkap lokasi usaha"/></label>
                  <label>Tanggal Mulai Usaha<input type="date" value={businessForm.start_date} onChange={e=>setBusinessForm({...businessForm,start_date:e.target.value})}/></label>
                  <label>Status Usaha<select value={businessForm.status} onChange={e=>setBusinessForm({...businessForm,status:e.target.value})}><option>Aktif</option><option>Persiapan</option><option>Tidak Aktif</option></select></label>
                  <label className="field-wide">Keterangan<textarea rows={4} value={businessForm.description} onChange={e=>setBusinessForm({...businessForm,description:e.target.value})} placeholder="Catatan kegiatan, jam operasional, atau keterangan lainnya"/></label>
                </div>
                <div className="form-actions"><button type="submit" className="primary-button"><Save size={16}/> Simpan Unit Usaha</button><button type="button" className="secondary-button" onClick={()=>{setBusinessForm(emptyBusiness);setEditingBusiness(null);setBusinessFormOpen(false);}}>Batal</button></div>
              </form> : <>
                <div className="letter-toolbar"><div className="search-box"><Search size={16}/><input value={businessSearch} onChange={e=>setBusinessSearch(e.target.value)} placeholder="Cari nama, jenis, penanggung jawab, atau alamat..."/></div><span>{businessUnits.length} unit usaha</span></div>
                <div className="table-wrap"><table className="data-table"><thead><tr><th>Nama Unit Usaha</th><th>Jenis</th><th>Penanggung Jawab</th><th>Lokasi</th><th>Mulai</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
                  {businessUnits.filter(x=>`${x.business_name} ${x.business_type} ${x.person_in_charge} ${x.address}`.toLowerCase().includes(businessSearch.toLowerCase())).map(item=><tr key={item.id}><td><strong>{item.business_name}</strong>{item.phone&&<div className="inventory-subtext">{item.phone}</div>}</td><td>{item.business_type}</td><td>{item.person_in_charge||"—"}</td><td>{item.address||"—"}</td><td>{item.start_date||"—"}</td><td><span className="letter-status">{item.status}</span></td><td><div className="table-actions"><button title="Ubah" onClick={()=>editBusiness(item)}><Pencil size={15}/></button><button title="Hapus" onClick={()=>removeBusiness(item.id)}><Trash2 size={15}/></button></div></td></tr>)}
                  {businessUnits.length===0 && <tr><td colSpan={7} className="table-empty">Belum ada unit usaha. Klik “Tambah Unit Usaha” untuk mencatat usaha koperasi.</td></tr>}
                </tbody></table></div>
              </>}
            </section></div>
          ) : active === "Manajemen Persediaan" ? (
            <div className="members-module inventory-module"><section className="panel">
              <div className="panel-heading"><div><h2>Manajemen Persediaan</h2><p>Catat barang, stok tersedia, batas minimum, harga beli, dan harga jual koperasi.</p></div><button className="primary-button" onClick={()=>{setInventoryForm(emptyInventory);setEditingInventory(null);setInventoryFormOpen(true);setInventoryMessage("");}}><Plus size={16}/> Tambah Barang</button></div>
              {inventoryMessage && <div className="inline-message">{inventoryMessage}</div>}
              <div className="stats-grid sales-summary"><div className="stat-card"><div className="stat-icon"><Package size={19}/></div><div className="stat-label">Jenis Barang</div><div className="stat-value">{inventory.length}</div><div className="stat-note">Barang terdaftar</div></div><div className="stat-card"><div className="stat-icon"><Bell size={19}/></div><div className="stat-label">Stok Menipis</div><div className="stat-value">{inventory.filter(i=>i.stock<=i.minimum_stock).length}</div><div className="stat-note">Di bawah batas minimum</div></div><div className="stat-card"><div className="stat-icon"><ChartNoAxesCombined size={19}/></div><div className="stat-label">Nilai Persediaan</div><div className="stat-value">{rupiah(inventory.reduce((sum,i)=>sum+i.stock*i.purchase_price,0))}</div><div className="stat-note">Stok × harga beli</div></div></div>
              {inventoryFormOpen ? <form className="letter-form" onSubmit={saveInventory}>
                <div className="letter-form-heading"><div><h2>{editingInventory?"Ubah Data Barang":"Tambah Barang Persediaan"}</h2><p>Isi data barang dan jumlah stok awal.</p></div><button type="button" className="secondary-button" onClick={()=>setInventoryFormOpen(false)}><ArrowLeft size={15}/> Kembali</button></div>
                <div className="letter-fields">
                  <label>Nama Barang<input required maxLength={120} value={inventoryForm.item_name} onChange={e=>setInventoryForm({...inventoryForm,item_name:e.target.value})}/></label>
                  <label>Kode Barang<input maxLength={40} value={inventoryForm.item_code} onChange={e=>setInventoryForm({...inventoryForm,item_code:e.target.value})} placeholder="Otomatis jika dikosongkan"/></label>
                  <label>Kategori<input value={inventoryForm.category} onChange={e=>setInventoryForm({...inventoryForm,category:e.target.value})}/></label>
                  <label>Satuan<input required value={inventoryForm.unit} onChange={e=>setInventoryForm({...inventoryForm,unit:e.target.value})} placeholder="pcs / kg / liter"/></label>
                  <label>Stok Saat Ini<input required type="number" min="0" step="any" value={inventoryForm.stock} onChange={e=>setInventoryForm({...inventoryForm,stock:Number(e.target.value)})}/></label>
                  <label>Batas Minimum Stok<input required type="number" min="0" step="any" value={inventoryForm.minimum_stock} onChange={e=>setInventoryForm({...inventoryForm,minimum_stock:Number(e.target.value)})}/></label>
                  <label>Harga Beli per Satuan (Rp)<input required type="number" min="0" step="1" value={inventoryForm.purchase_price} onChange={e=>setInventoryForm({...inventoryForm,purchase_price:Number(e.target.value)})}/></label>
                  <label>Harga Jual per Satuan (Rp)<input required type="number" min="0" step="1" value={inventoryForm.selling_price} onChange={e=>setInventoryForm({...inventoryForm,selling_price:Number(e.target.value)})}/></label>
                  <label className="field-wide">Nama Pemasok<input value={inventoryForm.supplier} onChange={e=>setInventoryForm({...inventoryForm,supplier:e.target.value})}/></label>
                  <label className="field-wide">Catatan<textarea rows={2} value={inventoryForm.notes} onChange={e=>setInventoryForm({...inventoryForm,notes:e.target.value})}/></label>
                </div><div className="form-actions"><button type="submit" className="primary-button"><Save size={16}/> Simpan Barang</button><button type="button" className="secondary-button" onClick={()=>{setInventoryFormOpen(false);setEditingInventory(null);}}>Batal</button></div>
              </form> : <><div className="letter-toolbar"><div className="search-box"><Search size={16}/><input value={inventorySearch} onChange={e=>setInventorySearch(e.target.value)} placeholder="Cari kode, nama, kategori, atau pemasok..."/></div><span>{inventory.length} jenis barang</span></div>
                <div className="table-wrap"><table className="data-table"><thead><tr><th>Kode</th><th>Nama Barang</th><th>Kategori</th><th>Stok</th><th>Minimum</th><th>Harga Beli</th><th>Harga Jual</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
                  {inventory.filter(i=>(i.item_code+" "+i.item_name+" "+i.category+" "+i.supplier).toLowerCase().includes(inventorySearch.toLowerCase())).map(item=><tr key={item.id}><td><strong>{item.item_code}</strong></td><td>{item.item_name}<div className="inventory-subtext">{item.supplier||"Pemasok belum diisi"}</div></td><td>{item.category||"—"}</td><td><strong>{item.stock} {item.unit}</strong></td><td>{item.minimum_stock} {item.unit}</td><td>{rupiah(item.purchase_price)}</td><td>{rupiah(item.selling_price)}</td><td><span className={item.stock<=item.minimum_stock?"inventory-low":"letter-status"}>{item.stock<=item.minimum_stock?"Stok menipis":"Aman"}</span></td><td><div className="table-actions"><button title="Ubah barang" onClick={()=>editInventory(item)}><Pencil size={15}/></button><button title="Hapus barang" onClick={()=>removeInventory(item.id)}><Trash2 size={15}/></button></div></td></tr>)}
                  {inventory.length===0 && <tr><td colSpan={9} className="table-empty">Belum ada barang. Klik “Tambah Barang” untuk mencatat persediaan pertama.</td></tr>}
                </tbody></table></div></>}</section></div>
          ) : active === "Pencatatan Penjualan" ? (
            <div className="letters-module">
              <section className="panel">
                <div className="panel-heading"><div><h2>Pencatatan Penjualan</h2><p>Catat transaksi dan pantau riwayat penjualan koperasi. Bukan aplikasi kasir.</p></div><button className="primary-button" onClick={()=>{setSaleForm(emptySale);setSaleItems([{item_name:"",quantity:1,unit:"pcs",purchase_price:0,unit_price:0}]);setEditingSale(null);setSaleFormOpen(true);setSaleMessage("");}}><Plus size={16}/> Catat Penjualan</button></div>
                {saleMessage && <div className="inline-message">{saleMessage}</div>}
                <div className="report-toolbar"><div><label>Periode mulai<input type="date" value={reportStart} onChange={e=>setReportStart(e.target.value)}/></label><label>Periode akhir<input type="date" value={reportEnd} onChange={e=>setReportEnd(e.target.value)}/></label></div><button className="primary-button" onClick={downloadSalesReport}><ArrowDownToLine size={16}/> Unduh Laporan Penjualan</button></div>
                <div className="stats-grid sales-summary">
                  <div className="stat-card"><div className="stat-icon"><ChartNoAxesCombined size={19}/></div><div className="stat-label">Total Nilai Penjualan</div><div className="stat-value">{rupiah(sales.reduce((sum,s)=>sum+s.total_amount,0))}</div><div className="stat-note">Seluruh transaksi tersimpan</div></div>
                  <div className="stat-card"><div className="stat-icon"><FileText size={19}/></div><div className="stat-label">Jumlah Transaksi</div><div className="stat-value">{sales.length}</div><div className="stat-note">Catatan penjualan</div></div>
                  <div className="stat-card"><div className="stat-icon"><CalendarDays size={19}/></div><div className="stat-label">Penjualan Bulan Ini</div><div className="stat-value">{rupiah(sales.filter(s=>s.sale_date.slice(0,7)===new Date().toISOString().slice(0,7)).reduce((sum,s)=>sum+s.total_amount,0))}</div><div className="stat-note">Berdasarkan tanggal transaksi</div></div>
                  <div className="stat-card"><div className="stat-icon"><ChartNoAxesCombined size={19}/></div><div className="stat-label">Laba Kotor Tercatat</div><div className="stat-value">{rupiah(sales.reduce((sum,s)=>sum+s.items.reduce((v,i)=>v+(Number(i.quantity)||0)*((Number(i.unit_price)||0)-(Number(i.purchase_price)||0)),0),0))}</div><div className="stat-note">Dari harga beli yang diinput</div></div>
                </div>
                {saleFormOpen ? (
                  <form className="letter-form" onSubmit={saveSale}>
                    <div className="letter-form-heading"><div><h2>{editingSale?"Ubah Catatan Penjualan":"Catat Transaksi Penjualan"}</h2><p>Masukkan barang yang terjual beserta jumlah dan harga satuannya.</p></div><button type="button" className="secondary-button" onClick={()=>setSaleFormOpen(false)}><ArrowLeft size={15}/> Kembali</button></div>
                    <div className="letter-fields">
                      <label>Tanggal Penjualan<input type="date" required value={saleForm.sale_date} onChange={e=>setSaleForm({...saleForm,sale_date:e.target.value})}/></label>
                      <label>Nama Pembeli / Pelanggan<input value={saleForm.customer} onChange={e=>setSaleForm({...saleForm,customer:e.target.value})} placeholder="Opsional"/></label>
                      <label>Metode Pembayaran<select value={saleForm.payment_method} onChange={e=>setSaleForm({...saleForm,payment_method:e.target.value})}><option>Tunai</option><option>Transfer</option><option>QRIS</option><option>Kredit / Tempo</option><option>Lainnya</option></select></label>
                      <div className="field-wide">
                        <div className="signer-editor-heading"><strong>Rincian Barang Terjual</strong><button type="button" className="secondary-button" onClick={()=>setSaleItems([...saleItems,{item_name:"",quantity:1,unit:"pcs",purchase_price:0,unit_price:0}])}><Plus size={15}/> Tambah Barang</button></div>
                        {saleItems.map((item,index)=><div className="signer-row sale-item-row" key={index}>
                          <label>Nama Barang<select required value={item.inventory_id||""} onChange={e=>{const selected=inventory.find(p=>p.id===Number(e.target.value));setSaleItems(saleItems.map((x,i)=>i===index?(selected?{...x,inventory_id:selected.id,item_name:selected.item_name,unit:selected.unit,purchase_price:selected.purchase_price,unit_price:selected.selling_price}:{...x,inventory_id:undefined,item_name:"",unit:"pcs",purchase_price:0,unit_price:0}):x));}}><option value="">Pilih barang dari persediaan</option>{inventory.filter(p=>p.stock>0 || p.id===item.inventory_id).map(p=><option key={p.id} value={p.id}>{p.item_name} — stok {p.stock} {p.unit}</option>)}</select></label>
                          <label>Jumlah<input required type="number" min="0.01" max={inventory.find(p=>p.id===item.inventory_id)?.stock??0} step="any" value={item.quantity} onChange={e=>setSaleItems(saleItems.map((x,i)=>i===index?{...x,quantity:Number(e.target.value)}:x))}/><small>Stok tersedia: {inventory.find(p=>p.id===item.inventory_id)?.stock??0} {item.unit}</small></label>
                          <label>Satuan<input readOnly value={item.unit}/></label>
                          <label>Harga Beli (Rp)<input readOnly value={item.purchase_price??0}/></label>
                          <label>Harga Jual (Rp)<input required type="number" min="0" step="1" value={item.unit_price} onChange={e=>setSaleItems(saleItems.map((x,i)=>i===index?{...x,unit_price:Number(e.target.value)}:x))}/></label>
                          <div className="sale-line-total"><small>Subtotal</small><strong>{rupiah(item.quantity*item.unit_price)}</strong></div>
                          {saleItems.length>1 && <button type="button" className="table-icon-button" title="Hapus barang" onClick={()=>setSaleItems(saleItems.filter((_,i)=>i!==index))}><Trash2 size={16}/></button>}
                        </div>)}
                      </div>
                      <label className="field-wide">Catatan<textarea rows={2} value={saleForm.notes} onChange={e=>setSaleForm({...saleForm,notes:e.target.value})} placeholder="Catatan tambahan (opsional)"/></label>
                    </div>
                    <div className="sale-total-bar"><span>Total Penjualan</span><strong>{rupiah(saleTotal)}</strong></div>
                    <p className="report-hint">Harga beli digunakan untuk menghitung modal dan laba kotor pada laporan penjualan.</p>
                    <div className="form-actions"><button type="submit" className="primary-button"><Save size={16}/> Simpan Transaksi</button><button type="button" className="secondary-button" onClick={()=>{setSaleFormOpen(false);setEditingSale(null);}}>Batal</button></div>
                  </form>
                ) : (
                  <>
                    <div className="letter-toolbar"><div className="search-box"><Search size={16}/><input value={saleSearch} onChange={e=>setSaleSearch(e.target.value)} placeholder="Cari nomor transaksi atau pelanggan..."/></div><span>{sales.length} transaksi tersimpan</span></div>
                    <div className="table-wrap"><table className="data-table"><thead><tr><th>Nomor Transaksi</th><th>Tanggal</th><th>Pelanggan</th><th>Rincian</th><th>Pembayaran</th><th>Total</th><th>Aksi</th></tr></thead><tbody>
                      {sales.filter(s=>`${s.invoice_number} ${s.customer} ${s.items.map(i=>i.item_name).join(" ")}`.toLowerCase().includes(saleSearch.toLowerCase())).map(sale=><tr key={sale.id}><td><strong>{sale.invoice_number}</strong></td><td>{new Intl.DateTimeFormat("id-ID",{day:"2-digit",month:"short",year:"numeric"}).format(new Date(sale.sale_date+"T00:00:00"))}</td><td>{sale.customer||"Umum"}</td><td>{sale.items.length} barang</td><td>{sale.payment_method}</td><td><strong>{rupiah(sale.total_amount)}</strong></td><td><div className="table-actions"><button title="Ubah transaksi" onClick={()=>editSale(sale)}><Pencil size={15}/></button><button title="Hapus transaksi" onClick={()=>removeSale(sale.id)}><Trash2 size={15}/></button></div></td></tr>)}
                      {sales.length===0 && <tr><td colSpan={7} className="table-empty">Belum ada transaksi penjualan. Klik “Catat Penjualan” untuk memulai.</td></tr>}
                    </tbody></table></div>
                  </>
                )}
              </section>
            </div>
          ) : active === "Keanggotaan" ? (
            <div className="members-module"><section className="panel">
              <div className="panel-heading"><div><h2>Data Anggota Koperasi</h2><p>Kelola anggota KDMP Tukum dan unduh kartu tanda anggota.</p></div><button className="primary-button" onClick={()=>{setMemberForm(emptyMember);setEditingMember(null);setMemberFormOpen(true);setMemberMessage("");}}><Plus size={16}/> Tambah Anggota</button></div>
              {memberMessage && <div className="inline-message">{memberMessage}</div>}
              {memberFormOpen ? <form className="letter-form" onSubmit={saveMember}>
                <div className="letter-form-heading"><div><h2>{editingMember?"Ubah Data Anggota":"Pendaftaran Anggota"}</h2><p>Nomor anggota dibuat otomatis setelah disimpan.</p></div><button type="button" className="secondary-button" onClick={()=>setMemberFormOpen(false)}><ArrowLeft size={15}/> Kembali</button></div>
                <div className="letter-fields">
                  <label className="field-wide">Nama Lengkap<input required maxLength={120} value={memberForm.full_name} onChange={e=>setMemberForm({...memberForm,full_name:e.target.value})} placeholder="Nama sesuai identitas"/></label>
                  <label>NIK<input inputMode="numeric" maxLength={16} value={memberForm.national_id} onChange={e=>setMemberForm({...memberForm,national_id:e.target.value.replace(/\D/g,"")})} placeholder="16 digit NIK"/></label>
                  <label>Nomor Telepon<input value={memberForm.phone} onChange={e=>setMemberForm({...memberForm,phone:e.target.value})} placeholder="Nomor HP aktif"/></label>
                  <label className="field-wide">Alamat<textarea rows={2} value={memberForm.address} onChange={e=>setMemberForm({...memberForm,address:e.target.value})} placeholder="Alamat lengkap anggota"/></label>
                  <label>Tanggal Bergabung<input type="date" required value={memberForm.join_date} onChange={e=>setMemberForm({...memberForm,join_date:e.target.value})}/></label>
                  <label>Status Keanggotaan<select value={memberForm.status} onChange={e=>setMemberForm({...memberForm,status:e.target.value})}><option>Aktif</option><option>Nonaktif</option></select></label>
                </div>
                <div className="form-actions"><button type="submit" className="primary-button"><Save size={16}/> Simpan Anggota</button><button type="button" className="secondary-button" onClick={()=>{setMemberFormOpen(false);setEditingMember(null);}}>Batal</button></div>
              </form> : <>
                <div className="letter-toolbar"><div className="search-box"><Search size={16}/><input value={memberSearch} onChange={e=>setMemberSearch(e.target.value)} placeholder="Cari nama, nomor anggota, atau NIK..."/></div><span>{members.length} anggota terdaftar</span></div>
                <div className="table-wrap"><table className="data-table"><thead><tr><th>Nomor Anggota</th><th>Nama Anggota</th><th>NIK</th><th>Tanggal Bergabung</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
                  {members.filter(m=>`${m.member_number} ${m.full_name} ${m.national_id}`.toLowerCase().includes(memberSearch.toLowerCase())).map(member=><tr key={member.id}><td><strong>{member.member_number}</strong></td><td>{member.full_name}</td><td>{member.national_id||"—"}</td><td>{member.join_date||"—"}</td><td><span className="letter-status">{member.status}</span></td><td><div className="table-actions"><button title="Unduh kartu anggota" onClick={()=>downloadMemberCard(member)}><ArrowDownToLine size={15}/></button><button title="Ubah" onClick={()=>editMember(member)}><Pencil size={15}/></button><button title="Hapus" onClick={()=>removeMember(member.id)}><Trash2 size={15}/></button></div></td></tr>)}
                  {members.length===0 && <tr><td colSpan={6} className="table-empty">Belum ada anggota. Klik “Tambah Anggota” untuk mendaftarkan anggota pertama.</td></tr>}
                </tbody></table></div>
              </>}
            </section></div>
          ) : active === "Pengaturan" ? (
            <div className="settings-grid">
              <section className="panel letter-settings-panel">
                <div className="panel-heading"><div><h2>Pengaturan Kop Surat</h2><p>Identitas ini otomatis digunakan pada setiap surat yang dibuat.</p></div><FileText size={19}/></div>
                <div className="letter-fields">
                  <label className="field-wide">Nama Koperasi / Organisasi<input value={letterSettings.organization_name} onChange={e=>setLetterSettings({...letterSettings,organization_name:e.target.value})}/></label>
                  <label className="field-wide">Alamat Lengkap<input value={letterSettings.address} onChange={e=>setLetterSettings({...letterSettings,address:e.target.value})}/></label>
                  <label>Nomor Telepon<input value={letterSettings.phone} onChange={e=>setLetterSettings({...letterSettings,phone:e.target.value})}/></label>
                  <label>Email<input value={letterSettings.email} onChange={e=>setLetterSettings({...letterSettings,email:e.target.value})}/></label>
                  <label className="field-wide">Baris tambahan kop surat<input value={letterSettings.village_line} onChange={e=>setLetterSettings({...letterSettings,village_line:e.target.value})} placeholder="NIB, nomor badan hukum, atau keterangan lain"/></label>
                  <label className="field-wide">Logo Koperasi<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>250000){setSettingsMessage("Ukuran logo maksimal 250 KB.");return;}const reader=new FileReader();reader.onload=()=>setLetterSettings({...letterSettings,logo_data_url:String(reader.result||"")});reader.readAsDataURL(file);}}/></label>
                </div>
                {letterSettings.logo_data_url && <div className="logo-preview"><img src={letterSettings.logo_data_url} alt="Pratinjau logo"/><button type="button" className="secondary-button" onClick={()=>setLetterSettings({...letterSettings,logo_data_url:""})}>Hapus logo</button></div>}
                {settingsMessage && <div className="inline-message">{settingsMessage}</div>}
                <div className="form-actions"><button className="primary-button" onClick={async()=>{try{const saved=await window.koprima.saveLetterSettings(letterSettings);setLetterSettings({...defaultLetterSettings,...saved});setSettingsMessage("Kop surat berhasil disimpan dan akan digunakan pada surat berikutnya.");}catch(e){setSettingsMessage(e instanceof Error?e.message:"Gagal menyimpan kop surat.");}}}><Save size={16}/> Simpan Kop Surat</button></div>
              </section>
              <section className="panel"><div className="panel-heading"><div><h2>Backup & Restore</h2><p>Pindahkan database antar laptop</p></div><Archive size={19} /></div><div className="backup-actions"><button className="primary-button" onClick={exportBackup}><ArrowDownToLine size={17} /> Ekspor Database</button><button className="secondary-button" onClick={importBackup}><ArrowUpFromLine size={17} /> Impor Database</button></div>{backupMessage && <div className="inline-message">{backupMessage}</div>}<p className="muted-text">Ekspor dan impor database SQLite. Backup dokumen menyeluruh akan disempurnakan pada tahap berikutnya.</p></section>
              <section className="panel"><div className="panel-heading"><div><h2>Informasi Penyimpanan</h2><p>Lokasi data pada perangkat ini</p></div><FolderOpen size={19} /></div><div className="path-box">{info?.databasePath ?? "Memuat lokasi database..."}</div><div className="path-box">{info?.documentsPath ?? "Memuat lokasi dokumen..."}</div></section>
              <section className="panel"><div className="panel-heading"><div><h2>Akun Admin</h2><p>Pengelolaan akun tunggal</p></div><ShieldCheck size={19} /></div><p className="muted-text">Sistem dirancang hanya untuk satu akun Admin. Pengaturan login dan penggantian kata sandi akan diselesaikan dalam Tahap 1.</p></section>
            </div>
          ) : (
            <section className="panel module-placeholder"><div className="placeholder-icon"><CircleHelp size={26} /></div><h2>Modul {active}</h2><p>Fondasi navigasi telah disiapkan. Fitur modul ini akan dibangun pada tahap pengembangan berikutnya.</p><span className="coming-soon">DALAM RENCANA PENGEMBANGAN</span></section>
          )}
          <footer className="app-footer"><span>© {new Date().getFullYear()} KOPRIMA — KDMP Tukum</span><span>Sistem Manajemen Koperasi Online</span></footer>
        </div>
      </main>
    </div>
  );
}

export default App;
