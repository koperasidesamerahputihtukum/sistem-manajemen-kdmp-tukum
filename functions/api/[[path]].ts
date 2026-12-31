interface Env { DB: D1Database }
interface D1Result<T = Record<string, unknown>> { results: T[]; success: boolean }
interface D1Database {
  prepare(query: string): { bind(...values: unknown[]): { first<T = Record<string, unknown>>(): Promise<T | null>; all<T = Record<string, unknown>>(): Promise<D1Result<T>>; run(): Promise<unknown> }; first<T = Record<string, unknown>>(): Promise<T | null>; all<T = Record<string, unknown>>(): Promise<D1Result<T>>; run(): Promise<unknown> };
}
interface AdminRow { id: number; username: string; password_hash: string }
interface SessionRow { token_hash: string; expires_at: string }
const json = (data: unknown, status = 200, headers: HeadersInit = {}) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
const randomHex = (length = 32) => { const bytes = new Uint8Array(length); crypto.getRandomValues(bytes); return hex(bytes); };
const digest = async (value: string) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
async function passwordHash(password: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 100000, hash: "SHA-256" }, key, 256);
  return hex(new Uint8Array(bits));
}
function cookie(request: Request) { return request.headers.get("Cookie")?.match(/(?:^|; )koprima_session=([^;]+)/)?.[1] || ""; }
async function authorized(request: Request, env: Env) {
  const token = cookie(request); if (!token) return false;
  const row = await env.DB.prepare("SELECT token_hash FROM sessions WHERE token_hash = ? AND expires_at > datetime('now')").bind(await digest(token)).first<SessionRow>();
  return Boolean(row);
}
async function issueSession(env: Env) {
  const token = randomHex(32), tokenHash = await digest(token);
  await env.DB.prepare("INSERT INTO sessions (token_hash, expires_at) VALUES (?, datetime('now', '+7 days'))").bind(tokenHash).run();
  return `koprima_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800`;
}
const letterColumns = "id, letter_number, letter_type, subject, nature, attachment, recipient, event_day, event_date, event_time, event_place, body, signatory, status, created_at, updated_at";
export const onRequest = async ({ request, env }: { request: Request; env: Env }) => {
  try {
    if (!env.DB) return json({ error: "Database Cloudflare D1 belum terhubung. Hubungkan binding bernama DB dan jalankan migrasi database." }, 503);
    const url = new URL(request.url), path = url.pathname.replace(/^\/api\/?/, "");
    if (path === "auth/status" && request.method === "GET") {
      const admin = await env.DB.prepare("SELECT id FROM admin_users WHERE id = 1").first();
      return json({ configured: Boolean(admin), authenticated: await authorized(request, env) });
    }
    if (path === "auth/setup" && request.method === "POST") {
      const body = await request.json() as { username?: string; password?: string };
      const username = String(body.username || "").trim(), password = String(body.password || "");
      if (!/^[a-zA-Z0-9._-]{4,32}$/.test(username)) return json({ error: "Username harus 4–32 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung." }, 400);
      if (password.length < 10) return json({ error: "Password minimal 10 karakter." }, 400);
      const exists = await env.DB.prepare("SELECT id FROM admin_users WHERE id = 1").first();
      if (exists) return json({ error: "Akun Admin sudah dibuat. Pembuatan akun awal hanya dapat dilakukan sekali." }, 409);
      const salt = randomHex(16), hash = await passwordHash(password, salt);
      await env.DB.prepare("INSERT INTO admin_users (id, username, password_hash) VALUES (1, ?, ?)").bind(username, salt + ":" + hash).run();
      await env.DB.prepare("INSERT INTO activity_logs (action, description) VALUES ('ADMIN_SETUP', 'Akun Admin utama dibuat.')").run();
      return json({ success: true }, 200, { "Set-Cookie": await issueSession(env) });
    }
    if (path === "auth/login" && request.method === "POST") {
      const body = await request.json() as { username?: string; password?: string };
      const admin = await env.DB.prepare("SELECT id, username, password_hash FROM admin_users WHERE id = 1").first<AdminRow>();
      if (!admin || admin.username !== String(body.username || "").trim()) return json({ success: false }, 401);
      const [salt, stored] = admin.password_hash.split(":");
      const supplied = await passwordHash(String(body.password || ""), salt);
      if (supplied !== stored) return json({ success: false }, 401);
      await env.DB.prepare("INSERT INTO activity_logs (action, description) VALUES ('ADMIN_LOGIN', 'Admin berhasil masuk.')").run();
      return json({ success: true }, 200, { "Set-Cookie": await issueSession(env) });
    }
    if (path === "auth/logout" && request.method === "POST") {
      const token = cookie(request); if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await digest(token)).run();
      return json({ success: true }, 200, { "Set-Cookie": "koprima_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0" });
    }
    if (!(await authorized(request, env))) return json({ error: "Sesi Admin tidak valid. Silakan masuk kembali." }, 401);
    if (path === "activity" && request.method === "POST") {
      const body = await request.json() as { action?: string; description?: string };
      await env.DB.prepare("INSERT INTO activity_logs (action, description) VALUES (?, ?)").bind(String(body.action || "").slice(0,80), String(body.description || "").slice(0,500)).run();
      return json(true);
    }
    if (path === "members") {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS members (id INTEGER PRIMARY KEY AUTOINCREMENT, member_number TEXT NOT NULL UNIQUE, full_name TEXT NOT NULL, national_id TEXT DEFAULT '', phone TEXT DEFAULT '', address TEXT DEFAULT '', join_date TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'Aktif', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      if(request.method==="GET") { const result=await env.DB.prepare("SELECT id,member_number,full_name,national_id,phone,address,join_date,status,created_at,updated_at FROM members ORDER BY id DESC").all(); return json(result.results); }
      if(request.method==="POST") {
        const b=await request.json() as Record<string,unknown>, name=String(b.full_name||"").trim();
        if(!name) return json({error:"Nama anggota wajib diisi."},400);
        const fields=[name,String(b.national_id||"").slice(0,16),String(b.phone||"").slice(0,30),String(b.address||"").slice(0,500),String(b.join_date||""),String(b.status||"Aktif")==="Nonaktif"?"Nonaktif":"Aktif"];
        let id=Number(b.id||0);
        if(id) { const old=await env.DB.prepare("SELECT id FROM members WHERE id=?").bind(id).first(); if(!old)return json({error:"Anggota tidak ditemukan."},404); await env.DB.prepare("UPDATE members SET full_name=?,national_id=?,phone=?,address=?,join_date=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(...fields,id).run(); }
        else { const year=new Date().getFullYear(), seq=await env.DB.prepare("SELECT COUNT(*) AS n FROM members WHERE member_number LIKE ?").bind("AGT-"+year+"-%").first<{n:number}>(), number="AGT-"+year+"-"+String(Number(seq?.n||0)+1).padStart(4,"0"); const result=await env.DB.prepare("INSERT INTO members (member_number,full_name,national_id,phone,address,join_date,status) VALUES (?,?,?,?,?,?,?)").bind(number,...fields).run(); id=Number((result as {meta?:{last_row_id?:number}}).meta?.last_row_id||0); }
        return json(await env.DB.prepare("SELECT id,member_number,full_name,national_id,phone,address,join_date,status,created_at,updated_at FROM members WHERE id=?").bind(id).first());
      }
      if(request.method==="DELETE") { const id=Number(url.searchParams.get("id")); if(!id)return json({error:"ID anggota tidak valid."},400); await env.DB.prepare("DELETE FROM members WHERE id=?").bind(id).run(); return json({success:true}); }
    }

    if (path === "documents") {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS document_archives (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'Umum', description TEXT DEFAULT '', file_name TEXT NOT NULL, mime_type TEXT NOT NULL DEFAULT 'application/octet-stream', file_size INTEGER NOT NULL DEFAULT 0, file_data_url TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      if(request.method==="GET") {
        const result=await env.DB.prepare("SELECT id,title,category,description,file_name,mime_type,file_size,file_data_url,created_at,updated_at FROM document_archives ORDER BY id DESC").all();
        return json(result.results);
      }
      if(request.method==="POST") {
        const b=await request.json() as Record<string,unknown>;
        const title=String(b.title||"").trim().slice(0,150), category=String(b.category||"Umum").slice(0,60), description=String(b.description||"").slice(0,1000);
        const fileName=String(b.file_name||"").trim().slice(0,255), mime=String(b.mime_type||"application/octet-stream").slice(0,120), data=String(b.file_data_url||"");
        const size=Number(b.file_size||0);
        if(!title||!fileName||!data.startsWith("data:")||!Number.isInteger(size)||size<=0||size>1000000) return json({error:"Judul dan berkas wajib diisi. Ukuran berkas maksimal 1 MB."},400);
        if(data.length>1400000) return json({error:"Data berkas terlalu besar untuk disimpan."},400);
        const result=await env.DB.prepare("INSERT INTO document_archives (title,category,description,file_name,mime_type,file_size,file_data_url) VALUES (?,?,?,?,?,?,?)").bind(title,category,description,fileName,mime,size,data).run();
        const id=Number((result as {meta?:{last_row_id?:number}}).meta?.last_row_id||0);
        return json(await env.DB.prepare("SELECT id,title,category,description,file_name,mime_type,file_size,file_data_url,created_at,updated_at FROM document_archives WHERE id=?").bind(id).first());
      }
      if(request.method==="DELETE") {
        const id=Number(url.searchParams.get("id"));
        if(!id) return json({error:"ID dokumen tidak valid."},400);
        const exists=await env.DB.prepare("SELECT id FROM document_archives WHERE id=?").bind(id).first();
        if(!exists) return json({error:"Dokumen tidak ditemukan."},404);
        await env.DB.prepare("DELETE FROM document_archives WHERE id=?").bind(id).run();
        return json({success:true});
      }
    }
    if (path === "business-units") {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS business_units (id INTEGER PRIMARY KEY AUTOINCREMENT, business_name TEXT NOT NULL, business_type TEXT NOT NULL DEFAULT 'Lainnya', address TEXT DEFAULT '', person_in_charge TEXT DEFAULT '', phone TEXT DEFAULT '', start_date TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'Aktif', description TEXT DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      if (request.method === "GET") {
        const result = await env.DB.prepare("SELECT id,business_name,business_type,address,person_in_charge,phone,start_date,status,description,created_at,updated_at FROM business_units ORDER BY business_name COLLATE NOCASE ASC").all();
        return json(result.results);
      }
      if (request.method === "POST") {
        const body = await request.json() as Record<string,unknown>;
        const name=String(body.business_name||"").trim().slice(0,120);
        const type=String(body.business_type||"Lainnya").trim().slice(0,80);
        const status=String(body.status||"Aktif");
        if(!name) return json({error:"Nama unit usaha wajib diisi."},400);
        if(!["Aktif","Persiapan","Tidak Aktif"].includes(status)) return json({error:"Status unit usaha tidak valid."},400);
        const fields=[name,type,String(body.address||"").slice(0,500),String(body.person_in_charge||"").slice(0,120),String(body.phone||"").slice(0,30),String(body.start_date||""),status,String(body.description||"").slice(0,2000)];
        let id=Number(body.id||0);
        if(id) {
          const exists=await env.DB.prepare("SELECT id FROM business_units WHERE id=?").bind(id).first();
          if(!exists) return json({error:"Unit usaha tidak ditemukan."},404);
          await env.DB.prepare("UPDATE business_units SET business_name=?,business_type=?,address=?,person_in_charge=?,phone=?,start_date=?,status=?,description=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(...fields,id).run();
        } else {
          const result=await env.DB.prepare("INSERT INTO business_units (business_name,business_type,address,person_in_charge,phone,start_date,status,description) VALUES (?,?,?,?,?,?,?,?)").bind(...fields).run();
          id=Number((result as {meta?:{last_row_id?:number}}).meta?.last_row_id||0);
        }
        return json(await env.DB.prepare("SELECT id,business_name,business_type,address,person_in_charge,phone,start_date,status,description,created_at,updated_at FROM business_units WHERE id=?").bind(id).first());
      }
      if (request.method === "DELETE") {
        const id=Number(url.searchParams.get("id"));
        if(!id) return json({error:"ID unit usaha tidak valid."},400);
        const exists=await env.DB.prepare("SELECT id FROM business_units WHERE id=?").bind(id).first();
        if(!exists) return json({error:"Unit usaha tidak ditemukan."},404);
        await env.DB.prepare("DELETE FROM business_units WHERE id=?").bind(id).run();
        return json({success:true});
      }
    }

    if (path === "inventory") {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS inventory_items (id INTEGER PRIMARY KEY AUTOINCREMENT, item_code TEXT NOT NULL UNIQUE, item_name TEXT NOT NULL, category TEXT DEFAULT '', unit TEXT NOT NULL DEFAULT 'pcs', stock REAL NOT NULL DEFAULT 0, minimum_stock REAL NOT NULL DEFAULT 0, purchase_price REAL NOT NULL DEFAULT 0, selling_price REAL NOT NULL DEFAULT 0, supplier TEXT DEFAULT '', notes TEXT DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      if (request.method === "GET") {
        const result = await env.DB.prepare("SELECT id,item_code,item_name,category,unit,stock,minimum_stock,purchase_price,selling_price,supplier,notes,created_at,updated_at FROM inventory_items ORDER BY item_name COLLATE NOCASE ASC").all();
        return json(result.results);
      }
      if (request.method === "POST") {
        const b = await request.json() as Record<string,unknown>;
        const name=String(b.item_name||"").trim().slice(0,120), unit=String(b.unit||"pcs").trim().slice(0,20);
        const stock=Number(b.stock), minimum=Number(b.minimum_stock), purchase=Number(b.purchase_price), selling=Number(b.selling_price);
        if(!name || !unit || ![stock,minimum,purchase,selling].every(Number.isFinite) || stock<0 || minimum<0 || purchase<0 || selling<0) return json({error:"Nama, satuan, stok, batas minimum, dan harga harus diisi dengan nilai yang valid."},400);
        let id=Number(b.id||0), code=String(b.item_code||"").trim().slice(0,40);
        if(id) {
          const old=await env.DB.prepare("SELECT id,item_code FROM inventory_items WHERE id=?").bind(id).first<{id:number;item_code:string}>();
          if(!old) return json({error:"Barang tidak ditemukan."},404);
          if(!code) code=old.item_code;
          await env.DB.prepare("UPDATE inventory_items SET item_code=?,item_name=?,category=?,unit=?,stock=?,minimum_stock=?,purchase_price=?,selling_price=?,supplier=?,notes=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(code,name,String(b.category||"").slice(0,80),unit,stock,minimum,purchase,selling,String(b.supplier||"").slice(0,120),String(b.notes||"").slice(0,1000),id).run();
        } else {
          if(!code) {
            const seq=await env.DB.prepare("SELECT COALESCE(MAX(id),0)+1 AS n FROM inventory_items").first<{n:number}>();
            code="BRG-"+String(seq?.n||1).padStart(4,"0");
          }
          const result=await env.DB.prepare("INSERT INTO inventory_items (item_code,item_name,category,unit,stock,minimum_stock,purchase_price,selling_price,supplier,notes) VALUES (?,?,?,?,?,?,?,?,?,?)").bind(code,name,String(b.category||"").slice(0,80),unit,stock,minimum,purchase,selling,String(b.supplier||"").slice(0,120),String(b.notes||"").slice(0,1000)).run();
          id=Number((result as {meta?:{last_row_id?:number}}).meta?.last_row_id||0);
        }
        return json(await env.DB.prepare("SELECT id,item_code,item_name,category,unit,stock,minimum_stock,purchase_price,selling_price,supplier,notes,created_at,updated_at FROM inventory_items WHERE id=?").bind(id).first());
      }
      if (request.method === "DELETE") {
        const id=Number(url.searchParams.get("id"));
        if(!id) return json({error:"ID barang tidak valid."},400);
        await env.DB.prepare("DELETE FROM inventory_items WHERE id=?").bind(id).run();
        return json({success:true});
      }
    }
    if (path === "sales") {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY AUTOINCREMENT, invoice_number TEXT NOT NULL UNIQUE, sale_date TEXT NOT NULL, customer TEXT DEFAULT '', payment_method TEXT NOT NULL DEFAULT 'Tunai', items_json TEXT NOT NULL, total_amount REAL NOT NULL DEFAULT 0, notes TEXT DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS inventory_items (id INTEGER PRIMARY KEY AUTOINCREMENT, item_code TEXT NOT NULL UNIQUE, item_name TEXT NOT NULL, category TEXT DEFAULT '', unit TEXT NOT NULL DEFAULT 'pcs', stock REAL NOT NULL DEFAULT 0, minimum_stock REAL NOT NULL DEFAULT 0, purchase_price REAL NOT NULL DEFAULT 0, selling_price REAL NOT NULL DEFAULT 0, supplier TEXT DEFAULT '', notes TEXT DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      if (request.method === "GET") {
        const result = await env.DB.prepare("SELECT id,invoice_number,sale_date,customer,payment_method,items_json,total_amount,notes,created_at,updated_at FROM sales ORDER BY sale_date DESC,id DESC").all();
        return json((result.results || []).map((row:any) => ({...row,items:JSON.parse(String(row.items_json || "[]"))})));
      }
      if (request.method === "POST") {
        const b = await request.json() as Record<string,unknown>;
        const rawItems = Array.isArray(b.items) ? b.items : [];
        const items = rawItems.map((raw:any) => ({inventory_id:Number(raw.inventory_id),item_name:String(raw.item_name || "").trim().slice(0,120),quantity:Number(raw.quantity),unit:String(raw.unit || "pcs").trim().slice(0,20),purchase_price:Number(raw.purchase_price ?? 0),unit_price:Number(raw.unit_price)}));
        if (!items.length || items.some(x=>!Number.isInteger(x.inventory_id)||x.inventory_id<=0||!x.item_name||!Number.isFinite(x.quantity)||x.quantity<=0||!Number.isFinite(x.unit_price)||x.unit_price<0)) return json({error:"Pilih barang yang terdaftar di persediaan, lalu isi jumlah dan harga jual dengan benar."},400);
        const saleDate=String(b.sale_date || ""), customer=String(b.customer || "").trim().slice(0,120), payment=String(b.payment_method || "Tunai");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(saleDate)) return json({error:"Tanggal penjualan tidak valid."},400);
        const notes=String(b.notes || "").slice(0,1000), total=items.reduce((sum,x)=>sum+x.quantity*x.unit_price,0);
        const id=Number(b.id || 0);
        const old=id?await env.DB.prepare("SELECT invoice_number,items_json FROM sales WHERE id=?").bind(id).first<{invoice_number:string;items_json:string}>():null;
        if(id&&!old) return json({error:"Transaksi penjualan tidak ditemukan."},404);
        const previous=(old?JSON.parse(old.items_json||"[]"):[]) as Array<{inventory_id:number;quantity:number}>;
        const restored=new Map<number,number>();
        for(const item of previous) { if(Number(item.inventory_id)>0) restored.set(Number(item.inventory_id),(restored.get(Number(item.inventory_id))||0)+Number(item.quantity||0)); }
        const required=new Map<number,number>();
        for(const item of items) required.set(item.inventory_id,(required.get(item.inventory_id)||0)+item.quantity);
        const ids=[...new Set([...restored.keys(),...required.keys()])];
        const currentRows=ids.length?await env.DB.prepare("SELECT id,item_name,stock,purchase_price,selling_price,unit FROM inventory_items WHERE id IN ("+ids.map(()=>"?").join(",")+")").bind(...ids).all<any>():{results:[]};
        const byId=new Map((currentRows.results||[]).map((x:any)=>[Number(x.id),x]));
        for(const item of items){
          const product=byId.get(item.inventory_id);
          if(!product) return json({error:"Barang "+item.item_name+" tidak ditemukan di persediaan. Penjualan dibatalkan."},400);
          const available=Number(product.stock||0)+(restored.get(item.inventory_id)||0);
          if(available<(required.get(item.inventory_id)||0)) return json({error:"Stok "+product.item_name+" tidak cukup. Tersedia "+available+" "+product.unit+"."},400);
          item.item_name=String(product.item_name); item.unit=String(product.unit); item.purchase_price=Number(product.purchase_price||0);
        }
        const statements:any[]=[];
        for(const productId of ids){
          const product=byId.get(productId);
          if(!product) return json({error:"Barang transaksi lama tidak ditemukan di persediaan. Hubungi administrator."},409);
          const newStock=Number(product.stock||0)+(restored.get(productId)||0)-(required.get(productId)||0);
          if(newStock<0) return json({error:"Stok tidak mencukupi untuk transaksi ini."},409);
          statements.push(env.DB.prepare("UPDATE inventory_items SET stock=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(newStock,productId));
        }
        let invoice=old?.invoice_number||"";
        if(id) statements.push(env.DB.prepare("UPDATE sales SET sale_date=?,customer=?,payment_method=?,items_json=?,total_amount=?,notes=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(saleDate,customer,payment,JSON.stringify(items),total,notes,id));
        else {
          const year=saleDate.slice(0,4), seq=await env.DB.prepare("SELECT COUNT(*) AS n FROM sales WHERE invoice_number LIKE ?").bind("JUAL-"+year+"-%").first<{n:number}>();
          invoice="JUAL-"+year+"-"+String(Number(seq?.n||0)+1).padStart(4,"0");
          statements.push(env.DB.prepare("INSERT INTO sales (invoice_number,sale_date,customer,payment_method,items_json,total_amount,notes) VALUES (?,?,?,?,?,?,?)").bind(invoice,saleDate,customer,payment,JSON.stringify(items),total,notes));
        }
        const results=await env.DB.batch(statements);
        let savedId=id;
        if(!id) savedId=Number((results[results.length-1] as any)?.meta?.last_row_id||0);
        const saved=await env.DB.prepare("SELECT id,invoice_number,sale_date,customer,payment_method,items_json,total_amount,notes,created_at,updated_at FROM sales WHERE id=?").bind(savedId).first<any>();
        return json({...saved,items:JSON.parse(String(saved?.items_json||"[]"))});
      }
      if (request.method === "DELETE") {
        const id=Number(url.searchParams.get("id"));
        if(!id) return json({error:"ID transaksi tidak valid."},400);
        const old=await env.DB.prepare("SELECT items_json FROM sales WHERE id=?").bind(id).first<{items_json:string}>();
        if(!old) return json({error:"Transaksi penjualan tidak ditemukan."},404);
        const items=JSON.parse(old.items_json||"[]") as Array<{inventory_id:number;quantity:number}>;
        const totals=new Map<number,number>();
        for(const item of items) totals.set(Number(item.inventory_id),(totals.get(Number(item.inventory_id))||0)+Number(item.quantity||0));
        const statements:any[]=[];
        for(const [productId,qty] of totals){
          statements.push(env.DB.prepare("UPDATE inventory_items SET stock=stock+?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(qty,productId));
        }
        statements.push(env.DB.prepare("DELETE FROM sales WHERE id=?").bind(id));
        await env.DB.batch(statements);
        return json({success:true});
      }
    }
    if (path === "letters" && request.method === "GET") {
      const result = await env.DB.prepare(`SELECT ${letterColumns} FROM letters ORDER BY id DESC`).all();
      return json(result.results);
    }
    if (path === "letters" && request.method === "POST") {
      const b = await request.json() as Record<string, unknown>;
      if (!String(b.subject || "").trim()) return json({ error: "Perihal surat wajib diisi." }, 400);
      const fields = ["letter_type","subject","nature","attachment","recipient","event_day","event_date","event_time","event_place","body","signatory","status"];
      const values = fields.map(k => String(b[k] ?? ""));
      let id = Number(b.id || 0), letterNumber = "";
      if (id) {
        const old = await env.DB.prepare("SELECT letter_number FROM letters WHERE id = ?").bind(id).first<{letter_number:string}>();
        if (!old) return json({ error: "Surat tidak ditemukan." }, 404);
        letterNumber = old.letter_number;
        await env.DB.prepare("UPDATE letters SET letter_type=?, subject=?, nature=?, attachment=?, recipient=?, event_day=?, event_date=?, event_time=?, event_place=?, body=?, signatory=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(...values,id).run();
      } else {
        const seq = await env.DB.prepare("SELECT COUNT(*) AS n FROM letters WHERE strftime('%Y', created_at) = strftime('%Y','now')").first<{n:number}>();
        const number = Number(seq?.n || 0) + 1, month = String(new Date().getMonth()+1).padStart(2,"0"), year = new Date().getFullYear();
        letterNumber = `${String(number).padStart(3,"0")}/KDMP-TKM/${month}/${year}`;
        const result = await env.DB.prepare("INSERT INTO letters (letter_number, letter_type, subject, nature, attachment, recipient, event_day, event_date, event_time, event_place, body, signatory, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(letterNumber,...values).run();
        id = Number((result as {meta?:{last_row_id?:number}}).meta?.last_row_id || 0);
      }
      return json(await env.DB.prepare(`SELECT ${letterColumns} FROM letters WHERE id=?`).bind(id).first());
    }
    if (path === "letters" && request.method === "DELETE") {
      const id = Number(url.searchParams.get("id"));
      if (!id) return json({ error: "ID surat tidak valid." }, 400);
      await env.DB.prepare("DELETE FROM letters WHERE id=?").bind(id).run();
      return json({ success: true });
    }
    if (path === "letter-settings" && request.method === "GET") {
      const settings = await env.DB.prepare("SELECT * FROM letter_settings WHERE id=1").first();
      return json(settings || {});
    }
    if (path === "letter-settings" && request.method === "POST") {
      const b = await request.json() as Record<string, unknown>;
      const keys = ["organization_name","address","phone","email","village_line","logo_data_url","numbering_format","signatory"];
      await env.DB.prepare("INSERT INTO letter_settings (id) VALUES (1) ON CONFLICT(id) DO NOTHING").run();
      await env.DB.prepare("UPDATE letter_settings SET organization_name=?, address=?, phone=?, email=?, village_line=?, logo_data_url=?, numbering_format=?, signatory=? WHERE id=1").bind(...keys.map(k=>String(b[k] ?? ""))).run();
      return json(await env.DB.prepare("SELECT * FROM letter_settings WHERE id=1").first());
    }
    return json({ error: "Endpoint tidak ditemukan." }, 404);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Kesalahan layanan KOPRIMA." }, 500);
  }
};
