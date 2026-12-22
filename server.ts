import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  ACTIVE_DB_INFO,
  initDatabase,
  getStoreSettings,
  saveStoreSettings,
  PUBLIC_UPLOAD_DIR,
  PRIVATE_UPLOAD_DIR,
} from './server/db.ts';
import {
  attachAuth,
  createRateLimiter,
  createSession,
  hashPassword,
  hashToken,
  requireAuth,
  requireRole,
  revokeSession,
  verifyPassword,
  type AuthRequest,
} from './server/auth.ts';
import {
  buildWhatsAppOrderUrl,
  calculateDiscountAmount,
  calculateShippingFee,
  escapeCsvCell,
  generateSku,
  getEffectiveProductPrice,
  isSafeMediaUrl,
  sanitizeSlug,
  shouldDeductInventoryOnStatusChange,
  shouldRestoreInventoryOnStatusChange,
} from './src/shared/utils.ts';
import {
  calculateCustomGarmentPrice,
  calculateDeliveryMethodFee,
  normalizePricingConfig,
} from './src/shared/pricing.ts';
import { parseInstructionFallback } from './src/shared/aiIntent.ts';
import {
  ORDER_STATUSES,
  type CustomLayer,
  type Order,
  type OrderStatus,
  type PrintMethod,
  type Product,
  type ProductVariant,
} from './src/shared/types.ts';

const PORT = Number(
  process.env.APP_PORT ||
    (process.env.NGINX_PORT && process.env.PORT === process.env.NGINX_PORT
      ? process.env.DEFAULT_APP_PORT || 3000
      : process.env.PORT || 3000),
);
const db = initDatabase();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (process.env.NODE_ENV === 'production' && (req.secure || req.headers['x-forwarded-proto'] === 'https')) {
    res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  }
  next();
});
app.use(express.json({ limit: '12mb' }));
app.use(attachAuth(db));

const authLimiter = createRateLimiter(30, 60_000);
const checkoutLimiter = createRateLimiter(20, 60_000);
const uploadLimiter = createRateLimiter(40, 60_000);

// ---------- Helper Serializers ----------

function loadProductVariants(productId: string): ProductVariant[] {
  const rows = db
    .prepare(`SELECT * FROM product_variants WHERE product_id = ? ORDER BY rowid ASC`)
    .all(productId) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    product_id: String(r.product_id),
    color_name: String(r.color_name),
    color_hex: String(r.color_hex),
    size: String(r.size),
    sku: String(r.sku),
    price_override: r.price_override === null || r.price_override === undefined ? null : Number(r.price_override),
    stock: Number(r.stock),
    low_stock_threshold: Number(r.low_stock_threshold ?? 5),
    color_image_front: String(r.color_image_front ?? ''),
    color_image_back: String(r.color_image_back ?? ''),
    available: Boolean(r.available),
  }));
}

function loadProductCollections(productId: string): { ids: string[]; slugs: string[] } {
  const rows = db
    .prepare(
      `SELECT c.id, c.slug
       FROM product_collections pc
       JOIN collections c ON c.id = pc.collection_id
       WHERE pc.product_id = ?
       ORDER BY c.sort_order ASC, c.name ASC`,
    )
    .all(productId) as Array<{ id: string; slug: string }>;
  return {
    ids: rows.map((r) => String(r.id)),
    slugs: rows.map((r) => String(r.slug)),
  };
}

function syncProductCollections(productId: string, primaryCollectionId: string, collectionIds?: string[]): void {
  if (!db.prepare(`SELECT 1 FROM products WHERE id = ?`).get(productId)) return;
  const targetIds = Array.from(
    new Set([primaryCollectionId, ...(Array.isArray(collectionIds) ? collectionIds : [])].filter(Boolean)),
  );
  db.prepare(`DELETE FROM product_collections WHERE product_id = ?`).run(productId);
  const insert = db.prepare(`INSERT OR IGNORE INTO product_collections (product_id, collection_id) VALUES (?, ?)`);
  const existsCol = db.prepare(`SELECT 1 FROM collections WHERE id = ?`);
  for (const cid of targetIds) {
    if (existsCol.get(cid)) insert.run(productId, cid);
  }
}

function hydrateProduct(row: Record<string, unknown>): Product {
  let gallery: string[] = [];
  try {
    const parsed = JSON.parse(String(row.gallery_json || '[]'));
    if (Array.isArray(parsed)) gallery = parsed.filter((u) => typeof u === 'string');
  } catch {
    gallery = [];
  }
  const productId = String(row.id);
  const joined = loadProductCollections(productId);
  const primaryId = String(row.collection_id);
  const primarySlug = row.collection_slug ? String(row.collection_slug) : undefined;
  return {
    id: productId,
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description ?? ''),
    base_price: Number(row.base_price),
    discount_price: row.discount_price === null || row.discount_price === undefined ? null : Number(row.discount_price),
    sku_prefix: String(row.sku_prefix),
    collection_id: primaryId,
    collection_ids: joined.ids.length > 0 ? joined.ids : [primaryId],
    collection_slug: primarySlug,
    collection_slugs: joined.slugs.length > 0 ? joined.slugs : primarySlug ? [primarySlug] : [],
    collection_name: row.collection_name ? String(row.collection_name) : undefined,
    gender: row.gender as Product['gender'],
    fit: String(row.fit),
    fabric_spec: String(row.fabric_spec),
    motif_key: String(row.motif_key || 'fellow-original') as Product['motif_key'],
    main_image: String(row.main_image ?? ''),
    front_image: String(row.front_image ?? ''),
    back_image: String(row.back_image ?? ''),
    side_image: String(row.side_image ?? ''),
    video_url: String(row.video_url ?? ''),
    gallery,
    customizer_enabled: Boolean(row.customizer_enabled),
    active: Boolean(row.active),
    featured: Boolean(row.featured),
    best_seller: Boolean(row.best_seller),
    new_arrival: Boolean(row.new_arrival),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    variants: loadProductVariants(String(row.id)),
  };
}

function hydrateOrder(row: Record<string, unknown>): Order {
  const itemRows = db
    .prepare(`SELECT * FROM order_items WHERE order_id = ?`)
    .all(String(row.id)) as Array<Record<string, unknown>>;
  return {
    id: String(row.id),
    order_code: String(row.order_code),
    user_id: row.user_id ? String(row.user_id) : null,
    customer_name: String(row.customer_name),
    customer_email: String(row.customer_email),
    customer_phone: String(row.customer_phone),
    address_line: String(row.address_line),
    state_province: String(row.state_province ?? ''),
    area: String(row.area ?? ''),
    building: String(row.building ?? ''),
    apartment: String(row.apartment ?? ''),
    city: String(row.city),
    postal_code: String(row.postal_code ?? ''),
    country: String(row.country),
    notes: String(row.notes ?? ''),
    delivery_method_id: String(row.delivery_method_id ?? ''),
    delivery_method_label: String(row.delivery_method_label ?? ''),
    subtotal: Number(row.subtotal),
    printing_total: Number(row.printing_total ?? 0),
    discount_code: String(row.discount_code ?? ''),
    discount_amount: Number(row.discount_amount ?? 0),
    shipping_fee: Number(row.shipping_fee ?? 0),
    total: Number(row.total),
    currency: String(row.currency ?? 'LKR'),
    status: String(row.status) as OrderStatus,
    payment_status: String(row.payment_status) as Order['payment_status'],
    whatsapp_url: String(row.whatsapp_url ?? ''),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    items: itemRows.map((i) => ({
      id: String(i.id),
      order_id: String(i.order_id),
      product_id: String(i.product_id),
      variant_id: i.variant_id ? String(i.variant_id) : null,
      product_name: String(i.product_name),
      color_name: String(i.color_name),
      color_hex: String(i.color_hex),
      size: String(i.size),
      sku: String(i.sku ?? ''),
      quantity: Number(i.quantity),
      unit_price: Number(i.unit_price),
      line_total: Number(i.line_total),
      customization: i.customization_json ? JSON.parse(String(i.customization_json)) : null,
    })),
  };
}

function adminExists(): boolean {
  const row = db.prepare(`SELECT COUNT(*) as count FROM users WHERE role = 'admin'`).get() as { count: number };
  return row.count > 0;
}

function generateOrderCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(10000, 99999);
  return `FLW-${year}-${suffix}`;
}

function saveBase64Media(
  dataUrl: string,
  originalName: string,
  visibility: 'public' | 'private',
  uploadedBy: string | null,
): { id: string; url: string; filename: string } {
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('Only PNG, JPEG, or WebP images are permitted.');
  }
  const mime = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.byteLength === 0 || buffer.byteLength > 8 * 1024 * 1024) {
    throw new Error('File must be between 1 byte and 8 MB.');
  }
  // Verify actual binary magic bytes match declared image MIME type
  const isPng = buffer.byteLength >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isJpg = buffer.byteLength >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp =
    buffer.byteLength >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  if ((mime === 'image/png' && !isPng) || (mime === 'image/jpeg' && !isJpg) || (mime === 'image/webp' && !isWebp)) {
    throw new Error('Uploaded file content does not match its declared image format.');
  }
  const id = crypto.randomUUID();
  const filename = `${id}.${ext}`;
  const targetDir = visibility === 'private' ? PRIVATE_UPLOAD_DIR : PUBLIC_UPLOAD_DIR;
  const resolved = path.resolve(targetDir, filename);
  if (!resolved.startsWith(targetDir + path.sep)) {
    throw new Error('Invalid destination path.');
  }
  fs.writeFileSync(resolved, buffer);
  db.prepare(
    `INSERT INTO media_assets (id, filename, original_name, mime_type, size_bytes, visibility, uploaded_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, filename, originalName.slice(0, 120), mime, buffer.byteLength, visibility, uploadedBy, new Date().toISOString());

  return {
    id,
    filename,
    url: visibility === 'private' ? `/api/media/private/${filename}` : `/api/media/public/${filename}`,
  };
}

// ---------- Health & Optional 3D Model Availability ----------
app.get('/api/health', (_req, res) => {
  try {
    db.prepare('SELECT 1').get();
    const journalRow = db.prepare('PRAGMA journal_mode').get() as { journal_mode?: string } | undefined;
    const quickRow = db.prepare('PRAGMA quick_check(1)').get() as { quick_check?: string } | undefined;
    const integrityOk = quickRow?.quick_check === 'ok';
    res.status(integrityOk ? 200 : 503).json({
      ok: integrityOk,
      service: 'FELLOW STREETWEAR',
      database: 'sqlite-persistent',
      storage: ACTIVE_DB_INFO.storageLabel,
      usedFallbackPath: ACTIVE_DB_INFO.usedFallback,
      journalMode: journalRow?.journal_mode || 'unknown',
      integrity: quickRow?.quick_check || 'unknown',
    });
  } catch {
    res.status(503).json({ ok: false, service: 'FELLOW STREETWEAR', database: 'unavailable' });
  }
});

app.get('/api/models/status', (_req, res) => {
  const modelsDir = path.resolve(process.cwd(), 'public', 'assets', 'models');
  const distModelsDir = path.resolve(process.cwd(), 'dist', 'assets', 'models');
  const hasModel = (name: string) =>
    fs.existsSync(path.join(modelsDir, name)) || fs.existsSync(path.join(distModelsDir, name));
  res.json({
    male: hasModel('mens-tee.glb'),
    female: hasModel('womens-tee.glb'),
    paths: {
      male: '/assets/models/mens-tee.glb',
      female: '/assets/models/womens-tee.glb',
    },
    requiredMeshes: ['front', 'back', 'left_sleeve', 'right_sleeve', 'collar', 'inner_neck'],
  });
});

// ---------- Auth & First-Admin Setup ----------
app.get('/api/auth/setup-status', (_req, res) => {
  res.json({ adminExists: adminExists() });
});

app.post('/api/auth/setup-admin', authLimiter, (req, res) => {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass) {
    res.status(403).json({ error: 'Admin account is configured via server environment variables.' });
    return;
  }
  if (adminExists()) {
    res.status(409).json({ error: 'Admin account has already been set up. Please sign in.' });
    return;
  }
  const parsed = z
    .object({
      name: z.string().min(2).max(80),
      email: z.string().email().max(120),
      password: z.string().min(8).max(128),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid name, email, and password (8+ characters).' });
    return;
  }
  const email = parsed.data.email.toLowerCase().trim();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO users (id, email, name, phone, password_hash, role, status, created_at, updated_at)
     VALUES (?, ?, ?, '', ?, 'admin', 'active', ?, ?)`,
  ).run(id, email, parsed.data.name.trim(), hashPassword(parsed.data.password), now, now);

  const token = createSession(db, id);
  res.status(201).json({
    token,
    user: { id, email, name: parsed.data.name.trim(), phone: '', role: 'admin', status: 'active', created_at: now },
  });
});

app.post('/api/auth/register', authLimiter, (req, res) => {
  const parsed = z
    .object({
      name: z.string().min(2).max(80),
      email: z.string().email().max(120),
      phone: z.string().max(30).optional().default(''),
      password: z.string().min(8).max(128),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration details. Password must be at least 8 characters.' });
    return;
  }
  const email = parsed.data.email.toLowerCase().trim();
  const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO users (id, email, name, phone, password_hash, role, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'customer', 'active', ?, ?)`,
  ).run(id, email, parsed.data.name.trim(), parsed.data.phone.trim(), hashPassword(parsed.data.password), now, now);

  const token = createSession(db, id);
  res.status(201).json({
    token,
    user: {
      id,
      email,
      name: parsed.data.name.trim(),
      phone: parsed.data.phone.trim(),
      role: 'customer',
      status: 'active',
      created_at: now,
    },
  });
});

app.post('/api/auth/login', authLimiter, (req, res) => {
  const parsed = z
    .object({
      email: z.string().email(),
      password: z.string().min(1),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email and password.' });
    return;
  }
  const email = parsed.data.email.toLowerCase().trim();
  const row = db
    .prepare(`SELECT * FROM users WHERE email = ?`)
    .get(email) as (Record<string, unknown> & { password_hash: string }) | undefined;

  if (!row || !verifyPassword(parsed.data.password, row.password_hash)) {
    res.status(401).json({ error: 'Incorrect email or password.' });
    return;
  }
  if (row.status === 'blocked') {
    res.status(403).json({ error: 'This account has been suspended. Contact support.' });
    return;
  }
  const token = createSession(db, String(row.id));
  res.json({
    token,
    user: {
      id: String(row.id),
      email: String(row.email),
      name: String(row.name),
      phone: String(row.phone ?? ''),
      role: String(row.role),
      status: String(row.status),
      created_at: String(row.created_at),
    },
  });
});

app.post('/api/auth/logout', (req: AuthRequest, res) => {
  if (req.sessionToken) revokeSession(db, req.sessionToken);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req: AuthRequest, res) => {
  res.json({ user: req.user || null });
});

app.post('/api/auth/change-password', requireAuth, (req: AuthRequest, res) => {
  const parsed = z
    .object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).max(128),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'New password must be at least 8 characters.' });
    return;
  }
  const row = db.prepare(`SELECT password_hash FROM users WHERE id = ?`).get(req.user!.id) as
    | { password_hash: string }
    | undefined;
  if (!row || !verifyPassword(parsed.data.currentPassword, row.password_hash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  db.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
    hashPassword(parsed.data.newPassword),
    new Date().toISOString(),
    req.user!.id,
  );
  res.json({ ok: true });
});

app.post('/api/auth/request-reset', authLimiter, (req, res) => {
  const parsed = z.object({ email: z.string().email() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid email address.' });
    return;
  }
  const email = parsed.data.email.toLowerCase().trim();
  const user = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email) as { id: string } | undefined;
  // Always return uniform success message; issue a reset code only when email exists (demo delivery note)
  if (user) {
    const rawCode = crypto.randomBytes(16).toString('hex');
    const now = new Date();
    const expires = new Date(now.getTime() + 1000 * 60 * 30);
    db.prepare(
      `INSERT INTO password_reset_tokens (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`,
    ).run(hashToken(rawCode), user.id, expires.toISOString(), now.toISOString());
    res.json({
      ok: true,
      message: 'If that account exists, a password reset link has been generated.',
      // Note: Email SMTP is not pre-configured in this container.
      devResetNotice: 'Email delivery requires SMTP configuration in deployment. Contact support via WhatsApp if locked out.',
    });
    return;
  }
  res.json({ ok: true, message: 'If that account exists, a password reset link has been generated.' });
});

app.post('/api/auth/reset-password', authLimiter, (req, res) => {
  const parsed = z
    .object({
      token: z.string().min(10),
      newPassword: z.string().min(8).max(128),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reset token or password.' });
    return;
  }
  const tokenHash = hashToken(parsed.data.token.trim());
  const row = db
    .prepare(`SELECT * FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL`)
    .get(tokenHash) as { user_id: string; expires_at: string } | undefined;
  if (!row || new Date(row.expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'Reset token is invalid or expired.' });
    return;
  }
  const now = new Date().toISOString();
  db.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
    hashPassword(parsed.data.newPassword),
    now,
    row.user_id,
  );
  db.prepare(`UPDATE password_reset_tokens SET used_at = ? WHERE token_hash = ?`).run(now, tokenHash);
  res.json({ ok: true });
});

// ---------- Public Storefront APIs ----------
app.get('/api/store/bootstrap', (_req, res) => {
  const settings = getStoreSettings(db);
  const collections = db
    .prepare(
      `SELECT c.*,
              (SELECT COUNT(DISTINCT p.id)
               FROM products p
               LEFT JOIN product_collections pc ON pc.product_id = p.id
               WHERE p.active = 1 AND (p.collection_id = c.id OR pc.collection_id = c.id)) as product_count
       FROM collections c WHERE c.published = 1 ORDER BY c.sort_order ASC, c.name ASC`,
    )
    .all() as Array<Record<string, unknown>>;

  const productRows = db
    .prepare(
      `SELECT p.*, c.slug as collection_slug, c.name as collection_name
       FROM products p
       JOIN collections c ON c.id = p.collection_id
       WHERE p.active = 1
       ORDER BY p.featured DESC, p.best_seller DESC, p.created_at DESC`,
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    settings,
    adminExists: adminExists(),
    collections: collections.map((c) => ({ ...c, published: Boolean(c.published), product_count: Number(c.product_count) })),
    products: productRows.map(hydrateProduct),
  });
});

app.get('/api/products', (req, res) => {
  const search = String(req.query.q || '').trim().toLowerCase();
  const collection = String(req.query.collection || '').trim().toLowerCase();
  const gender = String(req.query.gender || '').trim().toLowerCase();
  const sort = String(req.query.sort || 'featured');

  const rows = db
    .prepare(
      `SELECT p.*, c.slug as collection_slug, c.name as collection_name
       FROM products p
       JOIN collections c ON c.id = p.collection_id
       WHERE p.active = 1`,
    )
    .all() as Array<Record<string, unknown>>;

  let products = rows.map(hydrateProduct);
  if (collection && collection !== 'all') {
    products = products.filter(
      (p) =>
        p.collection_slug === collection ||
        (p.collection_slugs && p.collection_slugs.includes(collection)) ||
        (collection === 'men' && p.gender === 'men') ||
        (collection === 'women' && p.gender === 'women') ||
        (collection === 'unisex' && p.gender === 'unisex'),
    );
  }
  if (gender && ['men', 'women', 'unisex'].includes(gender)) {
    products = products.filter((p) => p.gender === gender || (gender !== 'unisex' && p.gender === 'unisex' && collection === ''));
  }
  if (search) {
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(search) ||
        p.description.toLowerCase().includes(search) ||
        (p.collection_name || '').toLowerCase().includes(search) ||
        p.fit.toLowerCase().includes(search),
    );
  }
  if (sort === 'price_asc') products.sort((a, b) => getEffectiveProductPrice(a) - getEffectiveProductPrice(b));
  else if (sort === 'price_desc') products.sort((a, b) => getEffectiveProductPrice(b) - getEffectiveProductPrice(a));
  else if (sort === 'newest') products.sort((a, b) => b.created_at.localeCompare(a.created_at));
  else products.sort((a, b) => Number(b.featured) - Number(a.featured) || Number(b.best_seller) - Number(a.best_seller));

  res.json({ products });
});

app.get('/api/products/:slug', (req, res) => {
  const row = db
    .prepare(
      `SELECT p.*, c.slug as collection_slug, c.name as collection_name
       FROM products p
       JOIN collections c ON c.id = p.collection_id
       WHERE (p.slug = ? OR p.id = ?) AND p.active = 1`,
    )
    .get(req.params.slug, req.params.slug) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ product: hydrateProduct(row) });
});

app.post('/api/contact', authLimiter, (req, res) => {
  const parsed = z
    .object({
      name: z.string().min(2).max(80),
      email: z.string().email().max(120),
      phone: z.string().max(30).optional().default(''),
      subject: z.string().min(2).max(120),
      message: z.string().min(5).max(2000),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required fields.' });
    return;
  }
  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO contact_messages (id, name, email, phone, subject, message, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'New', ?)`,
  ).run(
    id,
    parsed.data.name.trim(),
    parsed.data.email.trim(),
    parsed.data.phone.trim(),
    parsed.data.subject.trim(),
    parsed.data.message.trim(),
    new Date().toISOString(),
  );
  res.status(201).json({ ok: true, id });
});

// ---------- Discounts & Order Checkout ----------
app.post('/api/discounts/validate', (req, res) => {
  const parsed = z
    .object({
      code: z.string().min(1).max(40),
      subtotal: z.number().nonnegative(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid promo code.' });
    return;
  }
  const code = parsed.data.code.trim().toUpperCase();
  const row = db.prepare(`SELECT * FROM discount_codes WHERE UPPER(code) = ?`).get(code) as
    | Record<string, unknown>
    | undefined;
  if (!row || !row.active) {
    res.status(404).json({ error: 'Promo code not found or inactive.' });
    return;
  }
  const now = Date.now();
  if (row.starts_at && new Date(String(row.starts_at)).getTime() > now) {
    res.status(400).json({ error: 'This promo code is not active yet.' });
    return;
  }
  if (row.ends_at && new Date(String(row.ends_at)).getTime() < now) {
    res.status(400).json({ error: 'This promo code has expired.' });
    return;
  }
  const minOrder = Number(row.min_order || 0);
  if (parsed.data.subtotal < minOrder) {
    res.status(400).json({ error: `Minimum order of ${minOrder} required for ${code}.` });
    return;
  }
  const amount = calculateDiscountAmount(parsed.data.subtotal, {
    type: row.type as 'percentage' | 'fixed',
    value: Number(row.value),
    min_order: minOrder,
    active: Boolean(row.active),
  });
  res.json({
    valid: true,
    code,
    type: row.type,
    value: Number(row.value),
    discountAmount: amount,
  });
});

// ---------- Saved Custom Designs & Authoritative Pricing Quote ----------

function getGuestDesignToken(req: express.Request): string {
  const raw = String(req.headers['x-guest-design-token'] || '').trim();
  return /^[a-zA-Z0-9_-]{12,80}$/.test(raw) ? raw : '';
}

function hydrateSavedDesign(row: Record<string, unknown>) {
  let layers: unknown[] = [];
  let originalUploads: string[] = [];
  try {
    layers = JSON.parse(String(row.layers_json || '[]'));
  } catch {
    layers = [];
  }
  try {
    originalUploads = JSON.parse(String(row.original_uploads_json || '[]'));
  } catch {
    originalUploads = [];
  }
  return {
    id: String(row.id),
    name: String(row.name || 'Untitled Design'),
    user_id: row.user_id ? String(row.user_id) : null,
    product_id: row.product_id ? String(row.product_id) : null,
    gender: (String(row.gender) === 'female' ? 'female' : 'male') as 'male' | 'female',
    fit: String(row.fit || 'Oversized'),
    fabric_id: String(row.fabric_id || 'standard-280'),
    print_method: String(row.print_method || 'DTG') as PrintMethod,
    color_name: String(row.color_name || 'Black'),
    color_hex: String(row.color_hex || '#0D0F14'),
    size: String(row.size || 'L'),
    layers,
    original_uploads: originalUploads,
    front_print_file: String(row.front_print_file || ''),
    back_print_file: String(row.back_print_file || ''),
    left_sleeve_file: String(row.left_sleeve_file || ''),
    right_sleeve_file: String(row.right_sleeve_file || ''),
    artwork_status: String(row.artwork_status || 'Pending Review'),
    production_notes: String(row.production_notes || ''),
    preview_snapshot: String(row.preview_snapshot || ''),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at || row.created_at),
  };
}

app.post('/api/pricing/quote', (req, res) => {
  const parsed = z
    .object({
      size: z.string().min(1).max(10),
      colorName: z.string().min(1).max(40),
      fabricId: z.string().max(60).optional(),
      printMethod: z.enum(['DTG', 'Screen Print', 'Embroidery']).optional().default('DTG'),
      layers: z.array(z.any()).max(40).default([]),
      quantity: z.number().int().min(1).max(500).default(1),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid pricing quote payload.' });
    return;
  }
  const settings = getStoreSettings(db);
  const breakdown = calculateCustomGarmentPrice({
    config: settings.pricingConfig,
    size: parsed.data.size,
    colorName: parsed.data.colorName,
    fabricId: parsed.data.fabricId,
    printMethod: parsed.data.printMethod,
    layers: parsed.data.layers as CustomLayer[],
    quantity: parsed.data.quantity,
  });
  res.json({ currency: settings.currency, breakdown });
});

app.get('/api/designs', (req: AuthRequest, res) => {
  const userId = req.user?.id || null;
  const guestToken = getGuestDesignToken(req);
  if (!userId && !guestToken) {
    res.json({ designs: [] });
    return;
  }
  const rows = (
    userId
      ? db
          .prepare(`SELECT * FROM custom_designs WHERE user_id = ? AND order_id IS NULL ORDER BY updated_at DESC, created_at DESC LIMIT 50`)
          .all(userId)
      : db
          .prepare(`SELECT * FROM custom_designs WHERE guest_token = ? AND order_id IS NULL ORDER BY updated_at DESC, created_at DESC LIMIT 50`)
          .all(guestToken)
  ) as Array<Record<string, unknown>>;
  res.json({ designs: rows.map(hydrateSavedDesign) });
});

app.post('/api/designs', uploadLimiter, (req: AuthRequest, res) => {
  const parsed = z
    .object({
      name: z.string().min(1).max(80).default('Untitled Design'),
      productId: z.string().max(80).nullable().optional(),
      gender: z.enum(['male', 'female']).default('male'),
      fit: z.string().max(40).default('Oversized'),
      fabricId: z.string().max(60).default('standard-280'),
      printMethod: z.enum(['DTG', 'Screen Print', 'Embroidery']).default('DTG'),
      colorName: z.string().min(1).max(40),
      colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
      size: z.string().min(1).max(10).default('L'),
      layers: z.array(z.any()).max(40).default([]),
      originalUploads: z.array(z.string()).max(30).default([]),
      previewSnapshot: z.string().max(400000).optional().default(''),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid design data.' });
    return;
  }
  const userId = req.user?.id || null;
  const guestToken = userId ? null : getGuestDesignToken(req) || `g_${crypto.randomBytes(16).toString('hex')}`;
  const id = `des-${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date().toISOString();

  // Save inline image data URLs in layers cleanly to private storage so DB stays lean
  const cleanLayers = parsed.data.layers.map((layer: Record<string, unknown>) => {
    if (layer && typeof layer.src === 'string' && layer.src.startsWith('data:image/') && !layer.src.startsWith('data:image/svg+xml')) {
      try {
        const saved = saveBase64Media(layer.src, String(layer.fileName || 'layer.png'), 'private', userId);
        return { ...layer, src: saved.url, originalAssetUrl: saved.url };
      } catch {
        return layer;
      }
    }
    return layer;
  });

  db.prepare(
    `INSERT INTO custom_designs (
      id, name, user_id, guest_token, order_id, product_id, gender, fit, fabric_id, print_method,
      color_name, color_hex, size, layers_json, original_uploads_json, preview_snapshot,
      artwork_status, production_notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Review', '', ?, ?)`,
  ).run(
    id,
    parsed.data.name.trim(),
    userId,
    guestToken,
    parsed.data.productId || 'custom-3d-garment',
    parsed.data.gender,
    parsed.data.fit,
    parsed.data.fabricId,
    parsed.data.printMethod,
    parsed.data.colorName,
    parsed.data.colorHex,
    parsed.data.size,
    JSON.stringify(cleanLayers),
    JSON.stringify(parsed.data.originalUploads),
    parsed.data.previewSnapshot.startsWith('data:image/') ? parsed.data.previewSnapshot : '',
    now,
    now,
  );
  const created = db.prepare(`SELECT * FROM custom_designs WHERE id = ?`).get(id) as Record<string, unknown>;
  res.status(201).json({ design: hydrateSavedDesign(created), guestToken });
});

app.put('/api/designs/:id', uploadLimiter, (req: AuthRequest, res) => {
  const userId = req.user?.id || null;
  const guestToken = getGuestDesignToken(req);
  const existing = db.prepare(`SELECT * FROM custom_designs WHERE id = ? AND order_id IS NULL`).get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Saved design not found.' });
    return;
  }
  const ownsAsUser = userId && existing.user_id && String(existing.user_id) === userId;
  const ownsAsGuest = guestToken && existing.guest_token && String(existing.guest_token) === guestToken;
  if (!ownsAsUser && !ownsAsGuest) {
    res.status(403).json({ error: 'You do not have permission to edit this design.' });
    return;
  }
  const parsed = z
    .object({
      name: z.string().min(1).max(80).optional(),
      gender: z.enum(['male', 'female']).optional(),
      fit: z.string().max(40).optional(),
      fabricId: z.string().max(60).optional(),
      printMethod: z.enum(['DTG', 'Screen Print', 'Embroidery']).optional(),
      colorName: z.string().min(1).max(40).optional(),
      colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      size: z.string().min(1).max(10).optional(),
      layers: z.array(z.any()).max(40).optional(),
      originalUploads: z.array(z.string()).max(30).optional(),
      previewSnapshot: z.string().max(400000).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update payload.' });
    return;
  }
  const d = parsed.data;
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE custom_designs SET
      name = ?, gender = ?, fit = ?, fabric_id = ?, print_method = ?,
      color_name = ?, color_hex = ?, size = ?, layers_json = ?, original_uploads_json = ?,
      preview_snapshot = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    (d.name?.trim() ?? existing.name) as string,
    (d.gender ?? existing.gender) as string,
    (d.fit ?? existing.fit) as string,
    (d.fabricId ?? existing.fabric_id) as string,
    (d.printMethod ?? existing.print_method) as string,
    (d.colorName ?? existing.color_name) as string,
    (d.colorHex ?? existing.color_hex) as string,
    (d.size ?? existing.size) as string,
    d.layers ? JSON.stringify(d.layers) : (existing.layers_json as string),
    d.originalUploads ? JSON.stringify(d.originalUploads) : (existing.original_uploads_json as string),
    d.previewSnapshot !== undefined ? d.previewSnapshot : (existing.preview_snapshot as string),
    now,
    req.params.id,
  );
  const updated = db.prepare(`SELECT * FROM custom_designs WHERE id = ?`).get(req.params.id) as Record<string, unknown>;
  res.json({ design: hydrateSavedDesign(updated) });
});

app.delete('/api/designs/:id', (req: AuthRequest, res) => {
  const userId = req.user?.id || null;
  const guestToken = getGuestDesignToken(req);
  const existing = db.prepare(`SELECT * FROM custom_designs WHERE id = ? AND order_id IS NULL`).get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Design not found.' });
    return;
  }
  const ownsAsUser = userId && existing.user_id && String(existing.user_id) === userId;
  const ownsAsGuest = guestToken && existing.guest_token && String(existing.guest_token) === guestToken;
  if (!ownsAsUser && !ownsAsGuest) {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  db.prepare(`DELETE FROM custom_designs WHERE id = ?`).run(req.params.id);
  res.json({ ok: true });
});

app.post('/api/designs/:id/duplicate', (req: AuthRequest, res) => {
  const userId = req.user?.id || null;
  const guestToken = getGuestDesignToken(req);
  const existing = db.prepare(`SELECT * FROM custom_designs WHERE id = ? AND order_id IS NULL`).get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Design not found.' });
    return;
  }
  const ownsAsUser = userId && existing.user_id && String(existing.user_id) === userId;
  const ownsAsGuest = guestToken && existing.guest_token && String(existing.guest_token) === guestToken;
  if (!ownsAsUser && !ownsAsGuest) {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  const id = `des-${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO custom_designs (
      id, name, user_id, guest_token, order_id, product_id, gender, fit, fabric_id, print_method,
      color_name, color_hex, size, layers_json, original_uploads_json, preview_snapshot,
      artwork_status, production_notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Review', '', ?, ?)`,
  ).run(
    id,
    `${String(existing.name || 'Design')} (Copy)`,
    existing.user_id as string | null,
    existing.guest_token as string | null,
    existing.product_id as string,
    existing.gender as string,
    existing.fit as string,
    existing.fabric_id as string,
    existing.print_method as string,
    existing.color_name as string,
    existing.color_hex as string,
    existing.size as string,
    existing.layers_json as string,
    existing.original_uploads_json as string,
    existing.preview_snapshot as string,
    now,
    now,
  );
  const copy = db.prepare(`SELECT * FROM custom_designs WHERE id = ?`).get(id) as Record<string, unknown>;
  res.status(201).json({ design: hydrateSavedDesign(copy) });
});

app.post('/api/orders', checkoutLimiter, (req: AuthRequest, res) => {
  const parsed = z
    .object({
      idempotencyKey: z.string().min(8).max(80).optional(),
      customerName: z.string().min(2).max(100),
      customerEmail: z.string().email().max(120).or(z.literal('')).default(''),
      customerPhone: z.string().min(7).max(30),
      addressLine: z.string().min(3).max(200),
      stateProvince: z.string().max(80).optional().default(''),
      area: z.string().max(80).optional().default(''),
      building: z.string().max(80).optional().default(''),
      apartment: z.string().max(80).optional().default(''),
      city: z.string().min(2).max(80),
      postalCode: z.string().max(20).optional().default(''),
      country: z.string().min(2).max(80).default('Sri Lanka'),
      deliveryMethodId: z.string().max(60).optional().default(''),
      notes: z.string().max(500).optional().default(''),
      discountCode: z.string().max(40).optional().default(''),
      items: z
        .array(
          z.object({
            productId: z.string().min(1),
            variantId: z.string().optional(),
            colorName: z.string().min(1).max(40),
            colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
            size: z.string().min(1).max(10),
            quantity: z.number().int().min(1).max(100),
            customization: z
              .object({
                designId: z.string().optional(),
                designName: z.string().max(80).optional(),
                gender: z.enum(['male', 'female']).default('male'),
                fit: z.string().max(40).default('Oversized'),
                fabricId: z.string().max(60).optional().default('standard-280'),
                fabricLabel: z.string().max(80).optional(),
                printMethod: z.enum(['DTG', 'Screen Print', 'Embroidery']).optional().default('DTG'),
                layers: z.array(z.any()).max(40).default([]),
                frontPrintUrl: z.string().max(5000000).optional(),
                backPrintUrl: z.string().max(5000000).optional(),
                leftSleeveUrl: z.string().max(5000000).optional(),
                rightSleeveUrl: z.string().max(5000000).optional(),
                originalUploads: z.array(z.string()).max(30).optional(),
                summary: z.string().max(500).default(''),
              })
              .optional(),
          }),
        )
        .min(1)
        .max(30),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all delivery fields and check your bag.' });
    return;
  }

  // Duplicate-order protection (safe on double-tap / slow mobile networks)
  if (parsed.data.idempotencyKey) {
    const existingOrder = db
      .prepare(`SELECT * FROM orders WHERE idempotency_key = ?`)
      .get(parsed.data.idempotencyKey) as Record<string, unknown> | undefined;
    if (existingOrder) {
      res.status(200).json({ order: hydrateOrder(existingOrder), deduplicated: true });
      return;
    }
  }

  const settings = getStoreSettings(db);
  if (!settings.storeAvailable) {
    res.status(503).json({ error: 'Store is temporarily paused. Please contact us on WhatsApp.' });
    return;
  }

  const now = new Date().toISOString();
  const orderId = crypto.randomUUID();
  const orderCode = generateOrderCode();

  try {
    db.exec('BEGIN IMMEDIATE');

    let subtotal = 0;
    let printingTotal = 0;
    const priceSnapshots: Array<Record<string, unknown>> = [];
    const pendingStockMovements: Array<{
      id: string;
      variantId: string;
      delta: number;
      previousStock: number;
      newStock: number;
      reason: string;
    }> = [];
    const pendingCustomDesigns: Array<{
      designId: string;
      name: string;
      productId: string;
      gender: string;
      fit: string;
      fabricId: string;
      printMethod: string;
      colorName: string;
      colorHex: string;
      size: string;
      layersJson: string;
      frontFile: string;
      backFile: string;
      leftFile: string;
      rightFile: string;
      originalUploadsJson: string;
    }> = [];
    const preparedItems: Array<{
      id: string;
      productId: string;
      variantId: string | null;
      productName: string;
      designName?: string;
      colorName: string;
      colorHex: string;
      size: string;
      sku: string;
      quantity: number;
      unitPrice: number;
      printingCharge: number;
      lineTotal: number;
      customizationJson: string | null;
      customSummary?: string;
      hasFrontArtwork?: boolean;
      hasBackArtwork?: boolean;
      hasSleeveArtwork?: boolean;
    }> = [];

    for (const item of parsed.data.items) {
      let unitPrice = settings.pricingConfig.baseCustomPrice;
      let printingCharge = 0;
      let productName = 'FELLOW Custom 3D Garment';
      let sku = `FLW-CSTM-${item.size}`;
      let variantId: string | null = null;

      if (item.productId === 'custom-3d-garment' || item.productId === 'custom-studio-tee') {
        if (
          settings.pricingConfig.enabledSizes.length > 0 &&
          !settings.pricingConfig.enabledSizes.includes(item.size)
        ) {
          throw new Error(`Size ${item.size} is currently unavailable for custom orders.`);
        }
        const breakdown = calculateCustomGarmentPrice({
          config: settings.pricingConfig,
          size: item.size,
          colorName: item.colorName,
          fabricId: item.customization?.fabricId,
          printMethod: item.customization?.printMethod || 'DTG',
          layers: (item.customization?.layers || []) as CustomLayer[],
          quantity: item.quantity,
        });
        // Store effective unit price after any quantity tier discount for clean line math
        unitPrice = Math.round(breakdown.netSubtotal / item.quantity);
        printingCharge = breakdown.unitPrintingTotal;
        productName = item.customization?.designName
          ? `Custom Tee — ${item.customization.designName}`
          : 'FELLOW Custom 3D Garment';
        priceSnapshots.push({
          productId: item.productId,
          size: item.size,
          colorName: item.colorName,
          quantity: item.quantity,
          breakdown,
        });
      } else {
        const prodRow = db
          .prepare(`SELECT * FROM products WHERE id = ? AND active = 1`)
          .get(item.productId) as Record<string, unknown> | undefined;
        if (!prodRow) {
          throw new Error(`Product no longer available.`);
        }
        productName = String(prodRow.name);

        if (item.variantId) {
          const varRow = db
            .prepare(`SELECT * FROM product_variants WHERE id = ? AND product_id = ?`)
            .get(item.variantId, item.productId) as Record<string, unknown> | undefined;
          if (!varRow || !varRow.available) {
            throw new Error(`Selected variant for ${productName} is unavailable.`);
          }
          const stock = Number(varRow.stock);
          if (stock < item.quantity) {
            throw new Error(`Only ${stock} unit(s) left for ${productName} (${varRow.color_name} / ${varRow.size}).`);
          }
          variantId = String(varRow.id);
          sku = String(varRow.sku);
          unitPrice = getEffectiveProductPrice(
            {
              base_price: Number(prodRow.base_price),
              discount_price: prodRow.discount_price !== null ? Number(prodRow.discount_price) : null,
            },
            { price_override: varRow.price_override !== null ? Number(varRow.price_override) : null },
          );
          if (item.customization) {
            unitPrice += 900; // Custom print add-on fee on existing catalog garment
          }
          // Atomically reserve stock; defer stock_movements insert until after orders row exists
          db.prepare(`UPDATE product_variants SET stock = stock - ? WHERE id = ?`).run(item.quantity, variantId);
          pendingStockMovements.push({
            id: crypto.randomUUID(),
            variantId,
            delta: -item.quantity,
            previousStock: stock,
            newStock: stock - item.quantity,
            reason: `Order ${orderCode}`,
          });
        } else {
          unitPrice = getEffectiveProductPrice({
            base_price: Number(prodRow.base_price),
            discount_price: prodRow.discount_price !== null ? Number(prodRow.discount_price) : null,
          });
        }
      }

      // Persist high-res print exports privately if provided
      let savedCustomization = item.customization ? { ...item.customization } : null;
      if (savedCustomization) {
        const designId = crypto.randomUUID();
        let frontFile = '';
        let backFile = '';
        let leftFile = '';
        let rightFile = '';

        if (savedCustomization.frontPrintUrl?.startsWith('data:image/')) {
          frontFile = saveBase64Media(savedCustomization.frontPrintUrl, `${orderCode}-front.png`, 'private', req.user?.id || null).url;
          savedCustomization.frontPrintUrl = frontFile;
        } else if (savedCustomization.frontPrintUrl) {
          frontFile = savedCustomization.frontPrintUrl;
        }
        if (savedCustomization.backPrintUrl?.startsWith('data:image/')) {
          backFile = saveBase64Media(savedCustomization.backPrintUrl, `${orderCode}-back.png`, 'private', req.user?.id || null).url;
          savedCustomization.backPrintUrl = backFile;
        } else if (savedCustomization.backPrintUrl) {
          backFile = savedCustomization.backPrintUrl;
        }
        if (savedCustomization.leftSleeveUrl?.startsWith('data:image/')) {
          leftFile = saveBase64Media(savedCustomization.leftSleeveUrl, `${orderCode}-left-sleeve.png`, 'private', req.user?.id || null).url;
          savedCustomization.leftSleeveUrl = leftFile;
        } else if (savedCustomization.leftSleeveUrl) {
          leftFile = savedCustomization.leftSleeveUrl;
        }
        if (savedCustomization.rightSleeveUrl?.startsWith('data:image/')) {
          rightFile = saveBase64Media(savedCustomization.rightSleeveUrl, `${orderCode}-right-sleeve.png`, 'private', req.user?.id || null).url;
          savedCustomization.rightSleeveUrl = rightFile;
        } else if (savedCustomization.rightSleeveUrl) {
          rightFile = savedCustomization.rightSleeveUrl;
        }

        // Strip raw base64 blobs from layers_json when already uploaded
        const cleanLayers = (savedCustomization.layers || []).map((layer) => {
          if (layer && typeof layer === 'object' && typeof layer.src === 'string' && layer.src.startsWith('data:image/')) {
            const uploaded = saveBase64Media(layer.src, String(layer.fileName || 'artwork.png'), 'private', req.user?.id || null);
            return { ...layer, src: uploaded.url, originalAssetUrl: uploaded.url };
          }
          return layer;
        });
        savedCustomization.layers = cleanLayers;

        pendingCustomDesigns.push({
          designId,
          name: savedCustomization.designName || productName,
          productId: item.productId,
          gender: savedCustomization.gender,
          fit: savedCustomization.fit,
          fabricId: savedCustomization.fabricId || 'standard-280',
          printMethod: savedCustomization.printMethod || 'DTG',
          colorName: item.colorName,
          colorHex: item.colorHex,
          size: item.size,
          layersJson: JSON.stringify(cleanLayers),
          frontFile,
          backFile,
          leftFile,
          rightFile,
          originalUploadsJson: JSON.stringify(savedCustomization.originalUploads || []),
        });
      }

      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;
      printingTotal += printingCharge * item.quantity;
      const visibleCustomLayers = (savedCustomization?.layers || []).filter((l) => l?.visible !== false);
      preparedItems.push({
        id: crypto.randomUUID(),
        productId: item.productId,
        variantId,
        productName,
        designName: savedCustomization?.designName,
        colorName: item.colorName,
        colorHex: item.colorHex,
        size: item.size,
        sku,
        quantity: item.quantity,
        unitPrice,
        printingCharge,
        lineTotal,
        customizationJson: savedCustomization ? JSON.stringify(savedCustomization) : null,
        customSummary: savedCustomization?.summary,
        hasFrontArtwork: Boolean(savedCustomization?.frontPrintUrl || visibleCustomLayers.some((l) => l.side === 'front')),
        hasBackArtwork: Boolean(savedCustomization?.backPrintUrl || visibleCustomLayers.some((l) => l.side === 'back')),
        hasSleeveArtwork: Boolean(
          savedCustomization?.leftSleeveUrl ||
            savedCustomization?.rightSleeveUrl ||
            visibleCustomLayers.some((l) => l.side === 'left_sleeve' || l.side === 'right_sleeve'),
        ),
      });
    }

    // Apply promo code server-side
    let discountCode = '';
    let discountAmount = 0;
    if (parsed.data.discountCode.trim()) {
      const code = parsed.data.discountCode.trim().toUpperCase();
      const dRow = db.prepare(`SELECT * FROM discount_codes WHERE UPPER(code) = ?`).get(code) as
        | Record<string, unknown>
        | undefined;
      if (dRow && dRow.active) {
        const nowMs = Date.now();
        const notStarted = dRow.starts_at && new Date(String(dRow.starts_at)).getTime() > nowMs;
        const expired = dRow.ends_at && new Date(String(dRow.ends_at)).getTime() < nowMs;
        if (!notStarted && !expired) {
          discountAmount = calculateDiscountAmount(subtotal, {
            type: dRow.type as 'percentage' | 'fixed',
            value: Number(dRow.value),
            min_order: Number(dRow.min_order || 0),
            active: true,
          });
          if (discountAmount > 0) {
            discountCode = code;
            db.prepare(`UPDATE discount_codes SET usage_count = usage_count + 1 WHERE id = ?`).run(String(dRow.id));
          }
        }
      }
    }

    const selectedMethod =
      settings.pricingConfig.deliveryMethods.find(
        (m) => m.active && m.id === parsed.data.deliveryMethodId,
      ) || settings.pricingConfig.deliveryMethods.find((m) => m.active) || null;

    const shippingFee = calculateDeliveryMethodFee(
      Math.max(0, subtotal - discountAmount),
      selectedMethod,
      settings.shippingFee,
      settings.freeShippingThreshold,
    );
    const total = Math.max(0, subtotal - discountAmount) + shippingFee;

    const whatsappUrl = buildWhatsAppOrderUrl(
      {
        orderCode,
        customerName: parsed.data.customerName.trim(),
        customerPhone: parsed.data.customerPhone.trim(),
        addressLine: parsed.data.addressLine.trim(),
        stateProvince: parsed.data.stateProvince.trim(),
        area: parsed.data.area.trim(),
        building: parsed.data.building.trim(),
        apartment: parsed.data.apartment.trim(),
        city: parsed.data.city.trim(),
        country: parsed.data.country.trim(),
        deliveryMethodLabel: selectedMethod?.label,
        notes: parsed.data.notes.trim(),
        currency: settings.currency,
        subtotal,
        printingTotal,
        discountCode,
        discountAmount,
        shippingFee,
        total,
        items: preparedItems.map((i) => ({
          productName: i.productName,
          designName: i.designName,
          colorName: i.colorName,
          size: i.size,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          printingCharge: i.printingCharge,
          customSummary: i.customSummary,
          hasFrontArtwork: i.hasFrontArtwork,
          hasBackArtwork: i.hasBackArtwork,
          hasSleeveArtwork: i.hasSleeveArtwork,
        })),
      },
      settings.whatsappNumber,
    );

    db.prepare(
      `INSERT INTO orders (
        id, order_code, user_id, customer_name, customer_email, customer_phone,
        address_line, state_province, area, building, apartment, city, postal_code, country, notes,
        delivery_method_id, delivery_method_label, subtotal, printing_total, discount_code,
        discount_amount, shipping_fee, total, currency, status, payment_status,
        whatsapp_url, idempotency_key, pricing_snapshot_json, inventory_restored, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Confirmation', 'Unpaid', ?, ?, ?, 0, ?, ?)`,
    ).run(
      orderId,
      orderCode,
      req.user?.id || null,
      parsed.data.customerName.trim(),
      parsed.data.customerEmail.toLowerCase().trim(),
      parsed.data.customerPhone.trim(),
      parsed.data.addressLine.trim(),
      parsed.data.stateProvince.trim(),
      parsed.data.area.trim(),
      parsed.data.building.trim(),
      parsed.data.apartment.trim(),
      parsed.data.city.trim(),
      parsed.data.postalCode.trim(),
      parsed.data.country.trim(),
      parsed.data.notes.trim(),
      selectedMethod?.id || '',
      selectedMethod?.label || '',
      subtotal,
      printingTotal,
      discountCode,
      discountAmount,
      shippingFee,
      total,
      settings.currency,
      whatsappUrl,
      parsed.data.idempotencyKey || null,
      JSON.stringify({ currency: settings.currency, items: priceSnapshots, delivery: selectedMethod }),
      now,
      now,
    );

    const insertItem = db.prepare(
      `INSERT INTO order_items (
        id, order_id, product_id, variant_id, product_name, color_name, color_hex,
        size, sku, quantity, unit_price, line_total, customization_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const item of preparedItems) {
      insertItem.run(
        item.id,
        orderId,
        item.productId,
        item.variantId,
        item.productName,
        item.colorName,
        item.colorHex,
        item.size,
        item.sku,
        item.quantity,
        item.unitPrice,
        item.lineTotal,
        item.customizationJson,
      );
    }

    const insertMovement = db.prepare(
      `INSERT INTO stock_movements (id, variant_id, delta, previous_stock, new_stock, reason, order_id, admin_user_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
    );
    for (const mv of pendingStockMovements) {
      insertMovement.run(mv.id, mv.variantId, mv.delta, mv.previousStock, mv.newStock, mv.reason, orderId, now);
    }

    const insertDesign = db.prepare(
      `INSERT INTO custom_designs (
        id, name, user_id, order_id, product_id, gender, fit, fabric_id, print_method,
        color_name, color_hex, size, layers_json, front_print_file, back_print_file,
        left_sleeve_file, right_sleeve_file, original_uploads_json, artwork_status,
        production_notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Review', '', ?, ?)`,
    );
    for (const cd of pendingCustomDesigns) {
      insertDesign.run(
        cd.designId,
        cd.name,
        req.user?.id || null,
        orderId,
        cd.productId,
        cd.gender,
        cd.fit,
        cd.fabricId,
        cd.printMethod,
        cd.colorName,
        cd.colorHex,
        cd.size,
        cd.layersJson,
        cd.frontFile,
        cd.backFile,
        cd.leftFile,
        cd.rightFile,
        cd.originalUploadsJson,
        now,
        now,
      );
    }

    db.exec('COMMIT');

    const created = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(orderId) as Record<string, unknown>;
    res.status(201).json({ order: hydrateOrder(created) });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback failure
    }
    const msg = err instanceof Error ? err.message : 'Unable to create order.';
    res.status(400).json({ error: msg });
  }
});

// Public Order Tracking (requires exact order_code + email or phone match)
app.post('/api/orders/track', authLimiter, (req, res) => {
  const parsed = z
    .object({
      orderCode: z.string().min(4).max(40),
      contact: z.string().min(4).max(120),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter your Order ID and email or phone number.' });
    return;
  }
  const code = parsed.data.orderCode.trim().toUpperCase();
  const contact = parsed.data.contact.trim().toLowerCase();
  const row = db
    .prepare(`SELECT * FROM orders WHERE UPPER(order_code) = ?`)
    .get(code) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Order not found. Double-check your Order ID.' });
    return;
  }
  const emailMatch = String(row.customer_email).toLowerCase() === contact;
  const phoneDigits = String(row.customer_phone).replace(/\D/g, '');
  const contactDigits = contact.replace(/\D/g, '');
  const phoneMatch = contactDigits.length >= 7 && phoneDigits.endsWith(contactDigits.slice(-7));

  if (!emailMatch && !phoneMatch) {
    res.status(403).json({ error: 'Order contact details do not match our records.' });
    return;
  }
  res.json({ order: hydrateOrder(row) });
});

// ---------- Customer Account APIs ----------
app.put('/api/account/profile', requireAuth, (req: AuthRequest, res) => {
  const parsed = z
    .object({
      name: z.string().min(2).max(80),
      phone: z.string().max(30).optional().default(''),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid name and phone number.' });
    return;
  }
  const now = new Date().toISOString();
  db.prepare(`UPDATE users SET name = ?, phone = ?, updated_at = ? WHERE id = ?`).run(
    parsed.data.name.trim(),
    parsed.data.phone.trim(),
    now,
    req.user!.id,
  );
  res.json({ user: { ...req.user!, name: parsed.data.name.trim(), phone: parsed.data.phone.trim() } });
});

app.get('/api/account/addresses', requireAuth, (req: AuthRequest, res) => {
  const rows = db
    .prepare(`SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC`)
    .all(req.user!.id) as Array<Record<string, unknown>>;
  res.json({ addresses: rows.map((r) => ({ ...r, is_default: Boolean(r.is_default) })) });
});

app.post('/api/account/addresses', requireAuth, (req: AuthRequest, res) => {
  const parsed = z
    .object({
      label: z.string().min(1).max(40).default('Home'),
      recipient_name: z.string().min(2).max(100),
      phone: z.string().min(7).max(30),
      address_line: z.string().min(4).max(200),
      city: z.string().min(2).max(80),
      postal_code: z.string().max(20).optional().default(''),
      country: z.string().min(2).max(80).default('Sri Lanka'),
      is_default: z.boolean().optional().default(false),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Complete all required address fields.' });
    return;
  }
  const id = crypto.randomUUID();
  if (parsed.data.is_default) {
    db.prepare(`UPDATE addresses SET is_default = 0 WHERE user_id = ?`).run(req.user!.id);
  }
  db.prepare(
    `INSERT INTO addresses (id, user_id, label, recipient_name, phone, address_line, city, postal_code, country, is_default, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    req.user!.id,
    parsed.data.label.trim(),
    parsed.data.recipient_name.trim(),
    parsed.data.phone.trim(),
    parsed.data.address_line.trim(),
    parsed.data.city.trim(),
    parsed.data.postal_code.trim(),
    parsed.data.country.trim(),
    parsed.data.is_default ? 1 : 0,
    new Date().toISOString(),
  );
  res.status(201).json({ id, ...parsed.data });
});

app.delete('/api/account/addresses/:id', requireAuth, (req: AuthRequest, res) => {
  db.prepare(`DELETE FROM addresses WHERE id = ? AND user_id = ?`).run(req.params.id, req.user!.id);
  res.json({ ok: true });
});

app.get('/api/account/wishlist', requireAuth, (req: AuthRequest, res) => {
  const rows = db
    .prepare(`SELECT product_id FROM wishlist_items WHERE user_id = ?`)
    .all(req.user!.id) as Array<{ product_id: string }>;
  res.json({ productIds: rows.map((r) => r.product_id) });
});

app.post('/api/account/wishlist/toggle', requireAuth, (req: AuthRequest, res) => {
  const parsed = z.object({ productId: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product.' });
    return;
  }
  const exists = db
    .prepare(`SELECT 1 FROM wishlist_items WHERE user_id = ? AND product_id = ?`)
    .get(req.user!.id, parsed.data.productId);
  if (exists) {
    db.prepare(`DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?`).run(
      req.user!.id,
      parsed.data.productId,
    );
    res.json({ saved: false });
  } else {
    const productExists = db.prepare(`SELECT 1 FROM products WHERE id = ?`).get(parsed.data.productId);
    if (!productExists) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    db.prepare(`INSERT OR IGNORE INTO wishlist_items (user_id, product_id, created_at) VALUES (?, ?, ?)`).run(
      req.user!.id,
      parsed.data.productId,
      new Date().toISOString(),
    );
    res.json({ saved: true });
  }
});

app.get('/api/account/orders', requireAuth, (req: AuthRequest, res) => {
  const rows = db
    .prepare(`SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = ? ORDER BY created_at DESC LIMIT 50`)
    .all(req.user!.id, req.user!.email.toLowerCase()) as Array<Record<string, unknown>>;
  res.json({ orders: rows.map(hydrateOrder) });
});

// ---------- Media Upload & Serving ----------
app.post('/api/media/upload', uploadLimiter, (req: AuthRequest, res) => {
  const parsed = z
    .object({
      dataUrl: z.string().min(20).max(11_000_000),
      originalName: z.string().min(1).max(120).default('upload.png'),
      visibility: z.enum(['public', 'private']).default('private'),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid image upload payload.' });
    return;
  }
  // Public media uploads strictly require admin/staff role
  if (parsed.data.visibility === 'public' && (!req.user || !['admin', 'staff'].includes(req.user.role))) {
    res.status(403).json({ error: 'Admin access required for public store media uploads.' });
    return;
  }
  try {
    const saved = saveBase64Media(
      parsed.data.dataUrl,
      parsed.data.originalName,
      parsed.data.visibility,
      req.user?.id || null,
    );
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
  }
});

app.get('/api/media/public/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const resolved = path.resolve(PUBLIC_UPLOAD_DIR, safeName);
  if (!resolved.startsWith(PUBLIC_UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Asset not found.' });
    return;
  }
  res.sendFile(resolved);
});

app.get('/api/media/private/:filename', requireRole(['admin', 'staff']), (req, res) => {
  const safeName = path.basename(req.params.filename);
  const resolved = path.resolve(PRIVATE_UPLOAD_DIR, safeName);
  if (!resolved.startsWith(PRIVATE_UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Private artwork file not found.' });
    return;
  }
  res.sendFile(resolved);
});

// ---------- Free Local Studio Tools (Zero Paid APIs / Generative AI Disabled) ----------
const aiLimiter = createRateLimiter(20, 60_000);

app.get('/api/ai/status', (_req, res) => {
  res.json({
    configured: false,
    enabled: false,
    mode: 'free-local',
    model: 'none',
    generativeAiAvailable: false,
    localToolsAvailable: true,
    languages: ['sinhala', 'singlish', 'english'],
    defaultStyle: 'natural',
    styles: [],
    message:
      '100% Free Mode active. Paid generative AI APIs are disabled. Use the browser-based Canvas Photo Editor and local placement assistant with zero API charges.',
  });
});

// Deterministic local placement parser (Sinhala, Singlish, English) — zero external API calls.
app.post('/api/studio/parse-placement', aiLimiter, (req, res) => {
  const parsed = z
    .object({
      prompt: z.string().trim().min(2).max(600),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a placement instruction (2–600 characters).' });
    return;
  }
  const intent = parseInstructionFallback(parsed.data.prompt, 'natural');
  res.json({
    mode: 'local_rules',
    generativeAiUsed: false,
    intent,
  });
});

// Honest endpoint: generative AI editing is unavailable in Free Mode (never fakes edits).
app.post('/api/ai/edit-image', aiLimiter, (req: AuthRequest, res) => {
  const parsed = z
    .object({
      dataUrl: z.string().min(20).max(14_000_000).optional(),
      originalName: z.string().max(120).default('studio-photo.png'),
      originalAssetUrl: z.string().max(500).optional(),
    })
    .safeParse(req.body);

  let originalUrl =
    parsed.success && parsed.data.originalAssetUrl?.startsWith('/api/media/private/')
      ? parsed.data.originalAssetUrl
      : '';

  if (!originalUrl && parsed.success && parsed.data.dataUrl) {
    try {
      originalUrl = saveBase64Media(
        parsed.data.dataUrl,
        `orig-${parsed.data.originalName}`,
        'private',
        req.user?.id || null,
      ).url;
    } catch {
      originalUrl = '';
    }
  }

  res.status(501).json({
    code: 'GENERATIVE_AI_DISABLED',
    generativeAiAvailable: false,
    originalUrl,
    error:
      'Generative AI editing is unavailable in 100% Free Mode (no paid Gemini API or billing is connected). Use the free browser-based Photo Editor (crop, resize, rotate, flip, brightness, contrast, saturation, filters, text overlay, PNG/JPEG export) instead.',
  });
});

app.post('/api/ai/edits/:id/status', (req: AuthRequest, res) => {
  const parsed = z.object({ status: z.enum(['accepted', 'rejected']), designId: z.string().optional() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  const row = db.prepare(`SELECT * FROM ai_edits WHERE id = ?`).get(req.params.id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'AI edit record not found.' });
    return;
  }
  const guestToken = String(req.headers['x-guest-design-token'] || '').trim();
  const isOwner =
    (req.user && (req.user.role === 'admin' || req.user.role === 'staff' || row.user_id === req.user.id)) ||
    (guestToken && row.guest_token === guestToken);
  if (!isOwner && row.user_id) {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  db.prepare(`UPDATE ai_edits SET status = ?, design_id = COALESCE(?, design_id) WHERE id = ?`).run(
    parsed.data.status,
    parsed.data.designId || null,
    req.params.id,
  );
  res.json({ ok: true });
});

// ---------- Admin Protected APIs ----------
const adminOnly = requireRole(['admin', 'staff']);

app.get('/api/admin/overview', adminOnly, (_req, res) => {
  const todayPrefix = new Date().toISOString().slice(0, 10);
  const totalOrders = Number((db.prepare(`SELECT COUNT(*) as c FROM orders`).get() as { c: number }).c);
  const todayOrders = Number(
    (db.prepare(`SELECT COUNT(*) as c FROM orders WHERE created_at LIKE ?`).get(`${todayPrefix}%`) as { c: number }).c,
  );
  const pendingOrders = Number(
    (db.prepare(`SELECT COUNT(*) as c FROM orders WHERE status = 'Pending Confirmation'`).get() as { c: number }).c,
  );
  const confirmedOrders = Number(
    (db.prepare(`SELECT COUNT(*) as c FROM orders WHERE status = 'Confirmed'`).get() as { c: number }).c,
  );
  const processingOrders = Number(
    (
      db
        .prepare(`SELECT COUNT(*) as c FROM orders WHERE status IN ('Processing', 'Printing', 'Ready for Dispatch', 'Shipped')`)
        .get() as { c: number }
    ).c,
  );
  const deliveredOrders = Number(
    (db.prepare(`SELECT COUNT(*) as c FROM orders WHERE status = 'Delivered'`).get() as { c: number }).c,
  );
  const cancelledOrders = Number(
    (db.prepare(`SELECT COUNT(*) as c FROM orders WHERE status = 'Cancelled'`).get() as { c: number }).c,
  );
  const totalProducts = Number((db.prepare(`SELECT COUNT(*) as c FROM products`).get() as { c: number }).c);
  const lowStockVariants = Number(
    (db.prepare(`SELECT COUNT(*) as c FROM product_variants WHERE stock > 0 AND stock <= low_stock_threshold`).get() as { c: number }).c,
  );
  const outOfStockVariants = Number(
    (db.prepare(`SELECT COUNT(*) as c FROM product_variants WHERE stock <= 0`).get() as { c: number }).c,
  );
  const totalCustomers = Number(
    (db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'customer'`).get() as { c: number }).c,
  );
  const confirmedSales = Number(
    (
      db
        .prepare(
          `SELECT COALESCE(SUM(total), 0) as s FROM orders WHERE status IN ('Confirmed', 'Processing', 'Printing', 'Ready for Dispatch', 'Shipped', 'Delivered')`,
        )
        .get() as { s: number }
    ).s,
  );
  const pendingEnquiryValue = Number(
    (db.prepare(`SELECT COALESCE(SUM(total), 0) as s FROM orders WHERE status = 'Pending Confirmation'`).get() as { s: number }).s,
  );

  res.json({
    stats: {
      totalOrders,
      todayOrders,
      pendingOrders,
      confirmedOrders,
      processingOrders,
      deliveredOrders,
      cancelledOrders,
      totalProducts,
      lowStockVariants,
      outOfStockVariants,
      totalCustomers,
      confirmedSales,
      pendingEnquiryValue,
    },
  });
});

// Admin Products CRUD
app.get('/api/admin/products', adminOnly, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT p.*, c.slug as collection_slug, c.name as collection_name
       FROM products p LEFT JOIN collections c ON c.id = p.collection_id
       ORDER BY p.created_at DESC`,
    )
    .all() as Array<Record<string, unknown>>;
  res.json({ products: rows.map(hydrateProduct) });
});

app.post('/api/admin/products', adminOnly, (req, res) => {
  const parsed = z
    .object({
      name: z.string().min(2).max(120),
      description: z.string().max(2000).default(''),
      base_price: z.number().positive(),
      discount_price: z.number().positive().nullable().optional(),
      sku_prefix: z.string().min(2).max(16),
      collection_id: z.string().min(1),
      collection_ids: z.array(z.string().min(1)).optional(),
      gender: z.enum(['men', 'women', 'unisex']),
      fit: z.string().min(1).max(60).default('Oversized'),
      fabric_spec: z.string().max(160).default('280 GSM Heavyweight Combed Cotton'),
      motif_key: z.string().max(40).default('fellow-original'),
      main_image: z.string().max(500).default(''),
      front_image: z.string().max(500).default(''),
      back_image: z.string().max(500).default(''),
      video_url: z.string().max(500).default(''),
      customizer_enabled: z.boolean().default(true),
      active: z.boolean().default(true),
      featured: z.boolean().default(false),
      best_seller: z.boolean().default(false),
      new_arrival: z.boolean().default(true),
      colors: z
        .array(
          z.object({
            name: z.string().min(1).max(40),
            hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
          }),
        )
        .default([{ name: 'Black', hex: '#0D0F14' }]),
      sizes: z.array(z.string().min(1).max(10)).default(['S', 'M', 'L', 'XL']),
      initial_stock: z.number().int().min(0).default(10),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product fields.' });
    return;
  }
  const d = parsed.data;
  const candidateCols = Array.from(
    new Set([d.collection_id, ...(d.collection_ids || [])].filter(Boolean)),
  );
  const existsColStmt = db.prepare(`SELECT id FROM collections WHERE id = ?`);
  const validColIds = candidateCols.filter((cid) => Boolean(existsColStmt.get(cid)));
  if (validColIds.length === 0) {
    res.status(400).json({ error: 'Selected collection does not exist.' });
    return;
  }
  const primaryCollectionId = validColIds[0];

  const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
  const slugBase = sanitizeSlug(d.name) || id;
  const slugExists = db.prepare(`SELECT 1 FROM products WHERE slug = ?`).get(slugBase);
  const slug = slugExists ? `${slugBase}-${id.slice(-4)}` : slugBase;
  const now = new Date().toISOString();
  const safeMain = d.main_image && isSafeMediaUrl(d.main_image) ? d.main_image : '';
  const safeFront = d.front_image && isSafeMediaUrl(d.front_image) ? d.front_image : safeMain;
  const safeBack = d.back_image && isSafeMediaUrl(d.back_image) ? d.back_image : safeMain;
  const safeVideo = d.video_url && isSafeMediaUrl(d.video_url) ? d.video_url : '';

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `INSERT INTO products (
        id, slug, name, description, base_price, discount_price, sku_prefix, collection_id,
        gender, fit, fabric_spec, motif_key, main_image, front_image, back_image, side_image, video_url,
        gallery_json, customizer_enabled, active, featured, best_seller, new_arrival, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, '[]', ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      slug,
      d.name.trim(),
      d.description.trim(),
      d.base_price,
      d.discount_price ?? null,
      d.sku_prefix.trim().toUpperCase(),
      primaryCollectionId,
      d.gender,
      d.fit,
      d.fabric_spec,
      d.motif_key,
      safeMain,
      safeFront,
      safeBack,
      safeVideo,
      d.customizer_enabled ? 1 : 0,
      d.active ? 1 : 0,
      d.featured ? 1 : 0,
      d.best_seller ? 1 : 0,
      d.new_arrival ? 1 : 0,
      now,
      now,
    );

    syncProductCollections(id, primaryCollectionId, validColIds);

    const insertVar = db.prepare(
      `INSERT INTO product_variants (
        id, product_id, color_name, color_hex, size, sku, price_override, stock, low_stock_threshold, color_image_front, color_image_back, available
      ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, 5, '', '', 1)`,
    );
    d.colors.forEach((c, ci) => {
      d.sizes.forEach((s, si) => {
        const sku = `${generateSku(d.sku_prefix, c.name, s)}-${id.slice(-3).toUpperCase()}${ci}${si}`;
        insertVar.run(`var-${crypto.randomUUID().slice(0, 8)}`, id, c.name, c.hex, s, sku, d.initial_stock);
      });
    });

    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create product.' });
    return;
  }

  const row = db
    .prepare(`SELECT p.*, c.slug as collection_slug, c.name as collection_name FROM products p LEFT JOIN collections c ON c.id = p.collection_id WHERE p.id = ?`)
    .get(id) as Record<string, unknown>;
  res.status(201).json({ product: hydrateProduct(row) });
});

app.put('/api/admin/products/:id', adminOnly, (req, res) => {
  const existing = db.prepare(`SELECT * FROM products WHERE id = ?`).get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const parsed = z
    .object({
      name: z.string().min(2).max(120).optional(),
      description: z.string().max(2000).optional(),
      base_price: z.number().positive().optional(),
      discount_price: z.number().positive().nullable().optional(),
      collection_id: z.string().optional(),
      collection_ids: z.array(z.string().min(1)).optional(),
      gender: z.enum(['men', 'women', 'unisex']).optional(),
      fit: z.string().max(60).optional(),
      fabric_spec: z.string().max(160).optional(),
      motif_key: z.string().max(40).optional(),
      main_image: z.string().max(500).optional(),
      front_image: z.string().max(500).optional(),
      back_image: z.string().max(500).optional(),
      video_url: z.string().max(500).optional(),
      customizer_enabled: z.boolean().optional(),
      active: z.boolean().optional(),
      featured: z.boolean().optional(),
      best_seller: z.boolean().optional(),
      new_arrival: z.boolean().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product update.' });
    return;
  }
  const d = parsed.data;
  const now = new Date().toISOString();
  const existsColStmt = db.prepare(`SELECT id FROM collections WHERE id = ?`);
  const requestedCols = Array.from(
    new Set(
      [
        ...(d.collection_id ? [d.collection_id] : []),
        ...(d.collection_ids || []),
      ].filter(Boolean),
    ),
  );
  const validRequestedCols = requestedCols.filter((cid) => Boolean(existsColStmt.get(cid)));
  if ((d.collection_id !== undefined || d.collection_ids !== undefined) && validRequestedCols.length === 0) {
    res.status(400).json({ error: 'Selected collection does not exist.' });
    return;
  }
  const nextPrimaryCol = (validRequestedCols[0] ?? existing.collection_id) as string;
  db.prepare(
    `UPDATE products SET
      name = ?, description = ?, base_price = ?, discount_price = ?, collection_id = ?,
      gender = ?, fit = ?, fabric_spec = ?, motif_key = ?, main_image = ?, front_image = ?,
      back_image = ?, video_url = ?, customizer_enabled = ?, active = ?, featured = ?, best_seller = ?,
      new_arrival = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    (d.name ?? existing.name) as string,
    (d.description ?? existing.description) as string,
    (d.base_price ?? existing.base_price) as number,
    (d.discount_price === undefined ? existing.discount_price : d.discount_price) as number | null,
    nextPrimaryCol,
    (d.gender ?? existing.gender) as string,
    (d.fit ?? existing.fit) as string,
    (d.fabric_spec ?? existing.fabric_spec) as string,
    (d.motif_key ?? existing.motif_key) as string,
    (d.main_image !== undefined && (!d.main_image || isSafeMediaUrl(d.main_image)) ? d.main_image : existing.main_image) as string,
    (d.front_image !== undefined && (!d.front_image || isSafeMediaUrl(d.front_image)) ? d.front_image : existing.front_image) as string,
    (d.back_image !== undefined && (!d.back_image || isSafeMediaUrl(d.back_image)) ? d.back_image : existing.back_image) as string,
    (d.video_url !== undefined && (!d.video_url || isSafeMediaUrl(d.video_url)) ? d.video_url : existing.video_url ?? '') as string,
    (d.customizer_enabled !== undefined ? (d.customizer_enabled ? 1 : 0) : existing.customizer_enabled) as number,
    (d.active !== undefined ? (d.active ? 1 : 0) : existing.active) as number,
    (d.featured !== undefined ? (d.featured ? 1 : 0) : existing.featured) as number,
    (d.best_seller !== undefined ? (d.best_seller ? 1 : 0) : existing.best_seller) as number,
    (d.new_arrival !== undefined ? (d.new_arrival ? 1 : 0) : existing.new_arrival) as number,
    now,
    req.params.id,
  );
  if (d.collection_ids !== undefined || d.collection_id !== undefined) {
    syncProductCollections(req.params.id, nextPrimaryCol, validRequestedCols);
  }
  const updated = db
    .prepare(`SELECT p.*, c.slug as collection_slug, c.name as collection_name FROM products p LEFT JOIN collections c ON c.id = p.collection_id WHERE p.id = ?`)
    .get(req.params.id) as Record<string, unknown>;
  res.json({ product: hydrateProduct(updated) });
});

app.delete('/api/admin/products/:id', adminOnly, (req, res) => {
  db.prepare(`DELETE FROM products WHERE id = ?`).run(req.params.id);
  res.json({ ok: true });
});

// Admin Variant Management
app.post('/api/admin/products/:id/variants', adminOnly, (req, res) => {
  const parsed = z
    .object({
      color_name: z.string().min(1).max(40),
      color_hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
      size: z.string().min(1).max(10),
      stock: z.number().int().min(0).default(10),
      price_override: z.number().positive().nullable().optional(),
      sku: z.string().max(40).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid variant data.' });
    return;
  }
  const prod = db.prepare(`SELECT sku_prefix FROM products WHERE id = ?`).get(req.params.id) as
    | { sku_prefix: string }
    | undefined;
  if (!prod) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const id = `var-${crypto.randomUUID().slice(0, 8)}`;
  const sku = parsed.data.sku?.trim() || `${generateSku(prod.sku_prefix, parsed.data.color_name, parsed.data.size)}-${id.slice(-3).toUpperCase()}`;
  db.prepare(
    `INSERT INTO product_variants (id, product_id, color_name, color_hex, size, sku, price_override, stock, low_stock_threshold, color_image_front, color_image_back, available)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 5, '', '', 1)`,
  ).run(
    id,
    req.params.id,
    parsed.data.color_name,
    parsed.data.color_hex,
    parsed.data.size,
    sku,
    parsed.data.price_override ?? null,
    parsed.data.stock,
  );
  res.status(201).json({ id, sku });
});

app.put('/api/admin/variants/:id', adminOnly, (req: AuthRequest, res) => {
  const existing = db.prepare(`SELECT * FROM product_variants WHERE id = ?`).get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Variant not found.' });
    return;
  }
  const parsed = z
    .object({
      stock: z.number().int().min(0).optional(),
      price_override: z.number().positive().nullable().optional(),
      available: z.boolean().optional(),
      reason: z.string().max(120).optional().default('Manual admin adjustment'),
      color_image_front: z.string().max(500).optional(),
      color_image_back: z.string().max(500).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid variant update.' });
    return;
  }
  const prevStock = Number(existing.stock);
  const newStock = parsed.data.stock !== undefined ? parsed.data.stock : prevStock;
  db.prepare(
    `UPDATE product_variants SET stock = ?, price_override = ?, available = ?, color_image_front = ?, color_image_back = ? WHERE id = ?`,
  ).run(
    newStock,
    (parsed.data.price_override === undefined ? existing.price_override : parsed.data.price_override) as number | null,
    (parsed.data.available !== undefined ? (parsed.data.available ? 1 : 0) : existing.available) as number,
    (parsed.data.color_image_front ?? existing.color_image_front) as string,
    (parsed.data.color_image_back ?? existing.color_image_back) as string,
    req.params.id,
  );
  if (newStock !== prevStock) {
    db.prepare(
      `INSERT INTO stock_movements (id, variant_id, delta, previous_stock, new_stock, reason, order_id, admin_user_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
    ).run(
      crypto.randomUUID(),
      req.params.id,
      newStock - prevStock,
      prevStock,
      newStock,
      parsed.data.reason,
      req.user!.id,
      new Date().toISOString(),
    );
  }
  res.json({ ok: true, stock: newStock });
});

app.get('/api/admin/inventory', adminOnly, (_req, res) => {
  const variants = db
    .prepare(
      `SELECT v.*, p.name as product_name, p.sku_prefix, p.base_price
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       ORDER BY v.stock ASC, p.name ASC`,
    )
    .all();
  const movements = db
    .prepare(
      `SELECT m.*, v.sku, v.color_name, v.size, p.name as product_name
       FROM stock_movements m
       JOIN product_variants v ON v.id = m.variant_id
       JOIN products p ON p.id = v.product_id
       ORDER BY m.created_at DESC LIMIT 80`,
    )
    .all();
  res.json({ variants, movements });
});

// Admin Collections CRUD
app.get('/api/admin/collections', adminOnly, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*,
              (SELECT COUNT(DISTINCT p.id)
               FROM products p
               LEFT JOIN product_collections pc ON pc.product_id = p.id
               WHERE p.collection_id = c.id OR pc.collection_id = c.id) as product_count
       FROM collections c ORDER BY c.sort_order ASC, c.name ASC`,
    )
    .all() as Array<Record<string, unknown>>;
  res.json({ collections: rows.map((r) => ({ ...r, published: Boolean(r.published), product_count: Number(r.product_count) })) });
});

app.post('/api/admin/collections', adminOnly, (req, res) => {
  const parsed = z
    .object({
      name: z.string().min(2).max(80),
      description: z.string().max(600).default(''),
      banner_image: z.string().max(500).default(''),
      accent_hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#1677FF'),
      sort_order: z.number().int().default(10),
      published: z.boolean().default(true),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid collection details.' });
    return;
  }
  const id = `col-${crypto.randomUUID().slice(0, 8)}`;
  const slug = sanitizeSlug(parsed.data.name) || id;
  db.prepare(
    `INSERT INTO collections (id, slug, name, description, banner_image, accent_hex, sort_order, published, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    slug,
    parsed.data.name.trim(),
    parsed.data.description.trim(),
    parsed.data.banner_image && isSafeMediaUrl(parsed.data.banner_image) ? parsed.data.banner_image : '',
    parsed.data.accent_hex,
    parsed.data.sort_order,
    parsed.data.published ? 1 : 0,
    new Date().toISOString(),
  );
  res.status(201).json({ id, slug });
});

app.put('/api/admin/collections/:id', adminOnly, (req, res) => {
  const existing = db.prepare(`SELECT * FROM collections WHERE id = ?`).get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Collection not found.' });
    return;
  }
  const parsed = z
    .object({
      name: z.string().min(2).max(80).optional(),
      description: z.string().max(600).optional(),
      banner_image: z.string().max(500).optional(),
      sort_order: z.number().int().optional(),
      published: z.boolean().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update.' });
    return;
  }
  const d = parsed.data;
  db.prepare(
    `UPDATE collections SET name = ?, description = ?, banner_image = ?, sort_order = ?, published = ? WHERE id = ?`,
  ).run(
    (d.name ?? existing.name) as string,
    (d.description ?? existing.description) as string,
    (d.banner_image !== undefined && (!d.banner_image || isSafeMediaUrl(d.banner_image)) ? d.banner_image : existing.banner_image) as string,
    (d.sort_order ?? existing.sort_order) as number,
    (d.published !== undefined ? (d.published ? 1 : 0) : existing.published) as number,
    req.params.id,
  );
  res.json({ ok: true });
});

app.delete('/api/admin/collections/:id', adminOnly, (req, res) => {
  const existing = db.prepare(`SELECT id FROM collections WHERE id = ?`).get(req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Collection not found.' });
    return;
  }
  const count = Number(
    (db.prepare(`SELECT COUNT(*) as c FROM products WHERE collection_id = ?`).get(req.params.id) as { c: number }).c,
  );
  if (count > 0) {
    res.status(400).json({ error: `Cannot delete collection with ${count} assigned products.` });
    return;
  }
  db.prepare(`DELETE FROM product_collections WHERE collection_id = ?`).run(req.params.id);
  db.prepare(`DELETE FROM collections WHERE id = ?`).run(req.params.id);
  res.json({ ok: true });
});

// Admin Orders Management (with atomic stock restoration on Cancel)
app.get('/api/admin/orders', adminOnly, (req, res) => {
  const status = String(req.query.status || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  const rows = db.prepare(`SELECT * FROM orders ORDER BY created_at DESC LIMIT 200`).all() as Array<
    Record<string, unknown>
  >;
  let orders = rows.map(hydrateOrder);
  if (status && status !== 'all') orders = orders.filter((o) => o.status === status);
  if (q) {
    orders = orders.filter(
      (o) =>
        o.order_code.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q) ||
        o.customer_email.toLowerCase().includes(q),
    );
  }
  res.json({ orders });
});

app.put('/api/admin/orders/:id/status', adminOnly, (req: AuthRequest, res) => {
  const parsed = z
    .object({
      status: z.enum(ORDER_STATUSES as [OrderStatus, ...OrderStatus[]]),
      payment_status: z.enum(['Unpaid', 'Confirmed', 'Refunded']).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status update.' });
    return;
  }
  const orderRow = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!orderRow) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const prevStatus = String(orderRow.status) as OrderStatus;
  const nextStatus = parsed.data.status;
  const alreadyRestored = Boolean(orderRow.inventory_restored);
  const now = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    let nextRestored = alreadyRestored ? 1 : 0;
    const itemRows = db
      .prepare(`SELECT variant_id, quantity FROM order_items WHERE order_id = ?`)
      .all(req.params.id) as Array<{ variant_id: string | null; quantity: number }>;

    if (shouldRestoreInventoryOnStatusChange(prevStatus, nextStatus, alreadyRestored)) {
      for (const item of itemRows) {
        if (!item.variant_id) continue;
        const vRow = db.prepare(`SELECT stock FROM product_variants WHERE id = ?`).get(item.variant_id) as
          | { stock: number }
          | undefined;
        if (vRow) {
          const prev = Number(vRow.stock);
          db.prepare(`UPDATE product_variants SET stock = ? WHERE id = ?`).run(prev + item.quantity, item.variant_id);
          db.prepare(
            `INSERT INTO stock_movements (id, variant_id, delta, previous_stock, new_stock, reason, order_id, admin_user_id, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          ).run(
            crypto.randomUUID(),
            item.variant_id,
            item.quantity,
            prev,
            prev + item.quantity,
            `Order ${orderRow.order_code} Cancelled`,
            req.params.id,
            req.user!.id,
            now,
          );
        }
      }
      nextRestored = 1;
    } else if (shouldDeductInventoryOnStatusChange(prevStatus, nextStatus, alreadyRestored)) {
      for (const item of itemRows) {
        if (!item.variant_id) continue;
        const vRow = db.prepare(`SELECT stock FROM product_variants WHERE id = ?`).get(item.variant_id) as
          | { stock: number }
          | undefined;
        if (vRow) {
          const prev = Number(vRow.stock);
          const next = Math.max(0, prev - item.quantity);
          db.prepare(`UPDATE product_variants SET stock = ? WHERE id = ?`).run(next, item.variant_id);
          db.prepare(
            `INSERT INTO stock_movements (id, variant_id, delta, previous_stock, new_stock, reason, order_id, admin_user_id, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          ).run(
            crypto.randomUUID(),
            item.variant_id,
            next - prev,
            prev,
            next,
            `Order ${orderRow.order_code} Reinstated`,
            req.params.id,
            req.user!.id,
            now,
          );
        }
      }
      nextRestored = 0;
    }

    const nextPayment =
      parsed.data.payment_status ??
      (nextStatus === 'Confirmed' && orderRow.payment_status === 'Unpaid'
        ? 'Confirmed'
        : String(orderRow.payment_status));

    db.prepare(
      `UPDATE orders SET status = ?, payment_status = ?, inventory_restored = ?, updated_at = ? WHERE id = ?`,
    ).run(nextStatus, nextPayment, nextRestored, now, req.params.id);

    db.exec('COMMIT');
    const updated = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(req.params.id) as Record<string, unknown>;
    res.json({ order: hydrateOrder(updated) });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    res.status(500).json({ error: err instanceof Error ? err.message : 'Status update failed.' });
  }
});

// Admin Customers
app.get('/api/admin/customers', adminOnly, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.phone, u.role, u.status, u.created_at,
        (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id OR LOWER(o.customer_email) = LOWER(u.email)) as order_count,
        (SELECT COALESCE(SUM(o.total), 0) FROM orders o WHERE (o.user_id = u.id OR LOWER(o.customer_email) = LOWER(u.email)) AND o.status != 'Cancelled') as total_spend
       FROM users u ORDER BY u.created_at DESC`,
    )
    .all();
  res.json({ customers: rows });
});

app.put('/api/admin/customers/:id/status', requireRole(['admin']), (req, res) => {
  const parsed = z.object({ status: z.enum(['active', 'blocked']) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  db.prepare(`UPDATE users SET status = ?, updated_at = ? WHERE id = ?`).run(
    parsed.data.status,
    new Date().toISOString(),
    req.params.id,
  );
  res.json({ ok: true });
});

// Admin Custom Designs (includes order details, artwork review, AI edit history & production notes)
app.get('/api/admin/custom-designs', adminOnly, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT d.*, o.order_code, o.customer_name, o.customer_phone, o.notes as customer_notes, o.status as order_status
       FROM custom_designs d
       LEFT JOIN orders o ON o.id = d.order_id
       ORDER BY d.created_at DESC LIMIT 120`,
    )
    .all() as Array<Record<string, unknown>>;

  const allAiEdits = db
    .prepare(`SELECT * FROM ai_edits ORDER BY created_at DESC LIMIT 200`)
    .all() as Array<Record<string, unknown>>;

  res.json({
    designs: rows.map((r) => {
      const originalUploads: string[] = JSON.parse(String(r.original_uploads_json || '[]'));
      const designId = String(r.id);
      const linkedAiEdits = allAiEdits.filter(
        (e) =>
          String(e.design_id || '') === designId ||
          (e.original_url && originalUploads.includes(String(e.original_url))),
      );
      return {
        ...r,
        layers: JSON.parse(String(r.layers_json || '[]')),
        original_uploads: originalUploads,
        originalUploads,
        ai_edits: linkedAiEdits,
      };
    }),
  });
});

app.put('/api/admin/custom-designs/:id', adminOnly, (req, res) => {
  const raw = req.body as Record<string, unknown>;
  const normalized = {
    artwork_status: raw.artwork_status ?? raw.artworkStatus,
    production_notes: raw.production_notes ?? raw.productionNotes,
  };
  const parsed = z
    .object({
      artwork_status: z.enum(['Pending Review', 'Approved', 'Needs Revision', 'Rejected']).optional(),
      production_notes: z.string().max(1000).optional(),
    })
    .safeParse(normalized);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid artwork review update.' });
    return;
  }
  const existing = db.prepare(`SELECT * FROM custom_designs WHERE id = ?`).get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Custom design not found.' });
    return;
  }
  db.prepare(`UPDATE custom_designs SET artwork_status = ?, production_notes = ?, updated_at = ? WHERE id = ?`).run(
    (parsed.data.artwork_status ?? existing.artwork_status ?? 'Pending Review') as string,
    (parsed.data.production_notes ?? existing.production_notes ?? '') as string,
    new Date().toISOString(),
    req.params.id,
  );
  res.json({ ok: true });
});

// Admin Discounts CRUD
app.get('/api/admin/discounts', adminOnly, (_req, res) => {
  const rows = db.prepare(`SELECT * FROM discount_codes ORDER BY created_at DESC`).all() as Array<
    Record<string, unknown>
  >;
  res.json({ discounts: rows.map((r) => ({ ...r, active: Boolean(r.active) })) });
});

app.post('/api/admin/discounts', adminOnly, (req, res) => {
  const parsed = z
    .object({
      code: z.string().min(2).max(40),
      type: z.enum(['percentage', 'fixed']),
      value: z.number().positive(),
      min_order: z.number().min(0).default(0),
      ends_at: z.string().nullable().optional(),
      active: z.boolean().default(true),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid discount code details.' });
    return;
  }
  const code = parsed.data.code.trim().toUpperCase();
  const id = `disc-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO discount_codes (id, code, type, value, min_order, starts_at, ends_at, usage_count, active, created_at)
     VALUES (?, ?, ?, ?, ?, NULL, ?, 0, ?, ?)`,
  ).run(
    id,
    code,
    parsed.data.type,
    parsed.data.value,
    parsed.data.min_order,
    parsed.data.ends_at || null,
    parsed.data.active ? 1 : 0,
    new Date().toISOString(),
  );
  res.status(201).json({ id, code });
});

app.put('/api/admin/discounts/:id', adminOnly, (req, res) => {
  const parsed = z.object({ active: z.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  db.prepare(`UPDATE discount_codes SET active = ? WHERE id = ?`).run(parsed.data.active ? 1 : 0, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/admin/discounts/:id', adminOnly, (req, res) => {
  db.prepare(`DELETE FROM discount_codes WHERE id = ?`).run(req.params.id);
  res.json({ ok: true });
});

// Admin Settings & Homepage CMS
app.get('/api/admin/settings', adminOnly, (_req, res) => {
  res.json({ settings: getStoreSettings(db) });
});

app.put('/api/admin/settings', adminOnly, (req, res) => {
  const body = req.body as Record<string, unknown>;
  const safePartial: Record<string, unknown> = {};
  const strKeys = [
    'storeName',
    'tagline',
    'currency',
    'whatsappNumber',
    'whatsappUrl',
    'contactEmail',
    'contactLocation',
    'promoBanner',
    'heroTitle',
    'heroSubtitle',
    'heroDescription',
    'heroImage',
    'heroVideoUrl',
    'heroVideoPoster',
    'campaignVideoUrl',
    'campaignVideoPoster',
    'brandStory',
    'socialInstagram',
    'socialTikTok',
    'socialYoutube',
  ];
  for (const k of strKeys) {
    if (typeof body[k] === 'string') {
      if ((k.includes('Image') || k.includes('Url') || k.includes('Poster')) && body[k] && !isSafeMediaUrl(body[k] as string)) {
        continue;
      }
      safePartial[k] = body[k];
    }
  }
  if (typeof body.shippingFee === 'number' && body.shippingFee >= 0) safePartial.shippingFee = body.shippingFee;
  if (typeof body.freeShippingThreshold === 'number' && body.freeShippingThreshold >= 0)
    safePartial.freeShippingThreshold = body.freeShippingThreshold;
  if (typeof body.customizerPrice === 'number' && body.customizerPrice > 0) safePartial.customizerPrice = body.customizerPrice;
  if (typeof body.storeAvailable === 'boolean') safePartial.storeAvailable = body.storeAvailable;
  if (typeof body.customizerEnabled === 'boolean') safePartial.customizerEnabled = body.customizerEnabled;
  // Paid generative AI settings are disabled in 100% Free Mode.
  safePartial.aiEditingEnabled = false;
  safePartial.aiDefaultStyle = 'natural';
  if (Array.isArray(body.customizerColors)) safePartial.customizerColors = body.customizerColors;
  if (body.pricingConfig && typeof body.pricingConfig === 'object') {
    safePartial.pricingConfig = normalizePricingConfig(body.pricingConfig as Record<string, unknown>);
  }

  const updated = saveStoreSettings(db, safePartial);
  res.json({ settings: updated });
});

app.get('/api/admin/messages', adminOnly, (_req, res) => {
  const rows = db.prepare(`SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 100`).all();
  res.json({ messages: rows });
});

// Admin Reports & CSV Export
app.get('/api/admin/reports', adminOnly, (req, res) => {
  const from = String(req.query.from || '').trim();
  const to = String(req.query.to || '').trim();

  let orderQuery = `SELECT * FROM orders`;
  const params: string[] = [];
  const clauses: string[] = [];
  if (from) {
    clauses.push(`created_at >= ?`);
    params.push(`${from}T00:00:00.000Z`);
  }
  if (to) {
    clauses.push(`created_at <= ?`);
    params.push(`${to}T23:59:59.999Z`);
  }
  if (clauses.length) orderQuery += ` WHERE ${clauses.join(' AND ')}`;
  orderQuery += ` ORDER BY created_at DESC`;

  const orders = (db.prepare(orderQuery).all(...params) as Array<Record<string, unknown>>).map(hydrateOrder);
  const confirmed = orders.filter((o) =>
    ['Confirmed', 'Processing', 'Printing', 'Ready for Dispatch', 'Shipped', 'Delivered'].includes(o.status),
  );
  const pending = orders.filter((o) => o.status === 'Pending Confirmation');

  const productPerf = new Map<string, { name: string; units: number; revenue: number }>();
  for (const o of confirmed) {
    for (const i of o.items) {
      const prev = productPerf.get(i.product_name) || { name: i.product_name, units: 0, revenue: 0 };
      prev.units += i.quantity;
      prev.revenue += i.line_total;
      productPerf.set(i.product_name, prev);
    }
  }

  const colPerf = db
    .prepare(
      `SELECT c.name, COUNT(DISTINCT p.id) as product_count, COALESCE(SUM(v.stock), 0) as stock_units
       FROM collections c
       LEFT JOIN products p ON p.collection_id = c.id
       LEFT JOIN product_variants v ON v.product_id = p.id
       GROUP BY c.id ORDER BY c.sort_order ASC`,
    )
    .all();

  const inventoryValue = Number(
    (
      db
        .prepare(
          `SELECT COALESCE(SUM(v.stock * COALESCE(v.price_override, p.base_price)), 0) as val
           FROM product_variants v JOIN products p ON p.id = v.product_id`,
        )
        .get() as { val: number }
    ).val,
  );

  res.json({
    summary: {
      totalOrders: orders.length,
      confirmedOrders: confirmed.length,
      pendingEnquiries: pending.length,
      confirmedSales: confirmed.reduce((s, o) => s + o.total, 0),
      pendingValue: pending.reduce((s, o) => s + o.total, 0),
      inventoryValue,
    },
    bestSellers: Array.from(productPerf.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 10),
    collectionPerformance: colPerf,
  });
});

app.get('/api/admin/reports/csv', adminOnly, (_req, res) => {
  const rows = db.prepare(`SELECT * FROM orders ORDER BY created_at DESC`).all() as Array<Record<string, unknown>>;
  const header = [
    'Order ID',
    'Date',
    'Customer',
    'Email',
    'Phone',
    'City',
    'Status',
    'Payment Status',
    'Subtotal',
    'Discount Code',
    'Discount Amount',
    'Shipping',
    'Total',
    'Currency',
  ].join(',');
  const lines = rows.map((r) =>
    [
      r.order_code,
      r.created_at,
      r.customer_name,
      r.customer_email,
      r.customer_phone,
      r.city,
      r.status,
      r.payment_status,
      r.subtotal,
      r.discount_code,
      r.discount_amount,
      r.shipping_fee,
      r.total,
      r.currency,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="fellow-streetwear-orders.csv"');
  res.send([header, ...lines].join('\n'));
});

// Admin Team Users
app.post('/api/admin/users', requireRole(['admin']), (req, res) => {
  const parsed = z
    .object({
      name: z.string().min(2).max(80),
      email: z.string().email().max(120),
      password: z.string().min(8).max(128),
      role: z.enum(['admin', 'staff']).default('staff'),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid admin user payload.' });
    return;
  }
  const email = parsed.data.email.toLowerCase().trim();
  const exists = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
  if (exists) {
    res.status(409).json({ error: 'Email is already registered.' });
    return;
  }
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO users (id, email, name, phone, password_hash, role, status, created_at, updated_at)
     VALUES (?, ?, ?, '', ?, ?, 'active', ?, ?)`,
  ).run(id, email, parsed.data.name.trim(), hashPassword(parsed.data.password), parsed.data.role, now, now);
  res.status(201).json({ id, email, role: parsed.data.role });
});

// ---------- Frontend Hosting (Vite dev / static dist prod) ----------
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        dotfiles: 'ignore',
        index: false,
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Global error handler so SQLite constraint errors return clean JSON instead of crashing responses
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = err instanceof Error ? err.message : 'Internal server error.';
    if (/FOREIGN KEY constraint failed/i.test(message)) {
      res.status(400).json({ error: 'Referenced record no longer exists.' });
      return;
    }
    if (/UNIQUE constraint failed/i.test(message)) {
      res.status(409).json({ error: 'A record with that unique value already exists.' });
      return;
    }
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FELLOW STREETWEAR server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
