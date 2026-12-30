import { useEffect, useState } from "react";
import {
  Activity, Archive, ArrowDownToLine, ArrowUpFromLine, Bell, BookOpen,
  BriefcaseBusiness, CalendarDays, ChartNoAxesCombined, ChevronDown,
  CircleHelp, FileText, FolderOpen, LayoutDashboard, LogOut, Menu,
  Package, Search, Settings, ShieldCheck, Users, X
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
  const [active, setActive] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [backupMessage, setBackupMessage] = useState("");

  useEffect(() => {
    window.koprima.getAppInfo().then(setInfo);
  }, []);

  async function exportBackup() {
    const result = await window.koprima.exportBackup();
    setBackupMessage(result.canceled ? "Ekspor dibatalkan." : "Backup database berhasil disimpan.");
  }

  async function importBackup() {
    const result = await window.koprima.importBackup();
    setBackupMessage(result.canceled ? "Impor dibatalkan." : "Database berhasil dipulihkan. Silakan mulai ulang aplikasi.");
  }

  const sections = [...new Set(navigation.map((item) => item.section))];

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="mobile-scrim" onClick={() => setSidebarOpen(false)} aria-label="Tutup menu" />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">K</div>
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
        <div className="sidebar-footer"><ShieldCheck size={16} /><span>Mode lokal · Data di perangkat</span></div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button menu-toggle" onClick={() => setSidebarOpen(true)} aria-label="Buka menu"><Menu size={20} /></button>
            <div className="breadcrumb">KOPRIMA <span>/</span> {active}</div>
          </div>
          <div className="topbar-actions">
            <div className="local-status"><span /> Offline Ready</div>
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
              <section className="panel system-panel"><div className="panel-heading"><div><h2>Status Sistem</h2><p>Informasi lingkungan aplikasi</p></div><ShieldCheck size={19} /></div><div className="system-details"><div><span>Status database</span><strong><i className="status-dot" /> SQLite Lokal</strong></div><div><span>Koneksi internet</span><strong>Tidak diperlukan</strong></div><div><span>Versi aplikasi</span><strong>{info?.version ?? "0.1.0"}</strong></div><div><span>Platform</span><strong>{info?.platform ?? "Windows"}</strong></div></div></section>
            </>
          ) : active === "Pengaturan" ? (
            <div className="settings-grid">
              <section className="panel"><div className="panel-heading"><div><h2>Profil Koperasi</h2><p>Identitas Koperasi Desa Merah Putih Tukum</p></div><Settings size={19} /></div><div className="profile-preview"><div className="profile-logo">KDMP</div><div><strong>Koperasi Desa Merah Putih Tukum</strong><span>Kecamatan Tekung, Kabupaten Lumajang</span></div></div><p className="muted-text">Pengaturan detail profil dan kop surat akan dikembangkan pada tahap berikutnya.</p></section>
              <section className="panel"><div className="panel-heading"><div><h2>Backup & Restore</h2><p>Pindahkan database antar laptop</p></div><Archive size={19} /></div><div className="backup-actions"><button className="primary-button" onClick={exportBackup}><ArrowDownToLine size={17} /> Ekspor Database</button><button className="secondary-button" onClick={importBackup}><ArrowUpFromLine size={17} /> Impor Database</button></div>{backupMessage && <div className="inline-message">{backupMessage}</div>}<p className="muted-text">Ekspor dan impor database SQLite. Backup dokumen menyeluruh akan disempurnakan pada tahap berikutnya.</p></section>
              <section className="panel"><div className="panel-heading"><div><h2>Informasi Penyimpanan</h2><p>Lokasi data pada perangkat ini</p></div><FolderOpen size={19} /></div><div className="path-box">{info?.databasePath ?? "Memuat lokasi database..."}</div><div className="path-box">{info?.documentsPath ?? "Memuat lokasi dokumen..."}</div></section>
              <section className="panel"><div className="panel-heading"><div><h2>Akun Admin</h2><p>Pengelolaan akun tunggal</p></div><ShieldCheck size={19} /></div><p className="muted-text">Sistem dirancang hanya untuk satu akun Admin. Pengaturan login dan penggantian kata sandi akan diselesaikan dalam Tahap 1.</p></section>
            </div>
          ) : (
            <section className="panel module-placeholder"><div className="placeholder-icon"><CircleHelp size={26} /></div><h2>Modul {active}</h2><p>Fondasi navigasi telah disiapkan. Fitur modul ini akan dibangun pada tahap pengembangan berikutnya.</p><span className="coming-soon">DALAM RENCANA PENGEMBANGAN</span></section>
          )}
          <footer className="app-footer"><span>© {new Date().getFullYear()} KOPRIMA — KDMP Tukum</span><span>Local-First Desktop Application</span></footer>
        </div>
      </main>
    </div>
  );
}

export default App;
