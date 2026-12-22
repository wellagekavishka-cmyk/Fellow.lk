export type UserRole = 'customer' | 'admin' | 'staff';

export type OrderStatus =
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Processing'
  | 'Printing'
  | 'Ready for Dispatch'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending Confirmation',
  'Confirmed',
  'Processing',
  'Printing',
  'Ready for Dispatch',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const GARMENT_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'] as const;
export type GarmentSize = (typeof GARMENT_SIZES)[number];

export type PrintAreaId =
  | 'left_chest'
  | 'right_chest'
  | 'center_chest'
  | 'upper_front'
  | 'lower_front'
  | 'full_front'
  | 'upper_back'
  | 'back_neck'
  | 'center_back'
  | 'lower_back'
  | 'full_back'
  | 'left_sleeve'
  | 'right_sleeve'
  | 'chest'; // legacy alias kept for backwards compatibility

export type GarmentSide = 'front' | 'back' | 'left_sleeve' | 'right_sleeve';

export type ShapeKind =
  | 'rect'
  | 'circle'
  | 'triangle'
  | 'line'
  | 'star'
  | 'diamond'
  | 'frame'
  | 'ring';

export type PrintMethod = 'DTG' | 'Screen Print' | 'Embroidery';

export type ArtworkReviewStatus = 'Pending Review' | 'Approved' | 'Needs Revision' | 'Rejected';

export type MotifKey =
  | 'fellow-original'
  | 'tokyo-wave'
  | 'tokyo-night'
  | 'seoul-minimal'
  | 'dragon-ink'
  | 'mecha-ronin'
  | 'kandyan-lion'
  | 'colombo-palm'
  | 'galaxy-orbit'
  | 'abstract-type'
  | 'vintage-street'
  | 'minimal-chest'
  | 'back-statement'
  | 'lotus-crest'
  | 'nova-halo'
  | 'cyber-blossom'
  | 'cyber-grid'
  | 'brutalist-arch'
  | 'y2k-chrome'
  | 'future-kinetic'
  | 'tokyo-shrine'
  | 'eclipse-geo'
  | 'atelier-crest'
  | 'botanical-fern'
  | 'lunar-phase'
  | 'wild-iris'
  | 'kyoto-crane'
  | 'y2k-angel'
  | 'velvet-type'
  | 'aura-wave'
  | 'studio-blank';

export interface AiEditRecord {
  id: string;
  design_id: string | null;
  original_url: string;
  edited_url: string;
  prompt: string;
  style: string;
  model: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  status: 'active' | 'blocked';
  created_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  city: string;
  postal_code: string;
  country: string;
  is_default: boolean;
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  description: string;
  banner_image: string;
  accent_hex: string;
  sort_order: number;
  published: boolean;
  product_count?: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  color_name: string;
  color_hex: string;
  size: string;
  sku: string;
  price_override: number | null;
  stock: number;
  low_stock_threshold: number;
  color_image_front: string;
  color_image_back: string;
  available: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  base_price: number;
  discount_price: number | null;
  sku_prefix: string;
  collection_id: string;
  collection_ids?: string[];
  collection_slug?: string;
  collection_slugs?: string[];
  collection_name?: string;
  gender: 'men' | 'women' | 'unisex';
  fit: string;
  fabric_spec: string;
  motif_key: MotifKey;
  main_image: string;
  front_image: string;
  back_image: string;
  side_image: string;
  video_url?: string;
  gallery: string[];
  customizer_enabled: boolean;
  active: boolean;
  featured: boolean;
  best_seller: boolean;
  new_arrival: boolean;
  created_at: string;
  updated_at: string;
  variants: ProductVariant[];
}

export interface LayerCrop {
  top: number;    // 0..0.45 fraction
  right: number;  // 0..0.45
  bottom: number; // 0..0.45
  left: number;   // 0..0.45
}

export interface CustomLayer {
  id: string;
  name?: string;
  type: 'text' | 'image' | 'shape';
  area: PrintAreaId;
  side: GarmentSide;
  x: number; // normalized 0..1 inside side print canvas
  y: number;
  scale: number;
  rotation: number; // degrees
  opacity: number; // 0..1
  visible?: boolean;
  locked?: boolean;
  flipX?: boolean;
  flipY?: boolean;
  crop?: LayerCrop;
  // Text props
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right';
  color?: string;
  letterSpacing?: number;
  // Image props
  src?: string;
  fileName?: string;
  originalAssetUrl?: string;
  aiEditId?: string;
  naturalWidth?: number;
  naturalHeight?: number;
  hasTransparency?: boolean;
  // Shape props
  shapeKind?: ShapeKind;
  fillColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
}

export interface FabricOption {
  id: string;
  label: string;
  description: string;
  surcharge: number;
}

export interface QuantityTier {
  minQty: number;
  percentOff: number;
  label: string;
}

export interface DeliveryMethod {
  id: string;
  label: string;
  description: string;
  fee: number;
  freeOver: number; // 0 disables free threshold
  eta: string;
  active: boolean;
}

export interface PricingConfig {
  baseCustomPrice: number;
  frontPrintFee: number;
  backPrintFee: number;
  leftSleevePrintFee: number;
  rightSleevePrintFee: number;
  additionalAreaFee: number;
  sizeSurcharges: Record<string, number>;
  colorSurcharges: Record<string, number>;
  enabledSizes: string[];
  fabricOptions: FabricOption[];
  printMethodSurcharges: Record<PrintMethod, number>;
  quantityTiers: QuantityTier[];
  deliveryMethods: DeliveryMethod[];
}

export interface PriceBreakdown {
  basePrice: number;
  sizeSurcharge: number;
  colorSurcharge: number;
  fabricSurcharge: number;
  printMethodSurcharge: number;
  frontPrintFee: number;
  backPrintFee: number;
  leftSleevePrintFee: number;
  rightSleevePrintFee: number;
  additionalAreaFee: number;
  activeSides: GarmentSide[];
  activeAreaCount: number;
  unitBaseTotal: number;
  unitPrintingTotal: number;
  unitTotal: number;
  productSubtotal: number;
  printingSubtotal: number;
  grossSubtotal: number;
  quantityDiscountPct: number;
  quantityDiscount: number;
  netSubtotal: number;
}

export interface CartCustomization {
  designId?: string;
  designName?: string;
  gender: 'male' | 'female';
  fit: string;
  fabricId?: string;
  fabricLabel?: string;
  printMethod?: PrintMethod;
  layers: CustomLayer[];
  frontPrintUrl?: string;
  backPrintUrl?: string;
  leftSleeveUrl?: string;
  rightSleeveUrl?: string;
  originalUploads?: string[];
  summary: string;
  priceBreakdown?: PriceBreakdown;
}

export interface CartItem {
  key: string;
  productId: string;
  variantId?: string;
  slug: string;
  name: string;
  colorName: string;
  colorHex: string;
  size: string;
  sku: string;
  unitPrice: number;
  printingCharge?: number;
  quantity: number;
  maxStock: number;
  motifKey: MotifKey;
  image: string;
  customization?: CartCustomization;
}

export interface SavedDesign {
  id: string;
  name: string;
  user_id: string | null;
  product_id: string | null;
  gender: 'male' | 'female';
  fit: string;
  fabric_id: string;
  print_method: PrintMethod;
  color_name: string;
  color_hex: string;
  size: string;
  layers: CustomLayer[];
  original_uploads: string[];
  front_print_file?: string;
  back_print_file?: string;
  left_sleeve_file?: string;
  right_sleeve_file?: string;
  artwork_status?: ArtworkReviewStatus;
  production_notes?: string;
  preview_snapshot?: string;
  ai_edits?: AiEditRecord[];
  created_at: string;
  updated_at?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string | null;
  product_name: string;
  color_name: string;
  color_hex: string;
  size: string;
  sku: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  customization: CartCustomization | null;
}

export interface Order {
  id: string;
  order_code: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address_line: string;
  state_province?: string;
  area?: string;
  building?: string;
  apartment?: string;
  city: string;
  postal_code: string;
  country: string;
  notes: string;
  delivery_method_id?: string;
  delivery_method_label?: string;
  subtotal: number;
  printing_total?: number;
  discount_code: string;
  discount_amount: number;
  shipping_fee: number;
  total: number;
  currency: string;
  status: OrderStatus;
  payment_status: 'Unpaid' | 'Confirmed' | 'Refunded';
  whatsapp_url: string;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface DiscountCode {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  min_order: number;
  starts_at: string | null;
  ends_at: string | null;
  usage_count: number;
  active: boolean;
  created_at: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  currency: string;
  whatsappNumber: string;
  whatsappUrl: string;
  contactEmail: string;
  contactLocation: string;
  shippingFee: number;
  freeShippingThreshold: number;
  storeAvailable: boolean;
  promoBanner: string;
  heroTitle: string;
  heroSubtitle: string;
  heroDescription: string;
  heroImage: string;
  heroVideoUrl: string;
  heroVideoPoster: string;
  campaignVideoUrl: string;
  campaignVideoPoster: string;
  brandStory: string;
  socialInstagram: string;
  socialTikTok: string;
  socialYoutube: string;
  customizerPrice: number;
  customizerEnabled: boolean;
  customizerColors: Array<{ name: string; hex: string }>;
  printAreas: Array<{ id: PrintAreaId; label: string; side: GarmentSide }>;
  pricingConfig: PricingConfig;
  aiEditingEnabled: boolean;
  aiDefaultStyle: string;
}

export interface AdminOverviewStats {
  totalOrders: number;
  todayOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  processingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalProducts: number;
  lowStockVariants: number;
  outOfStockVariants: number;
  totalCustomers: number;
  confirmedSales: number;
  pendingEnquiryValue: number;
}
