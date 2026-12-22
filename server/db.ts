import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.ts';
import { generateSku, OFFICIAL_WHATSAPP_NUMBER, OFFICIAL_WHATSAPP_URL } from '../src/shared/utils.ts';
import { DEFAULT_PRICING_CONFIG, normalizePricingConfig, PRINT_AREA_SPECS } from '../src/shared/pricing.ts';
import type { MotifKey, StoreSettings } from '../src/shared/types.ts';

const ROOT_DIR = process.cwd();
export const DEFAULT_DB_PATH = path.resolve(ROOT_DIR, 'data', 'fellow.sqlite');

export interface ResolvedDbPath {
  dbPath: string;
  isDefault: boolean;
  storageLabel: string;
  usedFallback: boolean;
}

const VALID_SQLITE_EXT = /\.(sqlite|sqlite3|db)$/i;

export function resolveDatabasePath(rawEnvPath?: string): ResolvedDbPath {
  const configured = rawEnvPath?.trim();
  if (!configured) {
    return { dbPath: DEFAULT_DB_PATH, isDefault: true, storageLabel: 'data/fellow.sqlite', usedFallback: false };
  }
  const hasSeparator = configured.includes('/') || configured.includes('\\');
  const hasValidExt = VALID_SQLITE_EXT.test(configured);
  // Guard against accidentally placing a secret/password or bare non-DB string into SQLITE_DB_PATH.
  if (!hasSeparator && !hasValidExt) {
    console.warn(
      '[db] Ignoring invalid SQLITE_DB_PATH (expected a path with a directory or .sqlite/.db extension). Falling back to data/fellow.sqlite.',
    );
    return { dbPath: DEFAULT_DB_PATH, isDefault: true, storageLabel: 'data/fellow.sqlite', usedFallback: true };
  }
  const resolved = path.resolve(configured);
  const isDefault = resolved === DEFAULT_DB_PATH;
  return {
    dbPath: resolved,
    isDefault,
    storageLabel: isDefault ? 'data/fellow.sqlite' : 'custom-sqlite',
    usedFallback: false,
  };
}

export let ACTIVE_DB_INFO: ResolvedDbPath = {
  dbPath: DEFAULT_DB_PATH,
  isDefault: true,
  storageLabel: 'data/fellow.sqlite',
  usedFallback: false,
};

export const UPLOAD_ROOT = path.resolve(ROOT_DIR, 'data', 'uploads');
export const PUBLIC_UPLOAD_DIR = path.resolve(UPLOAD_ROOT, 'public');
export const PRIVATE_UPLOAD_DIR = path.resolve(UPLOAD_ROOT, 'private');

export const HERO_IMAGE = '/src/assets/images/hero_fellow_galaxy_1797778301294.jpg';
export const MENS_IMAGE = '/src/assets/images/collection_mens_streetwear_1797778301717.jpg';
export const WOMENS_IMAGE = '/src/assets/images/collection_womens_streetwear_1797778300472.jpg';
export const JAPANESE_IMAGE = '/src/assets/images/collection_japanese_tokyo_1797778301748.jpg';
export const SRILANKAN_IMAGE = '/src/assets/images/collection_srilankan_colombo_1797778300965.jpg';
export const FLATLAY_IMAGE = '/src/assets/images/product_flatlay_studio_1797778301934.jpg';
export const MEN_FRONT_STUDIO = '/src/assets/images/men_editorial_front_studio_1797842942616.jpg';
export const MEN_BACK_STUDIO = '/src/assets/images/men_studio_back_tee_1797842959316.jpg';
export const WOMEN_BACK_STUDIO = '/src/assets/images/women_studio_back_tee_1797842940682.jpg';
export const WOMEN_CROPPED_STUDIO = '/src/assets/images/women_cropped_editorial_tee_1797842942678.jpg';
export const WOMEN_HERO_STUDIO = '/src/assets/images/women_editorial_hero_dark_1797842958430.jpg';
export const FABRIC_MACRO_DARK = '/src/assets/images/fabric_craft_macro_dark_1797842943979.jpg';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'FELLOW STREETWEAR',
  tagline: 'Premium Streetwear. Modern Designs. Global Style.',
  currency: 'LKR',
  whatsappNumber: OFFICIAL_WHATSAPP_NUMBER,
  whatsappUrl: OFFICIAL_WHATSAPP_URL,
  contactEmail: 'hello@fellowstreetwear.com',
  contactLocation: 'Colombo 07, Sri Lanka · Worldwide Dispatch',
  shippingFee: 450,
  freeShippingThreshold: 12000,
  storeAvailable: true,
  promoBanner: 'Complimentary islandwide delivery on orders over LKR 12,000 · Use code FELLOW10',
  heroTitle: 'WEAR YOUR ATTITUDE.',
  heroSubtitle: 'FELLOW STREETWEAR',
  heroDescription: 'Premium Streetwear. Modern Designs. Global Style.',
  heroImage: HERO_IMAGE,
  heroVideoUrl: '',
  heroVideoPoster: HERO_IMAGE,
  campaignVideoUrl: '',
  campaignVideoPoster: FABRIC_MACRO_DARK,
  brandStory:
    'Engineered in Colombo with an international eye, FELLOW pairs 280 GSM combed organic cotton, thick ribbed collars, and deep galaxy blue visual restraint with cultural artwork rooted in Tokyo, Seoul, Beijing, and Sri Lanka. Every piece is produced in measured drops and finished for lasting structure.',
  socialInstagram: 'https://instagram.com/fellowstreetwear',
  socialTikTok: 'https://tiktok.com/@fellowstreetwear',
  socialYoutube: 'https://youtube.com/@fellowstreetwear',
  customizerPrice: 6800,
  customizerEnabled: true,
  customizerColors: [
    { name: 'Black', hex: '#0D0F14' },
    { name: 'White', hex: '#F3F5F8' },
    { name: 'Navy Blue', hex: '#10203F' },
    { name: 'Midnight Blue', hex: '#091326' },
    { name: 'Charcoal', hex: '#232830' },
    { name: 'Grey', hex: '#647082' },
    { name: 'Cream', hex: '#EDE6D6' },
    { name: 'Beige', hex: '#C8B9A6' },
    { name: 'Burgundy', hex: '#5C1628' },
    { name: 'Forest Green', hex: '#16382C' },
    { name: 'Galaxy Blue', hex: '#123B8C' },
    { name: 'Slate Steel', hex: '#3A4C66' },
  ],
  printAreas: PRINT_AREA_SPECS.map(({ id, label, side }) => ({ id, label, side })),
  pricingConfig: DEFAULT_PRICING_CONFIG,
  aiEditingEnabled: false,
  aiDefaultStyle: 'natural',
};

function ensureDirectories(dbPath: string): void {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true, mode: 0o700 });
  fs.mkdirSync(PUBLIC_UPLOAD_DIR, { recursive: true });
  fs.mkdirSync(PRIVATE_UPLOAD_DIR, { recursive: true, mode: 0o700 });
}

export function initDatabase(): DatabaseSync {
  const resolved = resolveDatabasePath(process.env.SQLITE_DB_PATH);
  ACTIVE_DB_INFO = resolved;
  ensureDirectories(resolved.dbPath);

  const db = new DatabaseSync(resolved.dbPath);
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  const migrationPath = path.resolve(ROOT_DIR, 'migrations', '0001_initial.sql');
  const schemaSql = fs.readFileSync(migrationPath, 'utf8');
  db.exec(schemaSql);

  runIncrementalMigrations(db);
  syncEnvAdmin(db);
  seedIfEmpty(db);
  seedEnhancedCatalog(db);

  return db;
}

function ensureColumn(db: DatabaseSync, table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

function runIncrementalMigrations(db: DatabaseSync): void {
  // Orders: rich delivery address, delivery method, printing subtotal, price snapshot, idempotency
  ensureColumn(db, 'orders', 'printing_total', 'REAL NOT NULL DEFAULT 0');
  ensureColumn(db, 'orders', 'delivery_method_id', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'orders', 'delivery_method_label', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'orders', 'state_province', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'orders', 'area', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'orders', 'building', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'orders', 'apartment', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'orders', 'idempotency_key', 'TEXT');
  ensureColumn(db, 'orders', 'pricing_snapshot_json', "TEXT NOT NULL DEFAULT '{}'");
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency ON orders(idempotency_key) WHERE idempotency_key IS NOT NULL;`);

  // Custom Designs: naming, guest ownership token, fabric/method, admin artwork review workflow
  ensureColumn(db, 'custom_designs', 'name', "TEXT NOT NULL DEFAULT 'Untitled Design'");
  ensureColumn(db, 'custom_designs', 'guest_token', 'TEXT');
  ensureColumn(db, 'custom_designs', 'fabric_id', "TEXT NOT NULL DEFAULT 'standard-280'");
  ensureColumn(db, 'custom_designs', 'print_method', "TEXT NOT NULL DEFAULT 'DTG'");
  ensureColumn(db, 'custom_designs', 'artwork_status', "TEXT NOT NULL DEFAULT 'Pending Review'");
  ensureColumn(db, 'custom_designs', 'production_notes', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'custom_designs', 'preview_snapshot', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'custom_designs', 'updated_at', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'products', 'video_url', "TEXT NOT NULL DEFAULT ''");
  db.exec(`CREATE INDEX IF NOT EXISTS idx_custom_designs_guest ON custom_designs(guest_token);`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_custom_designs_user ON custom_designs(user_id);`);

  // Many-to-many product <-> collection assignment
  db.exec(`
    CREATE TABLE IF NOT EXISTS product_collections (
      product_id TEXT NOT NULL,
      collection_id TEXT NOT NULL,
      PRIMARY KEY (product_id, collection_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_product_collections_col ON product_collections(collection_id);
  `);
  // Backfill primary collection_id into join table idempotently
  db.exec(`
    INSERT OR IGNORE INTO product_collections (product_id, collection_id)
    SELECT id, collection_id FROM products
    WHERE collection_id IS NOT NULL AND collection_id != ''
      AND collection_id IN (SELECT id FROM collections);
  `);

  // Real Gemini AI image editing history (preserves original + edited private files)
  db.exec(`
    CREATE TABLE IF NOT EXISTS ai_edits (
      id TEXT PRIMARY KEY,
      design_id TEXT,
      user_id TEXT,
      guest_token TEXT,
      original_url TEXT NOT NULL,
      edited_url TEXT NOT NULL,
      prompt TEXT NOT NULL,
      style TEXT NOT NULL DEFAULT 'natural',
      model TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted', 'rejected')),
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_ai_edits_design ON ai_edits(design_id);
    CREATE INDEX IF NOT EXISTS idx_ai_edits_owner ON ai_edits(user_id, guest_token);
  `);
}

// If ADMIN_EMAIL and ADMIN_PASSWORD are provided via server environment, upsert that admin account.
// Never generates random boot passwords or hardcodes default credentials.
function syncEnvAdmin(db: DatabaseSync): void {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!email || !password || password.length < 8) return;

  const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email) as { id: string } | undefined;
  const now = new Date().toISOString();
  const hash = hashPassword(password);
  if (existing) {
    db.prepare(`UPDATE users SET password_hash = ?, role = 'admin', status = 'active', updated_at = ? WHERE id = ?`).run(
      hash,
      now,
      existing.id,
    );
  } else {
    db.prepare(
      `INSERT INTO users (id, email, name, phone, password_hash, role, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'admin', 'active', ?, ?)`,
    ).run(crypto.randomUUID(), email, 'FELLOW Admin', OFFICIAL_WHATSAPP_NUMBER, hash, now, now);
  }
}

export function getStoreSettings(db: DatabaseSync): StoreSettings {
  const row = db.prepare(`SELECT value_json FROM site_settings WHERE key = 'store'`).get() as
    | { value_json: string }
    | undefined;
  if (!row) return DEFAULT_STORE_SETTINGS;
  try {
    const parsed = JSON.parse(row.value_json) as Partial<StoreSettings>;
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...parsed,
      printAreas: PRINT_AREA_SPECS.map(({ id, label, side }) => ({ id, label, side })),
      pricingConfig: normalizePricingConfig(parsed.pricingConfig, parsed.customizerPrice),
    };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

export function saveStoreSettings(db: DatabaseSync, partial: Partial<StoreSettings>): StoreSettings {
  const merged = { ...getStoreSettings(db), ...partial };
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO site_settings (key, value_json, updated_at)
     VALUES ('store', ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
  ).run(JSON.stringify(merged), now);
  return merged;
}

function seedIfEmpty(db: DatabaseSync): void {
  const now = new Date().toISOString();

  // Ensure default store settings row exists
  const settingsRow = db.prepare(`SELECT key FROM site_settings WHERE key = 'store'`).get();
  if (!settingsRow) {
    saveStoreSettings(db, DEFAULT_STORE_SETTINGS);
  }

  const colCount = db.prepare(`SELECT COUNT(*) as count FROM collections`).get() as { count: number };
  if (colCount.count > 0) return;

  const collections = [
    {
      id: 'col-men',
      slug: 'men',
      name: "Men's Collection",
      description: 'Boxy heavyweight silhouettes, structured shoulders, and quiet statement graphics built for daily rotation.',
      banner_image: MENS_IMAGE,
      accent_hex: '#1677FF',
      sort_order: 1,
    },
    {
      id: 'col-women',
      slug: 'women',
      name: "Women's Collection",
      description: 'Boyfriend oversized, relaxed cropped, and contoured fits draped in soft 280 GSM combed cotton.',
      banner_image: WOMENS_IMAGE,
      accent_hex: '#8EC5FF',
      sort_order: 2,
    },
    {
      id: 'col-unisex',
      slug: 'unisex',
      name: 'Unisex Collection',
      description: 'Gender-fluid essential cuts, monochrome basics, and signature FELLOW orbital editions.',
      banner_image: FLATLAY_IMAGE,
      accent_hex: '#246BFF',
      sort_order: 3,
    },
    {
      id: 'col-japanese',
      slug: 'japanese',
      name: 'Japanese Collection',
      description: 'Tokyo midnight architecture, original wave ink brushwork, and refined typographic compositions.',
      banner_image: JAPANESE_IMAGE,
      accent_hex: '#75B7FF',
      sort_order: 4,
    },
    {
      id: 'col-korean',
      slug: 'korean',
      name: 'Korean Collection',
      description: 'Seoul-inspired architectural minimalism, clean tonal geometry, and effortless oversized drape.',
      banner_image: WOMENS_IMAGE,
      accent_hex: '#8EC5FF',
      sort_order: 5,
    },
    {
      id: 'col-chinese',
      slug: 'chinese',
      name: 'Chinese Collection',
      description: 'Contemporary ink calligraphy emblems and heritage-inspired geometric symmetry for modern streets.',
      banner_image: MENS_IMAGE,
      accent_hex: '#123B8C',
      sort_order: 6,
    },
    {
      id: 'col-anime',
      slug: 'anime',
      name: 'Anime Collection',
      description: 'Original fictional cyber-ronin illustrations and expressive line art created exclusively for FELLOW.',
      banner_image: HERO_IMAGE,
      accent_hex: '#1677FF',
      sort_order: 7,
    },
    {
      id: 'col-srilankan',
      slug: 'srilankan',
      name: 'Sri Lankan Collection',
      description: 'Colombo urban culture, contemporary Kandyan geometry, and modern lion-inspired crest design.',
      banner_image: SRILANKAN_IMAGE,
      accent_hex: '#246BFF',
      sort_order: 8,
    },
  ];

  const insertCol = db.prepare(
    `INSERT INTO collections (id, slug, name, description, banner_image, accent_hex, sort_order, published, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
  );
  for (const c of collections) {
    insertCol.run(c.id, c.slug, c.name, c.description, c.banner_image, c.accent_hex, c.sort_order, now);
  }

  const paletteAll = [
    { name: 'Black', hex: '#0D0F14' },
    { name: 'White', hex: '#F3F5F8' },
    { name: 'Navy Blue', hex: '#10203F' },
    { name: 'Grey', hex: '#4B5563' },
    { name: 'Beige', hex: '#CBBBA0' },
    { name: 'Red', hex: '#8B1E2D' },
  ];
  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

  interface SeedProduct {
    id: string;
    slug: string;
    name: string;
    description: string;
    base_price: number;
    discount_price: number | null;
    sku_prefix: string;
    collection_id: string;
    gender: 'men' | 'women' | 'unisex';
    fit: string;
    fabric_spec: string;
    motif_key: MotifKey;
    main_image: string;
    featured: number;
    best_seller: number;
    new_arrival: number;
    colors: Array<{ name: string; hex: string }>;
  }

  const products: SeedProduct[] = [
    {
      id: 'prod-fellow-orig',
      slug: 'fellow-original-logo-t-shirt',
      name: 'FELLOW Original Logo T-Shirt',
      description:
        'Our flagship heavyweight silhouette. Cut from 280 GSM combed cotton jersey with a dense 2.5cm ribbed collar, dropped shoulders, and crisp reflective-ink FELLOW mark across chest and spine.',
      base_price: 5900,
      discount_price: 4950,
      sku_prefix: 'FLW-ORIG',
      collection_id: 'col-unisex',
      gender: 'unisex',
      fit: 'Oversized',
      fabric_spec: '280 GSM Heavyweight Combed Cotton · Pre-Shrunk',
      motif_key: 'fellow-original',
      main_image: HERO_IMAGE,
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      colors: paletteAll,
    },
    {
      id: 'prod-galaxy-orbit',
      slug: 'galaxy-orbit-heavyweight-tee',
      name: 'Galaxy Orbit Heavyweight Tee',
      description:
        'Deep space coordinates and clean planetary orbital arc screen-printed in high-density ice blue and silver ink. Boxy drape engineered to hold structure wash after wash.',
      base_price: 6200,
      discount_price: null,
      sku_prefix: 'FLW-ORBT',
      collection_id: 'col-men',
      gender: 'men',
      fit: 'Oversized Boxy',
      fabric_spec: '290 GSM Ring-Spun Cotton · Double-Needle Hem',
      motif_key: 'galaxy-orbit',
      main_image: MENS_IMAGE,
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Navy Blue', hex: '#10203F' },
        { name: 'White', hex: '#F3F5F8' },
        { name: 'Grey', hex: '#4B5563' },
      ],
    },
    {
      id: 'prod-tokyo-wave',
      slug: 'shibuya-night-wave-tee',
      name: 'Shibuya Night Wave Oversized Tee',
      description:
        'Inspired by rain-slicked Tokyo streets at 2 AM. Features original sweeping wave ink brushwork across the back paired with minimalist Japanese geometric framing.',
      base_price: 6800,
      discount_price: 5900,
      sku_prefix: 'FLW-TKYW',
      collection_id: 'col-japanese',
      gender: 'unisex',
      fit: 'Oversized',
      fabric_spec: '280 GSM Heavyweight Organic Cotton',
      motif_key: 'tokyo-wave',
      main_image: JAPANESE_IMAGE,
      featured: 1,
      best_seller: 1,
      new_arrival: 0,
      colors: [
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Navy Blue', hex: '#10203F' },
        { name: 'White', hex: '#F3F5F8' },
        { name: 'Beige', hex: '#CBBBA0' },
      ],
    },
    {
      id: 'prod-kandyan-lion',
      slug: 'kandyan-crest-heritage-tee',
      name: 'Kandyan Crest Heritage Tee',
      description:
        'Modern Colombo luxury streetwear honoring classical Kandyan symmetry. A finely drafted geometric lion crest printed in metallic silver ink across a structured heavyweight drop-shoulder body.',
      base_price: 6900,
      discount_price: null,
      sku_prefix: 'FLW-KNDY',
      collection_id: 'col-srilankan',
      gender: 'men',
      fit: 'Oversized',
      fabric_spec: '295 GSM Luxury Sri Lankan Cotton Jersey',
      motif_key: 'kandyan-lion',
      main_image: SRILANKAN_IMAGE,
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'Navy Blue', hex: '#10203F' },
        { name: 'Black', hex: '#0D0F14' },
        { name: 'White', hex: '#F3F5F8' },
        { name: 'Beige', hex: '#CBBBA0' },
        { name: 'Red', hex: '#8B1E2D' },
      ],
    },
    {
      id: 'prod-women-boyfriend',
      slug: 'eclipse-boyfriend-oversized-tee',
      name: 'Eclipse Boyfriend Oversized Tee',
      description:
        'Tailored with softer shoulder pitch and effortless draped length for women. Finished in breathable matte-washed heavyweight cotton with a subtle tonal FELLOW mark.',
      base_price: 5400,
      discount_price: 4650,
      sku_prefix: 'FLW-WBF',
      collection_id: 'col-women',
      gender: 'women',
      fit: 'Boyfriend Oversized',
      fabric_spec: '250 GSM Soft-Touch Combed Cotton',
      motif_key: 'studio-blank',
      main_image: WOMENS_IMAGE,
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'White', hex: '#F3F5F8' },
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Beige', hex: '#CBBBA0' },
        { name: 'Navy Blue', hex: '#10203F' },
        { name: 'Grey', hex: '#4B5563' },
      ],
    },
    {
      id: 'prod-women-cropped',
      slug: 'nova-relaxed-cropped-tee',
      name: 'Nova Relaxed Cropped Tee',
      description:
        'Elevated cropped proportion designed to pair cleanly with high-waisted wide-leg trousers. Soft ribbed neckline and crisp architectural sleeve cut.',
      base_price: 4800,
      discount_price: null,
      sku_prefix: 'FLW-WCRP',
      collection_id: 'col-women',
      gender: 'women',
      fit: 'Cropped Relaxed',
      fabric_spec: '240 GSM Breathable Cotton Jersey',
      motif_key: 'fellow-original',
      main_image: WOMENS_IMAGE,
      featured: 0,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'White', hex: '#F3F5F8' },
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Navy Blue', hex: '#10203F' },
        { name: 'Red', hex: '#8B1E2D' },
      ],
    },
    {
      id: 'prod-seoul-minimal',
      slug: 'seoul-grid-minimal-tee',
      name: 'Seoul Grid Minimal Tee',
      description:
        'Clean architectural proportions borrowed from Seongsu galleries. Precision hairline grid graphic and contemporary tonal mark built on our signature matte jersey.',
      base_price: 5800,
      discount_price: null,
      sku_prefix: 'FLW-SEL',
      collection_id: 'col-korean',
      gender: 'unisex',
      fit: 'Relaxed Fit',
      fabric_spec: '260 GSM Smooth Mercerized Cotton',
      motif_key: 'seoul-minimal',
      main_image: FLATLAY_IMAGE,
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      colors: [
        { name: 'Beige', hex: '#CBBBA0' },
        { name: 'White', hex: '#F3F5F8' },
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Grey', hex: '#4B5563' },
      ],
    },
    {
      id: 'prod-dragon-ink',
      slug: 'ink-dynasty-calligraphy-tee',
      name: 'Ink Dynasty Calligraphy Tee',
      description:
        'Original sweeping calligraphic brushstroke emblem inspired by classical ink painting, modernized for sharp urban monochrome styling.',
      base_price: 6500,
      discount_price: 5750,
      sku_prefix: 'FLW-DRG',
      collection_id: 'col-chinese',
      gender: 'men',
      fit: 'Oversized',
      fabric_spec: '285 GSM Heavyweight Cotton',
      motif_key: 'dragon-ink',
      main_image: MENS_IMAGE,
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      colors: [
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Red', hex: '#8B1E2D' },
        { name: 'White', hex: '#F3F5F8' },
        { name: 'Beige', hex: '#CBBBA0' },
      ],
    },
    {
      id: 'prod-mecha-ronin',
      slug: 'astral-ronin-edition-tee',
      name: 'Astral Ronin Original Tee',
      description:
        'An original fictional cyber-wanderer illustration crafted exclusively in-house. Clean cobalt and ice-blue halftone print across an oversized deep space black canvas.',
      base_price: 6700,
      discount_price: null,
      sku_prefix: 'FLW-ARNN',
      collection_id: 'col-anime',
      gender: 'unisex',
      fit: 'Oversized',
      fabric_spec: '280 GSM Heavyweight Jersey · Soft Discharge Print',
      motif_key: 'mecha-ronin',
      main_image: HERO_IMAGE,
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Navy Blue', hex: '#10203F' },
        { name: 'Grey', hex: '#4B5563' },
        { name: 'White', hex: '#F3F5F8' },
      ],
    },
    {
      id: 'prod-colombo-palm',
      slug: 'colombo-twilight-horizon-tee',
      name: 'Colombo Twilight Horizon Tee',
      description:
        'Minimalist night skyline geometry meets coastal island calm. Crafted locally in Sri Lanka with luxury export-grade collar ribbing and brushed matte cotton.',
      base_price: 5900,
      discount_price: 5200,
      sku_prefix: 'FLW-CMBH',
      collection_id: 'col-srilankan',
      gender: 'unisex',
      fit: 'Regular Fit',
      fabric_spec: '270 GSM Sri Lankan Organic Cotton',
      motif_key: 'colombo-palm',
      main_image: SRILANKAN_IMAGE,
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      colors: [
        { name: 'Navy Blue', hex: '#10203F' },
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Beige', hex: '#CBBBA0' },
        { name: 'White', hex: '#F3F5F8' },
      ],
    },
    {
      id: 'prod-studio-essential',
      slug: 'atelier-blank-280gsm-tee',
      name: 'Atelier Blank 280 GSM Tee',
      description:
        'Pure architectural form with zero exterior graphics. Our cleanest everyday foundation—also serves as the base blank inside the FELLOW 3D Customizer.',
      base_price: 4200,
      discount_price: null,
      sku_prefix: 'FLW-BLNK',
      collection_id: 'col-unisex',
      gender: 'unisex',
      fit: 'Oversized',
      fabric_spec: '280 GSM Combed Organic Cotton',
      motif_key: 'studio-blank',
      main_image: FLATLAY_IMAGE,
      featured: 0,
      best_seller: 1,
      new_arrival: 0,
      colors: paletteAll,
    },
    {
      id: 'prod-men-regular',
      slug: 'meridian-regular-fit-tee',
      name: 'Meridian Regular Fit Tee',
      description:
        'Sharper everyday tailored silhouette with refined sleeve length and subtle high-density chest typography for clean layering under overshirts or jackets.',
      base_price: 4950,
      discount_price: null,
      sku_prefix: 'FLW-MRDN',
      collection_id: 'col-men',
      gender: 'men',
      fit: 'Regular Fit',
      fabric_spec: '240 GSM Combed Cotton',
      motif_key: 'galaxy-orbit',
      main_image: MENS_IMAGE,
      featured: 0,
      best_seller: 0,
      new_arrival: 0,
      colors: [
        { name: 'Black', hex: '#0D0F14' },
        { name: 'White', hex: '#F3F5F8' },
        { name: 'Navy Blue', hex: '#10203F' },
        { name: 'Grey', hex: '#4B5563' },
        { name: 'Beige', hex: '#CBBBA0' },
      ],
    },
  ];

  const insertProd = db.prepare(
    `INSERT INTO products (
      id, slug, name, description, base_price, discount_price, sku_prefix, collection_id,
      gender, fit, fabric_spec, motif_key, main_image, front_image, back_image, side_image,
      gallery_json, customizer_enabled, active, featured, best_seller, new_arrival, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?, ?, ?)`,
  );

  const insertVariant = db.prepare(
    `INSERT INTO product_variants (
      id, product_id, color_name, color_hex, size, sku, price_override, stock, low_stock_threshold,
      color_image_front, color_image_back, available
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 5, '', '', 1)`,
  );

  products.forEach((p, pIdx) => {
    const gallery = JSON.stringify([p.main_image, FLATLAY_IMAGE]);
    insertProd.run(
      p.id,
      p.slug,
      p.name,
      p.description,
      p.base_price,
      p.discount_price,
      p.sku_prefix,
      p.collection_id,
      p.gender,
      p.fit,
      p.fabric_spec,
      p.motif_key,
      p.main_image,
      p.main_image,
      p.main_image,
      FLATLAY_IMAGE,
      gallery,
      p.featured,
      p.best_seller,
      p.new_arrival,
      now,
      now,
    );

    p.colors.forEach((color, cIdx) => {
      sizes.forEach((size, sIdx) => {
        const variantId = `var-${p.id}-${cIdx}-${sIdx}`;
        const sku = `${generateSku(p.sku_prefix, color.name, size)}`;
        // Realistic deterministic stock including a few low-stock & out-of-stock variants for admin alerts
        let stock = ((pIdx + cIdx + sIdx) * 7 + 9) % 24 + 4;
        if (size === 'XXXL' && cIdx === p.colors.length - 1) stock = 0;
        else if (size === 'XS' && pIdx % 3 === 0) stock = 2;
        else if (size === 'XXL' && cIdx === 0) stock = 3;
        const priceOverride = size === 'XXXL' ? p.base_price + 400 : null;
        insertVariant.run(variantId, p.id, color.name, color.hex, size, sku, priceOverride, stock);
      });
    });
  });

  // Seed discount codes
  const insertDiscount = db.prepare(
    `INSERT INTO discount_codes (id, code, type, value, min_order, starts_at, ends_at, usage_count, active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, ?)`,
  );
  insertDiscount.run('disc-1', 'FELLOW10', 'percentage', 10, 4000, null, null, now);
  insertDiscount.run('disc-2', 'COLOMBO1500', 'fixed', 1500, 10000, null, null, now);
}

/**
 * Idempotently enriches any existing or freshly seeded database with:
 * - Galaxy Blue (#123B8C) variants on every existing product missing it
 * - Complete Men's Printed T-Shirt Collection (12 distinct styles)
 * - Complete Women's Printed T-Shirt Collection (8 distinct styles, dedicated female model visuals)
 * - Multi-collection assignments in product_collections (zero duplicates)
 */
function seedEnhancedCatalog(db: DatabaseSync): void {
  const now = new Date().toISOString();
  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

  // 1. Ensure Galaxy Blue exists as a real variant colour on every existing product
  const existingProducts = db
    .prepare(`SELECT id, sku_prefix, base_price FROM products`)
    .all() as Array<{ id: string; sku_prefix: string; base_price: number }>;

  const hasGalaxy = db.prepare(
    `SELECT 1 FROM product_variants WHERE product_id = ? AND LOWER(color_name) = 'galaxy blue' LIMIT 1`,
  );
  const insertVarIgnore = db.prepare(
    `INSERT OR IGNORE INTO product_variants (
      id, product_id, color_name, color_hex, size, sku, price_override, stock, low_stock_threshold,
      color_image_front, color_image_back, available
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 5, '', '', 1)`,
  );

  for (const prod of existingProducts) {
    if (!hasGalaxy.get(prod.id)) {
      sizes.forEach((sz, sIdx) => {
        const sku = `${generateSku(prod.sku_prefix, 'Galaxy Blue', sz)}`;
        const priceOverride = sz === 'XXXL' ? prod.base_price + 400 : null;
        const stock = sz === 'XXXL' ? 4 : 8 + (sIdx % 7);
        insertVarIgnore.run(
          `var-${prod.id}-gblue-${sIdx}`,
          prod.id,
          'Galaxy Blue',
          '#123B8C',
          sz,
          sku,
          priceOverride,
          stock,
        );
      });
    }
  }

  // 2. Ensure core multi-collection mappings for existing 12 products
  const insertJoin = db.prepare(
    `INSERT OR IGNORE INTO product_collections (product_id, collection_id) VALUES (?, ?)`,
  );
  const existingJoins: Array<[string, string[]]> = [
    ['prod-fellow-orig', ['col-unisex', 'col-men', 'col-women']],
    ['prod-galaxy-orbit', ['col-men', 'col-unisex']],
    ['prod-tokyo-wave', ['col-japanese', 'col-men', 'col-unisex']],
    ['prod-kandyan-lion', ['col-srilankan', 'col-men']],
    ['prod-women-boyfriend', ['col-women']],
    ['prod-women-cropped', ['col-women']],
    ['prod-seoul-minimal', ['col-korean', 'col-unisex', 'col-men', 'col-women']],
    ['prod-dragon-ink', ['col-chinese', 'col-men']],
    ['prod-mecha-ronin', ['col-anime', 'col-men', 'col-unisex']],
    ['prod-colombo-palm', ['col-srilankan', 'col-unisex', 'col-men']],
    ['prod-studio-essential', ['col-unisex', 'col-men', 'col-women']],
    ['prod-men-regular', ['col-men']],
  ];
  for (const [pid, colIds] of existingJoins) {
    const exists = db.prepare(`SELECT 1 FROM products WHERE id = ?`).get(pid);
    if (!exists) continue;
    for (const cid of colIds) {
      const colExists = db.prepare(`SELECT 1 FROM collections WHERE id = ?`).get(cid);
      if (colExists) insertJoin.run(pid, cid);
    }
  }

  // 3. Add distinct Men's & Women's Printed T-Shirts idempotently
  interface ExtraProduct {
    id: string;
    slug: string;
    name: string;
    description: string;
    base_price: number;
    discount_price: number | null;
    sku_prefix: string;
    collection_id: string;
    collection_ids: string[];
    gender: 'men' | 'women' | 'unisex';
    fit: string;
    fabric_spec: string;
    motif_key: MotifKey;
    main_image: string;
    back_image: string;
    featured: number;
    best_seller: number;
    new_arrival: number;
    colors: Array<{ name: string; hex: string }>;
  }

  const fullPalette = [
    { name: 'Black', hex: '#0D0F14' },
    { name: 'White', hex: '#F3F5F8' },
    { name: 'Navy Blue', hex: '#10203F' },
    { name: 'Galaxy Blue', hex: '#123B8C' },
    { name: 'Grey', hex: '#4B5563' },
    { name: 'Beige', hex: '#CBBBA0' },
  ];

  const extraProducts: ExtraProduct[] = [
    // --- MEN'S EXPANDED PRINTED COLLECTION ---
    {
      id: 'prod-men-tokyo-night',
      slug: 'tokyo-night-neon-district-tee',
      name: 'Tokyo Night District Graphic Tee',
      description:
        'Inspired by rain-lit Shibuya alleys after midnight. Sharp architectural typography and vertical horizon framing on heavyweight 285 GSM cotton.',
      base_price: 6900,
      discount_price: null,
      sku_prefix: 'FLW-TKNT',
      collection_id: 'col-men',
      collection_ids: ['col-men', 'col-japanese'],
      gender: 'men',
      fit: 'Oversized',
      fabric_spec: '285 GSM Heavyweight Combed Cotton',
      motif_key: 'tokyo-night',
      main_image: MENS_IMAGE,
      back_image: JAPANESE_IMAGE,
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      colors: fullPalette,
    },
    {
      id: 'prod-men-abstract-type',
      slug: 'abstract-kinetic-type-tee',
      name: 'Abstract Kinetic Typography Tee',
      description:
        'Architectural stacked lettering balanced with clean negative space across chest and back. Relaxed shoulder pitch built for clean layering.',
      base_price: 6100,
      discount_price: 5450,
      sku_prefix: 'FLW-ABTY',
      collection_id: 'col-men',
      collection_ids: ['col-men', 'col-unisex'],
      gender: 'men',
      fit: 'Relaxed Fit',
      fabric_spec: '265 GSM Ring-Spun Organic Cotton',
      motif_key: 'abstract-type',
      main_image: MENS_IMAGE,
      back_image: SRILANKAN_IMAGE,
      featured: 0,
      best_seller: 1,
      new_arrival: 1,
      colors: fullPalette,
    },
    {
      id: 'prod-men-minimal-chest',
      slug: 'monolith-minimal-chest-logo-tee',
      name: 'Monolith Minimal Chest Logo Tee',
      description:
        'Quiet luxury streetwear cut in a sharper regular silhouette with a crisp tonal chest emblem and clean matte ribbed neckline.',
      base_price: 5200,
      discount_price: null,
      sku_prefix: 'FLW-MNCH',
      collection_id: 'col-men',
      collection_ids: ['col-men', 'col-korean'],
      gender: 'men',
      fit: 'Regular Fit',
      fabric_spec: '250 GSM Mercerized Combed Cotton',
      motif_key: 'minimal-chest',
      main_image: MENS_IMAGE,
      back_image: SRILANKAN_IMAGE,
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      colors: fullPalette,
    },
    {
      id: 'prod-men-back-statement',
      slug: 'sovereign-statement-back-print-tee',
      name: 'Sovereign Statement Back Print Tee',
      description:
        'Minimal left-chest signature opening into a full-scale architectural editorial back print engineered in crisp high-density ice blue and white ink.',
      base_price: 6850,
      discount_price: null,
      sku_prefix: 'FLW-BKST',
      collection_id: 'col-men',
      collection_ids: ['col-men'],
      gender: 'men',
      fit: 'Oversized Boxy',
      fabric_spec: '295 GSM Luxury Heavyweight Cotton',
      motif_key: 'back-statement',
      main_image: MENS_IMAGE,
      back_image: SRILANKAN_IMAGE,
      featured: 1,
      best_seller: 0,
      new_arrival: 1,
      colors: fullPalette,
    },
    {
      id: 'prod-men-vintage-street',
      slug: 'archive-vintage-street-tee',
      name: 'Archive 99 Vintage Street Tee',
      description:
        'Soft pigment-washed feel with heritage collegiate streetwear framing and subtle distressed editorial crest.',
      base_price: 6350,
      discount_price: 5600,
      sku_prefix: 'FLW-VNTG',
      collection_id: 'col-men',
      collection_ids: ['col-men', 'col-unisex'],
      gender: 'men',
      fit: 'Relaxed Fit',
      fabric_spec: '275 GSM Washed Heavyweight Jersey',
      motif_key: 'vintage-street',
      main_image: MENS_IMAGE,
      back_image: SRILANKAN_IMAGE,
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      colors: fullPalette,
    },
    // --- WOMEN'S DEDICATED PRINTED COLLECTION (FEMALE MODEL ONLY) ---
    {
      id: 'prod-women-galaxy-halo',
      slug: 'aurora-galaxy-halo-womens-tee',
      name: 'Aurora Galaxy Halo Women’s Tee',
      description:
        'Dedicated women’s oversized drape pairing deep space orbital lines with soft 255 GSM combed jersey and clean ice-blue accents.',
      base_price: 5800,
      discount_price: null,
      sku_prefix: 'FLW-WGLX',
      collection_id: 'col-women',
      collection_ids: ['col-women', 'col-unisex'],
      gender: 'women',
      fit: 'Oversized',
      fabric_spec: '255 GSM Soft-Touch Combed Cotton',
      motif_key: 'nova-halo',
      main_image: WOMENS_IMAGE,
      back_image: WOMENS_IMAGE,
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      colors: fullPalette,
    },
    {
      id: 'prod-women-tokyo-blossom',
      slug: 'kyoto-cyber-blossom-womens-tee',
      name: 'Kyoto Cyber Blossom Tee',
      description:
        'Original fine-line botanical geometry blended with Tokyo street restraint. Tailored boxy-cropped cut made to sit naturally at the waist.',
      base_price: 6150,
      discount_price: 5400,
      sku_prefix: 'FLW-WKYT',
      collection_id: 'col-women',
      collection_ids: ['col-women', 'col-japanese'],
      gender: 'women',
      fit: 'Cropped Relaxed',
      fabric_spec: '245 GSM Breathable Organic Cotton',
      motif_key: 'cyber-blossom',
      main_image: WOMENS_IMAGE,
      back_image: WOMENS_IMAGE,
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      colors: fullPalette,
    },
    {
      id: 'prod-women-seoul-edit',
      slug: 'seongsu-minimal-womens-tee',
      name: 'Seongsu Minimal Grid Women’s Tee',
      description:
        'Gallery-clean Korean proportions in silky mercerized cotton with hairline architectural back print and refined sleeve pitch.',
      base_price: 5600,
      discount_price: null,
      sku_prefix: 'FLW-WSEL',
      collection_id: 'col-women',
      collection_ids: ['col-women', 'col-korean'],
      gender: 'women',
      fit: 'Relaxed Fit',
      fabric_spec: '250 GSM Mercerized Cotton',
      motif_key: 'seoul-minimal',
      main_image: WOMENS_IMAGE,
      back_image: WOMENS_IMAGE,
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      colors: fullPalette,
    },
    {
      id: 'prod-women-anime-ronin',
      slug: 'luna-ronin-anime-womens-tee',
      name: 'Luna Ronin Original Anime Tee',
      description:
        'Original in-house cyber-wanderer line artwork adapted for an effortless oversized women’s silhouette with soft discharge ink.',
      base_price: 6400,
      discount_price: null,
      sku_prefix: 'FLW-WARN',
      collection_id: 'col-women',
      collection_ids: ['col-women', 'col-anime'],
      gender: 'women',
      fit: 'Oversized',
      fabric_spec: '260 GSM Heavyweight Soft Cotton',
      motif_key: 'mecha-ronin',
      main_image: WOMENS_IMAGE,
      back_image: WOMENS_IMAGE,
      featured: 0,
      best_seller: 1,
      new_arrival: 1,
      colors: fullPalette,
    },
    {
      id: 'prod-women-lotus-crest',
      slug: 'colombo-lotus-crest-womens-tee',
      name: 'Colombo Lotus Crest Women’s Tee',
      description:
        'Sri Lankan heritage geometry reimagined as a sleek fine-line emblem in silver and ice blue. Softly contoured everyday fitted cut.',
      base_price: 5900,
      discount_price: 5150,
      sku_prefix: 'FLW-WLTS',
      collection_id: 'col-women',
      collection_ids: ['col-women', 'col-srilankan'],
      gender: 'women',
      fit: 'Fitted',
      fabric_spec: '235 GSM Luxury Sri Lankan Cotton',
      motif_key: 'lotus-crest',
      main_image: WOMENS_IMAGE,
      back_image: WOMENS_IMAGE,
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      colors: fullPalette,
    },
    {
      id: 'prod-women-abstract',
      slug: 'velvet-line-abstract-womens-tee',
      name: 'Lineform Abstract Typography Tee',
      description:
        'Sculpted editorial typography tailored with slightly dropped sleeves and crisp ribbed collar for polished monochrome styling.',
      base_price: 5450,
      discount_price: null,
      sku_prefix: 'FLW-WABT',
      collection_id: 'col-women',
      collection_ids: ['col-women'],
      gender: 'women',
      fit: 'Relaxed Fit',
      fabric_spec: '245 GSM Combed Cotton Jersey',
      motif_key: 'abstract-type',
      main_image: WOMENS_IMAGE,
      back_image: WOMEN_BACK_STUDIO,
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      colors: fullPalette,
    },
    // --- PHASE 2: 7 BRAND-NEW DISTINCT MEN'S EDITORIAL TEES ---
    {
      id: 'prod-men-cyber-grid',
      slug: 'sector-09-cyber-grid-tee',
      name: 'Sector 09 Cyber Grid Heavyweight Tee',
      description:
        'Futuristic wireframe coordinate grid and electric blue focal reticle screen-printed across heavyweight drop-shoulder cotton.',
      base_price: 6950,
      discount_price: null,
      sku_prefix: 'FLW-CYBG',
      collection_id: 'col-men',
      collection_ids: ['col-men', 'col-anime'],
      gender: 'men',
      fit: 'Oversized',
      fabric_spec: '295 GSM Heavyweight Combed Cotton',
      motif_key: 'cyber-grid',
      main_image: MEN_FRONT_STUDIO,
      back_image: MEN_BACK_STUDIO,
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Midnight Blue', hex: '#091326' },
        { name: 'Galaxy Blue', hex: '#123B8C' },
        { name: 'Charcoal', hex: '#232830' },
        { name: 'Cream', hex: '#EDE6D6' },
        { name: 'White', hex: '#F3F5F8' },
      ],
    },
    {
      id: 'prod-men-brutalist',
      slug: 'monolith-brutalist-arch-tee',
      name: 'Monolith Brutalist Architecture Tee',
      description:
        'Architectural concrete tower geometry distilled into crisp vector elevation lines with ice-blue structural core.',
      base_price: 6400,
      discount_price: 5650,
      sku_prefix: 'FLW-BRTL',
      collection_id: 'col-men',
      collection_ids: ['col-men', 'col-korean'],
      gender: 'men',
      fit: 'Oversized Boxy',
      fabric_spec: '285 GSM Organic Heavyweight Jersey',
      motif_key: 'brutalist-arch',
      main_image: MEN_FRONT_STUDIO,
      back_image: MEN_BACK_STUDIO,
      featured: 0,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'Cream', hex: '#EDE6D6' },
        { name: 'Charcoal', hex: '#232830' },
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Forest Green', hex: '#16382C' },
        { name: 'Slate Steel', hex: '#3A4C66' },
      ],
    },
    {
      id: 'prod-men-y2k-chrome',
      slug: 'hyper-2k-starburst-tee',
      name: 'Hyper 2K Chrome Starburst Tee',
      description:
        'High-energy Y2K orbital starburst emblem balancing bold late-90s nostalgia with sleek monochrome luxury tailoring.',
      base_price: 6600,
      discount_price: null,
      sku_prefix: 'FLW-Y2KC',
      collection_id: 'col-men',
      collection_ids: ['col-men', 'col-unisex'],
      gender: 'men',
      fit: 'Oversized',
      fabric_spec: '280 GSM Heavyweight Ring-Spun Cotton',
      motif_key: 'y2k-chrome',
      main_image: MEN_FRONT_STUDIO,
      back_image: MEN_BACK_STUDIO,
      featured: 0,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'Black', hex: '#0D0F14' },
        { name: 'White', hex: '#F3F5F8' },
        { name: 'Galaxy Blue', hex: '#123B8C' },
        { name: 'Burgundy', hex: '#5C1628' },
        { name: 'Grey', hex: '#647082' },
      ],
    },
    {
      id: 'prod-men-future-kinetic',
      slug: 'velocity-kinetic-type-tee',
      name: 'Velocity Kinetic Typography Tee',
      description:
        'Sweeping italic futuristic wordmark layered in solid white and hairline electric blue outline on structured cotton.',
      base_price: 6200,
      discount_price: null,
      sku_prefix: 'FLW-KNET',
      collection_id: 'col-men',
      collection_ids: ['col-men'],
      gender: 'men',
      fit: 'Regular Fit',
      fabric_spec: '260 GSM Smooth Mercerized Cotton',
      motif_key: 'future-kinetic',
      main_image: MEN_FRONT_STUDIO,
      back_image: MEN_BACK_STUDIO,
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      colors: [
        { name: 'Navy Blue', hex: '#10203F' },
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Cream', hex: '#EDE6D6' },
        { name: 'Slate Steel', hex: '#3A4C66' },
        { name: 'White', hex: '#F3F5F8' },
      ],
    },
    {
      id: 'prod-men-tokyo-shrine',
      slug: 'kyoto-gate-torii-tee',
      name: 'Kyoto Gate Minimalist Tee',
      description:
        'Clean architectural Torii gate silhouette framed inside a subtle lunar ring — refined Japanese streetwear restraint.',
      base_price: 6900,
      discount_price: 5950,
      sku_prefix: 'FLW-SHRN',
      collection_id: 'col-men',
      collection_ids: ['col-men', 'col-japanese'],
      gender: 'men',
      fit: 'Oversized',
      fabric_spec: '290 GSM Heavyweight Organic Cotton',
      motif_key: 'tokyo-shrine',
      main_image: MEN_FRONT_STUDIO,
      back_image: MEN_BACK_STUDIO,
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'Cream', hex: '#EDE6D6' },
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Burgundy', hex: '#5C1628' },
        { name: 'Forest Green', hex: '#16382C' },
        { name: 'Navy Blue', hex: '#10203F' },
      ],
    },
    {
      id: 'prod-men-eclipse-geo',
      slug: 'umbra-eclipse-geometric-tee',
      name: 'Umbra Eclipse Geometric Tee',
      description:
        'Opposing solid and ringed spheres forming a modern solar eclipse composition with minimalist archive coordinates.',
      base_price: 5850,
      discount_price: null,
      sku_prefix: 'FLW-UMBR',
      collection_id: 'col-men',
      collection_ids: ['col-men', 'col-korean'],
      gender: 'men',
      fit: 'Relaxed Fit',
      fabric_spec: '265 GSM Combed Cotton Jersey',
      motif_key: 'eclipse-geo',
      main_image: MEN_FRONT_STUDIO,
      back_image: MEN_BACK_STUDIO,
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      colors: [
        { name: 'Charcoal', hex: '#232830' },
        { name: 'Black', hex: '#0D0F14' },
        { name: 'White', hex: '#F3F5F8' },
        { name: 'Beige', hex: '#C8B9A6' },
        { name: 'Galaxy Blue', hex: '#123B8C' },
      ],
    },
    {
      id: 'prod-men-atelier-crest',
      slug: 'atelier-monogram-crest-tee',
      name: 'Atelier Monogram Crest Tee',
      description:
        'Luxury serif crest emblem pairing the iconic FELLOW F monogram with tailored architectural double-needle construction.',
      base_price: 6750,
      discount_price: null,
      sku_prefix: 'FLW-ATLR',
      collection_id: 'col-men',
      collection_ids: ['col-men', 'col-unisex'],
      gender: 'men',
      fit: 'Regular Fit',
      fabric_spec: '280 GSM Luxury Export Cotton',
      motif_key: 'atelier-crest',
      main_image: MEN_FRONT_STUDIO,
      back_image: MEN_BACK_STUDIO,
      featured: 0,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'Forest Green', hex: '#16382C' },
        { name: 'Burgundy', hex: '#5C1628' },
        { name: 'Midnight Blue', hex: '#091326' },
        { name: 'Cream', hex: '#EDE6D6' },
        { name: 'Black', hex: '#0D0F14' },
      ],
    },
    // --- PHASE 2: 7 BRAND-NEW DISTINCT WOMEN'S EDITORIAL TEES (100% FEMALE MODELS) ---
    {
      id: 'prod-women-botanical',
      slug: 'flora-botanical-fern-womens-tee',
      name: 'Flora Botanical Fine-Line Tee',
      description:
        'Delicate botanical frond illustration drawn in continuous fine-line strokes across silky soft 245 GSM combed cotton.',
      base_price: 5900,
      discount_price: 5200,
      sku_prefix: 'FLW-WFLR',
      collection_id: 'col-women',
      collection_ids: ['col-women'],
      gender: 'women',
      fit: 'Oversized',
      fabric_spec: '245 GSM Soft Organic Cotton',
      motif_key: 'botanical-fern',
      main_image: WOMEN_HERO_STUDIO,
      back_image: WOMEN_BACK_STUDIO,
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'Cream', hex: '#EDE6D6' },
        { name: 'Forest Green', hex: '#16382C' },
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Beige', hex: '#C8B9A6' },
        { name: 'White', hex: '#F3F5F8' },
      ],
    },
    {
      id: 'prod-women-lunar',
      slug: 'selene-lunar-phase-womens-tee',
      name: 'Selene Lunar Phase Cropped Tee',
      description:
        'Minimalist celestial moon-phase sequence across a flattering boxy cropped silhouette engineered for high-waisted denim.',
      base_price: 5600,
      discount_price: null,
      sku_prefix: 'FLW-WSLN',
      collection_id: 'col-women',
      collection_ids: ['col-women', 'col-korean'],
      gender: 'women',
      fit: 'Cropped Relaxed',
      fabric_spec: '240 GSM Breathable Combed Jersey',
      motif_key: 'lunar-phase',
      main_image: WOMEN_CROPPED_STUDIO,
      back_image: WOMEN_BACK_STUDIO,
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'Charcoal', hex: '#232830' },
        { name: 'Midnight Blue', hex: '#091326' },
        { name: 'Galaxy Blue', hex: '#123B8C' },
        { name: 'Cream', hex: '#EDE6D6' },
        { name: 'Black', hex: '#0D0F14' },
      ],
    },
    {
      id: 'prod-women-iris',
      slug: 'wild-iris-editorial-womens-tee',
      name: 'Wild Iris Editorial Women’s Tee',
      description:
        'Expressive botanical iris line study blending quiet Parisian gallery elegance with relaxed oversized streetwear proportions.',
      base_price: 6100,
      discount_price: null,
      sku_prefix: 'FLW-WIRS',
      collection_id: 'col-women',
      collection_ids: ['col-women'],
      gender: 'women',
      fit: 'Oversized',
      fabric_spec: '250 GSM Mercerized Cotton',
      motif_key: 'wild-iris',
      main_image: WOMENS_IMAGE,
      back_image: WOMEN_BACK_STUDIO,
      featured: 0,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'White', hex: '#F3F5F8' },
        { name: 'Burgundy', hex: '#5C1628' },
        { name: 'Slate Steel', hex: '#3A4C66' },
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Cream', hex: '#EDE6D6' },
      ],
    },
    {
      id: 'prod-women-crane',
      slug: 'tsuru-kyoto-crane-womens-tee',
      name: 'Tsuru Kyoto Origami Crane Tee',
      description:
        'Japanese-inspired geometric paper crane encircled by a fine dotted orbital halo on airy soft-touch jersey.',
      base_price: 6250,
      discount_price: 5450,
      sku_prefix: 'FLW-WTSR',
      collection_id: 'col-women',
      collection_ids: ['col-women', 'col-japanese'],
      gender: 'women',
      fit: 'Relaxed Fit',
      fabric_spec: '245 GSM Soft Japanese-Weave Cotton',
      motif_key: 'kyoto-crane',
      main_image: WOMEN_HERO_STUDIO,
      back_image: WOMEN_BACK_STUDIO,
      featured: 0,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'Cream', hex: '#EDE6D6' },
        { name: 'Navy Blue', hex: '#10203F' },
        { name: 'Galaxy Blue', hex: '#123B8C' },
        { name: 'Beige', hex: '#C8B9A6' },
        { name: 'Black', hex: '#0D0F14' },
      ],
    },
    {
      id: 'prod-women-y2k-angel',
      slug: 'seraph-y2k-wing-cropped-tee',
      name: 'Seraph 2000 Y2K Cropped Tee',
      description:
        'Trendy symmetrical Y2K chrome-wing star emblem cut into a contemporary cropped boxy fit with thick ribbed neckline.',
      base_price: 5750,
      discount_price: null,
      sku_prefix: 'FLW-WSRP',
      collection_id: 'col-women',
      collection_ids: ['col-women', 'col-anime'],
      gender: 'women',
      fit: 'Cropped Relaxed',
      fabric_spec: '240 GSM Combed Cotton Jersey',
      motif_key: 'y2k-angel',
      main_image: WOMEN_CROPPED_STUDIO,
      back_image: WOMEN_BACK_STUDIO,
      featured: 1,
      best_seller: 1,
      new_arrival: 1,
      colors: [
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Charcoal', hex: '#232830' },
        { name: 'White', hex: '#F3F5F8' },
        { name: 'Burgundy', hex: '#5C1628' },
        { name: 'Galaxy Blue', hex: '#123B8C' },
      ],
    },
    {
      id: 'prod-women-velvet-type',
      slug: 'poesie-nocturne-serif-womens-tee',
      name: 'Poésie Nocturne Serif Tee',
      description:
        'Refined italic editorial typography inspired by modern couture print houses. Designed with effortless fluid shoulder drape.',
      base_price: 5500,
      discount_price: null,
      sku_prefix: 'FLW-WPSE',
      collection_id: 'col-women',
      collection_ids: ['col-women', 'col-korean'],
      gender: 'women',
      fit: 'Fitted',
      fabric_spec: '235 GSM Silky Mercerized Cotton',
      motif_key: 'velvet-type',
      main_image: WOMENS_IMAGE,
      back_image: WOMEN_BACK_STUDIO,
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      colors: [
        { name: 'Burgundy', hex: '#5C1628' },
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Cream', hex: '#EDE6D6' },
        { name: 'Forest Green', hex: '#16382C' },
        { name: 'White', hex: '#F3F5F8' },
      ],
    },
    {
      id: 'prod-women-aura-wave',
      slug: 'aura-flow-minimal-womens-tee',
      name: 'Aura Flow Contour Women’s Tee',
      description:
        'Fluid harmonic wave contours balancing calm gallery minimalism with a crisp relaxed silhouette built for daily rotation.',
      base_price: 5650,
      discount_price: 4950,
      sku_prefix: 'FLW-WAUR',
      collection_id: 'col-women',
      collection_ids: ['col-women'],
      gender: 'women',
      fit: 'Oversized',
      fabric_spec: '250 GSM Soft-Touch Combed Cotton',
      motif_key: 'aura-wave',
      main_image: WOMEN_CROPPED_STUDIO,
      back_image: WOMEN_BACK_STUDIO,
      featured: 0,
      best_seller: 0,
      new_arrival: 1,
      colors: [
        { name: 'Slate Steel', hex: '#3A4C66' },
        { name: 'Galaxy Blue', hex: '#123B8C' },
        { name: 'White', hex: '#F3F5F8' },
        { name: 'Black', hex: '#0D0F14' },
        { name: 'Beige', hex: '#C8B9A6' },
      ],
    },
  ];

  const insertProdIgnore = db.prepare(
    `INSERT OR IGNORE INTO products (
      id, slug, name, description, base_price, discount_price, sku_prefix, collection_id,
      gender, fit, fabric_spec, motif_key, main_image, front_image, back_image, side_image,
      gallery_json, customizer_enabled, active, featured, best_seller, new_arrival, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?, ?, ?)`,
  );

  const colCheck = db.prepare(`SELECT 1 FROM collections WHERE id = ?`);
  const prodCheck = db.prepare(`SELECT 1 FROM products WHERE id = ?`);

  extraProducts.forEach((p, pIdx) => {
    if (!colCheck.get(p.collection_id)) return;
    const gallery = JSON.stringify([p.main_image, p.back_image, FLATLAY_IMAGE]);
    insertProdIgnore.run(
      p.id,
      p.slug,
      p.name,
      p.description,
      p.base_price,
      p.discount_price,
      p.sku_prefix,
      p.collection_id,
      p.gender,
      p.fit,
      p.fabric_spec,
      p.motif_key,
      p.main_image,
      p.main_image,
      p.back_image,
      FLATLAY_IMAGE,
      gallery,
      p.featured,
      p.best_seller,
      p.new_arrival,
      now,
      now,
    );

    if (!prodCheck.get(p.id)) return;

    for (const cid of p.collection_ids) {
      if (colCheck.get(cid)) insertJoin.run(p.id, cid);
    }

    p.colors.forEach((color, cIdx) => {
      sizes.forEach((size, sIdx) => {
        const variantId = `var-${p.id}-${cIdx}-${sIdx}`;
        const sku = `${generateSku(p.sku_prefix, color.name, size)}`;
        let stock = ((pIdx + cIdx + sIdx + 3) * 5 + 7) % 20 + 4;
        if (size === 'XXXL' && cIdx === p.colors.length - 1) stock = 0;
        else if (size === 'XS' && pIdx % 4 === 0) stock = 3;
        const priceOverride = size === 'XXXL' ? p.base_price + 400 : null;
        insertVarIgnore.run(variantId, p.id, color.name, color.hex, size, sku, priceOverride, stock);
      });
    });
  });

  // 4. Idempotently upgrade Men's/Women's collection hero photography & 12-shade 3D studio palette
  db.prepare(`UPDATE collections SET banner_image = ? WHERE id = 'col-men' AND banner_image = ?`).run(
    MEN_FRONT_STUDIO,
    MENS_IMAGE,
  );
  db.prepare(`UPDATE collections SET banner_image = ? WHERE id = 'col-women' AND banner_image = ?`).run(
    WOMEN_HERO_STUDIO,
    WOMENS_IMAGE,
  );

  const currentSettings = getStoreSettings(db);
  const settingsPatch: Partial<StoreSettings> = {};
  if ((currentSettings.customizerColors?.length || 0) < 12) {
    settingsPatch.customizerColors = DEFAULT_STORE_SETTINGS.customizerColors;
  }
  if (!currentSettings.campaignVideoPoster || currentSettings.campaignVideoPoster === FLATLAY_IMAGE) {
    settingsPatch.campaignVideoPoster = FABRIC_MACRO_DARK;
  }
  if (Object.keys(settingsPatch).length > 0) {
    saveStoreSettings(db, settingsPatch);
  }
}
