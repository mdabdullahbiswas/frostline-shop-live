// FROSTLINE backend — Cloudflare Pages Functions + D1 (binding: DB).
// All pricing/stock/risk logic runs here, mirroring the original actions.ts.
// Tables and seed data self-initialize idempotently on first request, so the
// shop works as soon as the D1 binding exists (migrations/ are the same SQL
// for manual setup).

import catalog from "../_catalog.json";

type Env = { DB: any };
type Ctx = { request: Request; env: Env; params: any };

const phoneRe = /^01[3-9]\d{8}$/;
const STATUSES = ["new", "confirmed", "shipped", "delivered", "returned", "cancelled"];
const SESSION_COOKIE = "fl_session";
const SESSION_DAYS = 30;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS products (
     id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE,
     name TEXT NOT NULL, category TEXT NOT NULL, price INTEGER NOT NULL,
     compare_price INTEGER, colors TEXT NOT NULL, fabric TEXT NOT NULL,
     description TEXT NOT NULL, stock TEXT NOT NULL, image_key TEXT NOT NULL,
     active INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS orders (
     id INTEGER PRIMARY KEY AUTOINCREMENT, order_no TEXT NOT NULL UNIQUE,
     customer_name TEXT NOT NULL, phone TEXT NOT NULL, district TEXT NOT NULL,
     area TEXT NOT NULL, address TEXT NOT NULL, items TEXT NOT NULL,
     subtotal INTEGER NOT NULL, discount INTEGER NOT NULL DEFAULT 0,
     delivery_charge INTEGER NOT NULL, total INTEGER NOT NULL,
     advance_amount INTEGER NOT NULL DEFAULT 0, advance_trxid TEXT,
     coupon TEXT, status TEXT NOT NULL DEFAULT 'new',
     risk_flags TEXT NOT NULL DEFAULT '[]',
     created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS incomplete_checkouts (
     id INTEGER PRIMARY KEY AUTOINCREMENT, session_key TEXT NOT NULL UNIQUE,
     customer_name TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL,
     district TEXT NOT NULL DEFAULT '', area TEXT NOT NULL DEFAULT '',
     address TEXT NOT NULL DEFAULT '', cart_summary TEXT NOT NULL DEFAULT '',
     cart_total INTEGER NOT NULL DEFAULT 0,
     created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS messages (
     id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
     phone TEXT NOT NULL, message TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admins (
     id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE,
     password_hash TEXT NOT NULL, salt TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (
     token_hash TEXT PRIMARY KEY, admin_id INTEGER NOT NULL,
     expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS login_attempts (
     key TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0,
     locked_until INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL)`,
];

let initPromise: Promise<void> | null = null;
function ensureInit(db: any): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      for (const sql of SCHEMA) await db.prepare(sql).run();
      const existing = await db.prepare("SELECT id FROM products LIMIT 1").first();
      if (!existing) {
        const stmts = (catalog as any[]).map((p, i) =>
          db
            .prepare(
              `INSERT OR IGNORE INTO products
               (slug,name,category,price,compare_price,colors,fabric,description,stock,image_key,active,sort)
               VALUES (?,?,?,?,?,?,?,?,?,?,1,?)`,
            )
            .bind(
              p.slug, p.name, p.category, p.price, p.comparePrice,
              JSON.stringify(p.colors), p.fabric, p.description,
              JSON.stringify(p.stock), p.imageKey, i,
            ),
        );
        await db.batch(stmts);
      }
      const defaults: [string, string][] = [
        ["delivery_inside", "70"],
        ["delivery_outside", "130"],
        ["advance_outside", "1"],
        ["free_delivery_threshold", "2000"],
      ];
      await db.batch(
        defaults.map(([k, v]) =>
          db.prepare("INSERT OR IGNORE INTO settings (key,value) VALUES (?,?)").bind(k, v),
        ),
      );
    })().catch((e) => {
      initPromise = null;
      throw e;
    });
  }
  return initPromise;
}

// ---------- helpers ----------
const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
const fail = (message: string, status = 400) => json({ error: message }, status);
const parseJson = <T,>(raw: string, fallback: T): T => {
  try { return JSON.parse(raw) as T; } catch { return fallback; }
};
const str = (v: unknown, min: number, max: number) =>
  typeof v === "string" && v.trim().length >= min && v.trim().length <= max ? v.trim() : null;
const intIn = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : null;

async function loadSettings(db: any) {
  const { results } = await db.prepare("SELECT key,value FROM settings").all();
  const map = new Map(results.map((r: any) => [r.key, r.value]));
  return {
    deliveryInside: Number(map.get("delivery_inside") ?? 70),
    deliveryOutside: Number(map.get("delivery_outside") ?? 130),
    advanceOutside: (map.get("advance_outside") ?? "1") === "1",
    freeDeliveryThreshold: Number(map.get("free_delivery_threshold") ?? 2000),
  };
}

const toProduct = (r: any) => ({
  id: r.id, slug: r.slug, name: r.name, category: r.category, price: r.price,
  comparePrice: r.compare_price, colors: parseJson<string[]>(r.colors, []),
  fabric: r.fabric, description: r.description,
  stock: parseJson<Record<string, number>>(r.stock, {}),
  imageKey: r.image_key, active: r.active === 1,
});
const toOrder = (r: any) => ({
  id: r.id, orderNo: r.order_no, customerName: r.customer_name, phone: r.phone,
  district: r.district, area: r.area, address: r.address,
  items: parseJson<any[]>(r.items, []), subtotal: r.subtotal, discount: r.discount,
  deliveryCharge: r.delivery_charge, total: r.total, advanceAmount: r.advance_amount,
  advanceTrxid: r.advance_trxid, coupon: r.coupon, status: r.status,
  riskFlags: parseJson<string[]>(r.risk_flags, []),
  createdAt: new Date(r.created_at).toISOString(),
});

function riskFlagsFor(a: {
  phone: string; address: string; area: string; repeatCount: number;
  advanceTrxid: string | null; advanceExpected: boolean;
}): string[] {
  const flags: string[] = [];
  const digits = a.phone.slice(3);
  if (/^(\d)\1{7}$/.test(digits) || digits === "12345678" || digits === "87654321")
    flags.push("সন্দেহজনক মোবাইল নম্বর (একই সংখ্যার পুনরাবৃত্তি)");
  if (a.repeatCount >= 2) flags.push(`একই নম্বরে আগেও ${a.repeatCount}টি অর্ডার আছে`);
  if (a.address.trim().length < 15 || a.area.trim().length < 3)
    flags.push("ঠিকানা অসম্পূর্ণ মনে হচ্ছে");
  if (a.advanceExpected && (!a.advanceTrxid || a.advanceTrxid.trim().length < 8))
    flags.push("বিকাশ অগ্রিমের TrxID দেওয়া হয়নি বা ছোট");
  return flags;
}

// ---------- auth ----------
const enc = new TextEncoder();
const toHex = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (hex: string) =>
  new Uint8Array(hex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));
async function sha256(text: string) {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}
async function hashPassword(password: string, saltHex: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: fromHex(saltHex), iterations: 100_000 },
    key, 256,
  );
  return toHex(bits);
}
function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
async function createSession(db: any, adminId: number) {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const now = Date.now();
  await db
    .prepare("INSERT INTO sessions (token_hash,admin_id,expires_at,created_at) VALUES (?,?,?,?)")
    .bind(await sha256(token), adminId, now + SESSION_DAYS * 86400_000, now)
    .run();
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}
async function sessionAdmin(db: any, request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  const token = cookie.match(new RegExp(`${SESSION_COOKIE}=([a-f0-9]{64})`))?.[1];
  if (!token) return null;
  const row = await db
    .prepare(
      `SELECT a.id, a.email FROM sessions s JOIN admins a ON a.id = s.admin_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .bind(await sha256(token), Date.now())
    .first();
  return row ?? null;
}

// ---------- handlers ----------
async function getShop(db: any) {
  const { results } = await db.prepare("SELECT * FROM products ORDER BY sort ASC").all();
  return json({ products: results.map(toProduct), settings: await loadSettings(db) });
}

async function placeOrder(db: any, a: any) {
  const customerName = str(a.customerName, 2, 80);
  const phone = typeof a.phone === "string" && phoneRe.test(a.phone.trim()) ? a.phone.trim() : null;
  const district = str(a.district, 1, 60);
  const area = str(a.area, 2, 80);
  const address = str(a.address, 8, 300);
  if (!customerName || !district || !area || !address)
    return json({ ok: false, orderNo: null, total: 0, deliveryCharge: 0, discount: 0, error: "তথ্য ঠিকমতো দিন।" });
  if (!phone)
    return json({ ok: false, orderNo: null, total: 0, deliveryCharge: 0, discount: 0, error: "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন" });
  if (!Array.isArray(a.items) || a.items.length < 1 || a.items.length > 20)
    return json({ ok: false, orderNo: null, total: 0, deliveryCharge: 0, discount: 0, error: "কার্ট খালি।" });

  const settings = await loadSettings(db);
  const { results: productRows } = await db.prepare("SELECT * FROM products").all();
  const byId = new Map(productRows.map((p: any) => [p.id, p]));

  // Aggregate duplicate lines so stock checks see the real quantity.
  const wanted = new Map<string, number>();
  for (const item of a.items) {
    const qty = intIn(item?.qty, 1, 10);
    if (!qty || !intIn(item?.productId, 1, 1e9) || !str(item?.size, 1, 10) || !str(item?.color, 1, 40))
      return json({ ok: false, orderNo: null, total: 0, deliveryCharge: 0, discount: 0, error: "কার্টের তথ্য ঠিক নেই।" });
    const k = `${item.productId}|${item.size}`;
    wanted.set(k, (wanted.get(k) ?? 0) + qty);
  }

  const items: any[] = [];
  let subtotal = 0;
  for (const item of a.items) {
    const product = byId.get(item.productId);
    if (!product || product.active !== 1)
      return json({ ok: false, orderNo: null, total: 0, deliveryCharge: 0, discount: 0, error: "কার্টের একটি প্রোডাক্ট এখন পাওয়া যাচ্ছে না।" });
    const stock = parseJson<Record<string, number>>(product.stock, {});
    if ((stock[item.size] ?? 0) < (wanted.get(`${item.productId}|${item.size}`) ?? 0))
      return json({ ok: false, orderNo: null, total: 0, deliveryCharge: 0, discount: 0, error: `${product.name} (${item.size}) স্টকে যথেষ্ট নেই।` });
    items.push({ productId: product.id, name: product.name, size: item.size, color: item.color, qty: item.qty, price: product.price });
    subtotal += product.price * item.qty;
  }

  const coupon = (typeof a.coupon === "string" ? a.coupon.trim().slice(0, 30) : "").toUpperCase();
  const discount = coupon === "WINTER10" ? Math.round(subtotal * 0.1) : 0;
  const insideDhaka = district === "ঢাকা";
  let deliveryCharge = insideDhaka ? settings.deliveryInside : settings.deliveryOutside;
  if (coupon === "SHIPFREE" || subtotal - discount >= settings.freeDeliveryThreshold) deliveryCharge = 0;
  const total = subtotal - discount + deliveryCharge;
  const advanceExpected = !insideDhaka && settings.advanceOutside && deliveryCharge > 0;
  const advanceAmount = advanceExpected ? deliveryCharge : 0;
  const advanceTrxid = typeof a.advanceTrxid === "string" && a.advanceTrxid.trim()
    ? a.advanceTrxid.trim().slice(0, 30) : null;

  const prev = await db.prepare("SELECT COUNT(*) AS c FROM orders WHERE phone = ?").bind(phone).first();
  const flags = riskFlagsFor({
    phone, address, area, repeatCount: prev?.c ?? 0, advanceTrxid, advanceExpected,
  });

  const dhaka = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka", year: "2-digit", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const part = (t: string) => dhaka.find((p) => p.type === t)!.value;
  const prefix = `FL${part("year")}${part("month")}${part("day")}-`;
  const now = Date.now();
  let orderNo = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    orderNo = prefix + Math.floor(1000 + Math.random() * 9000);
    try {
      await db
        .prepare(
          `INSERT INTO orders (order_no,customer_name,phone,district,area,address,items,
             subtotal,discount,delivery_charge,total,advance_amount,advance_trxid,coupon,
             status,risk_flags,created_at,updated_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,'new',?,?,?)`,
        )
        .bind(orderNo, customerName, phone, district, area, address, JSON.stringify(items),
          subtotal, discount, deliveryCharge, total, advanceAmount, advanceTrxid,
          coupon || null, JSON.stringify(flags), now, now)
        .run();
      break;
    } catch (e: any) {
      if (attempt === 4 || !String(e?.message).includes("UNIQUE")) throw e;
    }
  }

  // Decrement stock (aggregated per product+size).
  const stockUpdates = new Map<number, Record<string, number>>();
  for (const [k, qty] of wanted) {
    const [pid, size] = k.split("|");
    const product = byId.get(Number(pid));
    const stock = stockUpdates.get(product.id) ?? parseJson<Record<string, number>>(product.stock, {});
    stock[size!] = Math.max(0, (stock[size!] ?? 0) - qty);
    stockUpdates.set(product.id, stock);
  }
  await db.batch(
    [...stockUpdates].map(([id, stock]) =>
      db.prepare("UPDATE products SET stock = ? WHERE id = ?").bind(JSON.stringify(stock), id),
    ),
  );
  if (typeof a.sessionKey === "string" && a.sessionKey)
    await db.prepare("DELETE FROM incomplete_checkouts WHERE session_key = ?").bind(a.sessionKey.slice(0, 80)).run();

  return json({ ok: true, orderNo, total, deliveryCharge, discount, error: null });
}

async function trackOrder(db: any, a: any) {
  const orderNo = str(a.orderNo, 3, 30);
  const phone = typeof a.phone === "string" && phoneRe.test(a.phone.trim()) ? a.phone.trim() : null;
  if (!orderNo || !phone) return json({ found: false, order: null });
  const row = await db.prepare("SELECT * FROM orders WHERE order_no = ?").bind(orderNo.toUpperCase()).first();
  if (!row || row.phone !== phone) return json({ found: false, order: null });
  return json({ found: true, order: toOrder(row) });
}

async function saveIncomplete(db: any, a: any) {
  const sessionKey = str(a.sessionKey, 4, 80);
  const phone = typeof a.phone === "string" && phoneRe.test(a.phone.trim()) ? a.phone.trim() : null;
  if (!sessionKey || !phone) return fail("তথ্য ঠিক নেই।");
  const now = Date.now();
  await db
    .prepare(
      `INSERT INTO incomplete_checkouts
         (session_key,customer_name,phone,district,area,address,cart_summary,cart_total,created_at,updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(session_key) DO UPDATE SET customer_name=excluded.customer_name,
         phone=excluded.phone, district=excluded.district, area=excluded.area,
         address=excluded.address, cart_summary=excluded.cart_summary,
         cart_total=excluded.cart_total, updated_at=excluded.updated_at`,
    )
    .bind(sessionKey, String(a.customerName ?? "").slice(0, 80), phone,
      String(a.district ?? "").slice(0, 60), String(a.area ?? "").slice(0, 80),
      String(a.address ?? "").slice(0, 300), String(a.cartSummary ?? "").slice(0, 500),
      intIn(a.cartTotal, 0, 1_000_000) ?? 0, now, now)
    .run();
  return json({ ok: true });
}

async function submitMessage(db: any, a: any) {
  const name = str(a.name, 2, 80);
  const phone = typeof a.phone === "string" && phoneRe.test(a.phone.trim()) ? a.phone.trim() : null;
  const message = str(a.message, 2, 1000);
  if (!name || !message) return fail("তথ্য ঠিকমতো দিন।");
  if (!phone) return fail("সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন");
  await db.prepare("INSERT INTO messages (name,phone,message,created_at) VALUES (?,?,?,?)")
    .bind(name, phone, message, Date.now()).run();
  return json({ ok: true });
}

async function adminData(db: any, request: Request) {
  const { results: productRows } = await db.prepare("SELECT * FROM products ORDER BY sort ASC").all();
  const products = productRows.map(toProduct);
  const settings = await loadSettings(db);
  const lowStock: { name: string; size: string; left: number }[] = [];
  for (const p of products)
    for (const [size, left] of Object.entries(p.stock))
      if (left <= 3) lowStock.push({ name: p.name, size, left });

  const admin = await sessionAdmin(db, request);
  const adminCount = await db.prepare("SELECT COUNT(*) AS c FROM admins").first();
  if (!admin) {
    return json({
      readOnly: true, canClaim: (adminCount?.c ?? 0) === 0, signedInEmail: null,
      orders: [], incomplete: [], messages: [], products, settings,
      stats: { todayOrders: 0, todaySales: 0, totalOrders: 0, returns: 0, lowStock },
    });
  }

  const [ordersRes, incompleteRes, messagesRes] = await Promise.all([
    db.prepare("SELECT * FROM orders ORDER BY id DESC LIMIT 200").all(),
    db.prepare("SELECT * FROM incomplete_checkouts ORDER BY updated_at DESC LIMIT 100").all(),
    db.prepare("SELECT * FROM messages ORDER BY id DESC LIMIT 100").all(),
  ]);
  const orders = ordersRes.results.map(toOrder);
  const dhakaToday = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const today = orders.filter(
    (o: any) => new Date(o.createdAt).toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }) === dhakaToday,
  );
  return json({
    readOnly: false, canClaim: false, signedInEmail: admin.email,
    orders,
    incomplete: incompleteRes.results.map((r: any) => ({
      id: r.id, customerName: r.customer_name, phone: r.phone, district: r.district,
      area: r.area, address: r.address, cartSummary: r.cart_summary,
      cartTotal: r.cart_total, updatedAt: new Date(r.updated_at).toISOString(),
    })),
    messages: messagesRes.results.map((r: any) => ({
      id: r.id, name: r.name, phone: r.phone, message: r.message,
      createdAt: new Date(r.created_at).toISOString(),
    })),
    products, settings,
    stats: {
      todayOrders: today.length,
      todaySales: today.filter((o: any) => o.status !== "cancelled" && o.status !== "returned")
        .reduce((s: number, o: any) => s + o.total, 0),
      totalOrders: orders.length,
      returns: orders.filter((o: any) => o.status === "returned").length,
      lowStock,
    },
  });
}

async function requireAdmin(db: any, request: Request) {
  return sessionAdmin(db, request);
}

async function authSignUp(db: any, a: any) {
  const email = typeof a.email === "string" ? a.email.trim().toLowerCase() : "";
  const password = typeof a.password === "string" ? a.password : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120)
    return fail("সঠিক ইমেইল দিন।");
  if (password.length < 8 || password.length > 200)
    return fail("পাসওয়ার্ড কমপক্ষে ৮ অক্ষর হতে হবে।");
  const count = await db.prepare("SELECT COUNT(*) AS c FROM admins").first();
  if ((count?.c ?? 0) > 0)
    return fail("অ্যাডমিন আগেই তৈরি হয়ে গেছে। সাইন ইন করুন।", 403);
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  const hash = await hashPassword(password, salt);
  const res = await db
    .prepare("INSERT INTO admins (email,password_hash,salt,created_at) VALUES (?,?,?,?)")
    .bind(email, hash, salt, Date.now()).run();
  const cookie = await createSession(db, res.meta.last_row_id);
  return json({ ok: true, email }, 200, { "set-cookie": cookie });
}

async function authSignIn(db: any, request: Request, a: any) {
  const email = typeof a.email === "string" ? a.email.trim().toLowerCase() : "";
  const password = typeof a.password === "string" ? a.password : "";
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const key = `${email}|${ip}`;
  const now = Date.now();
  const attempt = await db.prepare("SELECT * FROM login_attempts WHERE key = ?").bind(key).first();
  if (attempt && attempt.locked_until > now)
    return fail("অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।", 429);

  const admin = await db.prepare("SELECT * FROM admins WHERE email = ?").bind(email).first();
  const ok = admin && timingSafeEqual(await hashPassword(password, admin.salt), admin.password_hash);
  if (!ok) {
    const count = (attempt?.count ?? 0) + 1;
    const lockedUntil = count >= 5 ? now + 15 * 60_000 : 0;
    await db
      .prepare(
        `INSERT INTO login_attempts (key,count,locked_until,updated_at) VALUES (?,?,?,?)
         ON CONFLICT(key) DO UPDATE SET count=excluded.count,
           locked_until=excluded.locked_until, updated_at=excluded.updated_at`,
      )
      .bind(key, lockedUntil ? 0 : count, lockedUntil, now).run();
    return fail("ইমেইল বা পাসওয়ার্ড ভুল।", 401);
  }
  await db.prepare("DELETE FROM login_attempts WHERE key = ?").bind(key).run();
  const cookie = await createSession(db, admin.id);
  return json({ ok: true, email }, 200, { "set-cookie": cookie });
}

async function authSignOut(db: any, request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  const token = cookie.match(new RegExp(`${SESSION_COOKIE}=([a-f0-9]{64})`))?.[1];
  if (token)
    await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
  return json({ ok: true }, 200, {
    "set-cookie": `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
  });
}

export async function onRequest(ctx: Ctx): Promise<Response> {
  const { request, env } = ctx;
  if (!env.DB) return fail("Database binding DB is not configured.", 500);
  const db = env.DB;
  try {
    await ensureInit(db);
    const action = new URL(request.url).pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");
    if (request.method !== "POST") return fail("Method not allowed", 405);
    const a = await request.json().catch(() => ({}));

    switch (action) {
      case "getShop": return getShop(db);
      case "placeOrder": return placeOrder(db, a);
      case "trackOrder": return trackOrder(db, a);
      case "saveIncomplete": return saveIncomplete(db, a);
      case "submitMessage": return submitMessage(db, a);
      case "adminData": return adminData(db, request);
      case "authSignUp": return authSignUp(db, a);
      case "authSignIn": return authSignIn(db, request, a);
      case "authSignOut": return authSignOut(db, request);
      case "claimAdmin": {
        // Sign-up itself claims the single admin slot; kept for UI compatibility.
        const admin = await sessionAdmin(db, request);
        return json({ ok: !!admin });
      }
      case "updateOrderStatus": {
        if (!(await requireAdmin(db, request))) return json({ ok: false }, 401);
        if (!intIn(a.orderId, 1, 1e9) || !STATUSES.includes(a.status)) return json({ ok: false });
        const res = await db.prepare("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?")
          .bind(a.status, Date.now(), a.orderId).run();
        return json({ ok: res.meta.changes > 0 });
      }
      case "updateProduct": {
        if (!(await requireAdmin(db, request))) return json({ ok: false }, 401);
        const price = intIn(a.price, 1, 100000);
        if (!intIn(a.productId, 1, 1e9) || !price || typeof a.stock !== "object" || a.stock === null)
          return json({ ok: false });
        const stock: Record<string, number> = {};
        for (const [size, left] of Object.entries(a.stock)) {
          const v = intIn(left, 0, 10000);
          if (v === null || size.length > 10) return json({ ok: false });
          stock[size] = v;
        }
        const res = await db.prepare("UPDATE products SET price = ?, stock = ?, active = ? WHERE id = ?")
          .bind(price, JSON.stringify(stock), a.active ? 1 : 0, a.productId).run();
        return json({ ok: res.meta.changes > 0 });
      }
      case "updateSettings": {
        if (!(await requireAdmin(db, request))) return json({ ok: false }, 401);
        const entries: [string, string][] = [
          ["delivery_inside", String(intIn(a.deliveryInside, 0, 1000) ?? -1)],
          ["delivery_outside", String(intIn(a.deliveryOutside, 0, 1000) ?? -1)],
          ["advance_outside", a.advanceOutside ? "1" : "0"],
          ["free_delivery_threshold", String(intIn(a.freeDeliveryThreshold, 0, 100000) ?? -1)],
        ];
        if (entries.some(([, v]) => v === "-1")) return json({ ok: false });
        await db.batch(entries.map(([k, v]) =>
          db.prepare(
            `INSERT INTO settings (key,value) VALUES (?,?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
          ).bind(k, v),
        ));
        return json({ ok: true });
      }
      default:
        return fail("Not found", 404);
    }
  } catch (e: any) {
    console.error(e);
    return fail("সার্ভারে সমস্যা হয়েছে। আবার চেষ্টা করুন।", 500);
  }
}
