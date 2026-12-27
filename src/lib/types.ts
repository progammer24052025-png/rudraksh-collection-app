// ─────────────────────────────────────────────────────────────
// Canonical data model — every record lives in Firebase Realtime
// Database under /{DB_ROOT}/...  There is no SQL database.
// ─────────────────────────────────────────────────────────────

export type ProductStatus = "active" | "draft" | "archived";
export type OrderStatus = "placed" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type PaymentMethod = "cod" | "razorpay";

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
  description?: string | null;
  status: "active" | "hidden";
  sort_order?: number;
  /**
   * Categories this brand sells in. A brand may sit in several — detected from
   * the bio, then editable by hand in Admin → Catalog → Brands.
   */
  category_slugs?: string[];
  category_names?: string[];
  /** `auto` = filled by the classifier, `manual` = chosen by an admin. */
  category_source?: "auto" | "manual" | null;
  category_updated_at?: string;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  /**
   * Departments this category hangs under. Empty/undefined means top level.
   * "Everyday Essentials" can sit under Men, Women and Kids at once.
   */
  parent_slugs?: string[];
  /** Legacy single-parent value written by older records. */
  parent_slug?: string | null;
  image?: string | null;
  description?: string | null;
  status: "active" | "hidden";
  sort_order?: number;
  created_at: string;
  updated_at?: string;
}

export interface ProductColor {
  name: string;
  hex: string;
  /** Photos of the piece in this colour; the product's own photos are used when empty. */
  images?: string[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand_id: string | null;
  brand_name?: string;
  brand_slug?: string;
  category_id: string | null;
  category_name?: string;
  category_slug?: string;
  description: string;
  price: number;
  sale_price: number | null;
  sku: string | null;
  sizes: string[];
  colors: ProductColor[];
  images: string[];
  /**
   * Transparent cut-out of the piece, generated in the browser from the cover
   * photo. The rail hangs this instead of framing the photo.
   */
  image_cutout?: string | null;
  fabric: string | null;
  care: string | null;
  stock: number;
  status: ProductStatus;
  is_featured: boolean;
  is_new: boolean;
  /** Legacy flag kept for older records. */
  is_sample?: boolean;
  /** Average of verified-buyer reviews, written by the server. */
  rating?: number;
  /** How many verified-buyer reviews the average is based on. */
  rating_count?: number;
  /** Units sold through server-written orders. */
  sold_count?: number;
  /** When this product was included in a new-arrival email, if it has been. */
  announced_at?: string | null;
  tags?: string[];
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  brand: string;
  size: string;
  color: string;
  quantity: number;
  price: number;
  image: string;
  /** Set when this line was cancelled after the order was placed. */
  cancelled?: boolean;
  cancelled_at?: string;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  phone: string;
  email: string | null;
  address: string;
  city: string;
  state: string;
  pincode: string;
  items: OrderItem[];
  subtotal: number;
  discount?: number;
  taxable_base?: number;
  tax?: number;
  tax_rate?: number;
  coupon_code?: string | null;
  shipping: number;
  total: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  /** Set only for verified online payments. */
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  order_status: OrderStatus;
  notes?: string | null;
  /**
   * True when the browser wrote this order because the server could not. Its
   * prices and total were not verified server-side — check them before dispatch.
   */
  client_written?: boolean;
  /** Straight-line km from the store, when the delivery charge was distance-based. */
  delivery_distance_km?: number | null;
  /**
   * Rupees still owed back to the customer for cancelled items on a paid
   * order. Cleared once the refund has been made.
   */
  refund_due?: number;
  cancel_reason?: string | null;
  cancelled_at?: string;
  /** True when the server removed these units from stock for this order. */
  stock_decremented?: boolean;
  status_history: OrderStatusEvent[];
  created_at: string;
  updated_at: string;
}

/** Public, privacy-safe projection written next to every order. */
export interface OrderTracking {
  order_number: string;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  status_history: OrderStatusEvent[];
  phone_last4: string;
  total: number;
  created_at: string;
  updated_at: string;
}

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  phone: string | null;
  phoneVerified: boolean;
  addresses: Address[];
  /**
   * Email preferences. A missing value means "on": customers are subscribed to
   * new-arrival emails until they switch them off here or via the email link.
   */
  notifications?: { newProducts?: boolean };
  createdAt: string;
  updatedAt: string;
}

export interface AdminRecord {
  uid: string;
  email: string;
  name?: string;
  role: "owner" | "manager";
  created_at: string;
}

/** A photo of a model wearing the shop's clothes, and the pieces it shows. */
export interface LookPhoto {
  id: string;
  image: string;
  /** The products the model is wearing, in the order to list them. */
  product_ids: string[];
  caption?: string;
  active: boolean;
  sort: number;
  created_at?: string;
  updated_at?: string;
}

export interface StoreSettings {
  /** Model photos ("Worn by real people"), kept here so no new rules are needed. */
  lookbook?: Record<string, LookPhoto>;
  storeName?: string;
  tagline?: string;
  legalEntity?: string;
  address?: string;
  cityStatePincode?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  openingHours?: string;
  googleMapsUrl?: string;
  /** The shop's Google Maps listing link (Share → Copy link), for search engines. */
  googleBusinessUrl?: string;
  instagram?: string;
  freeShippingThreshold?: number;
  shippingFee?: number;
  codAvailable?: boolean;
  razorpayEnabled?: boolean;
  announcement?: string;
  /** The owner's own note beside "Today at the counter" on the home page. */
  counterNote?: string;
  /** The owner's own words for the Our Story page, in their voice. */
  storyNote?: string;
  /** The year the shop opened, if the owner has saved it. */
  foundedYear?: string;
  gstin?: string;
  pan?: string;
  cin?: string;
  tax?: {
    enabled?: boolean;
    /** Fraction, e.g. 0.05 = 5%. */
    rate?: number;
    /** True when catalogue prices already include GST. */
    inclusive?: boolean;
    label?: string;
  };
  /** Delivery charges by distance. See src/lib/shipping.ts. */
  shipping?: {
    distanceEnabled?: boolean;
    storePincode?: string;
    slabs?: Array<{ upToKm: number; fee: number }>;
    beyondFee?: number;
  };
  /** Switches for what the store does by itself. See src/lib/automation.ts. */
  automation?: {
    autoConfirmCod?: boolean;
    ownerOrderEmail?: boolean;
    dailyDigest?: boolean;
    reviewRequest?: boolean;
    newProductEmails?: boolean;
    lowStockThreshold?: number;
  };
  updated_at?: string;
}

export type CouponType = "percent" | "flat";

export interface Coupon {
  code: string;
  title: string;
  description?: string;
  type: CouponType;
  /** Percentage (0–100) for "percent", rupees for "flat". */
  value: number;
  min_order: number;
  /** 0 or undefined means unlimited. */
  max_uses?: number;
  used_count?: number;
  active: boolean;
  starts_at?: string | null;
  ends_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export type BannerPlacement = "home_offers" | "announcement" | "cart" | "festival_stage";

export interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  code?: string;
  image?: string;
  link: string;
  placement: BannerPlacement;
  product_ids?: string[];
  active: boolean;
  starts_at?: string | null;
  ends_at?: string | null;
  sort: number;
  created_at?: string;
  updated_at?: string;
}

export type ActivityType = "signin" | "order" | "wishlist" | "profile" | "coupon";

export interface ActivityEvent {
  id: string;
  type: ActivityType;
  label: string;
  meta?: string;
  href?: string;
  at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  uid: string | null;
  status: "new" | "read" | "replied";
  created_at: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  size: string;
  color: string;
}

/** A review from a customer whose order of this product was delivered. */
export interface Review {
  uid: string;
  name: string;
  rating: number;
  text: string;
  size?: string | null;
  order_number?: string | null;
  created_at: string;
  updated_at?: string;
}
