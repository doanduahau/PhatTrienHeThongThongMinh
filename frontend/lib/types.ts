// Kiểu dữ liệu trả về từ business service (:3000) — payload.data
export type CategorySpecKind = "select" | "text" | "number" | "boolean";

export type CategorySpecOption = {
  value: string;
  label: string;
};

export type CategorySpec = {
  id: number;
  categoryId: number;
  key: string;
  label: string;
  kind: CategorySpecKind;
  required: boolean;
  options: CategorySpecOption[] | null;
  defaultValue?: string | number | boolean | null;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
  category?: { id: number; name: string; slug: string };
};

export type CategorySpecInput = {
  key: string;
  label: string;
  kind: CategorySpecKind;
  required?: boolean;
  options?: CategorySpecOption[] | null;
  defaultValue?: string | number | boolean | null;
  sortOrder?: number;
};

export type Category = {
  id: number;
  name: string;
  slug: string;
  _count?: { products: number; specs?: number };
};

export type Brand = { id: number; name: string; slug?: string };

export type Product = {
  id: number;
  categoryId: number;
  brandId: number;
  name: string;
  color: string | null;
  stockQuantity: number;
  imageUrl: string | null;
  price: number;
  rating: number | null;
  ratingCount?: number;
  createdAt?: string;
  category?: { id: number; name: string; slug: string };
  brand?: { id: number; name: string };
  isInStock?: boolean;
  /** false = ngừng bán: ẩn khỏi storefront/ML, admin vẫn thấy và sửa được. */
  isActive?: boolean;
  detail?: Record<string, unknown> | null;
  rank?: number;
  score?: number;
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ProductList = { items: Product[]; pagination: Pagination };

export type ProductRatingSummary = {
  rating: number;
  ratingCount: number;
  distribution: { score: number; count: number }[];
};

export type ProductReview = {
  id: string;
  username: string;
  content: string;
  score: number | null;
  createdAt: string;
};

export type ProductReviewList = { items: ProductReview[]; pagination: Pagination };

export type MyProductReview = {
  myScore: number | null;
  review: { id: string; content: string; createdAt: string } | null;
  canReview: boolean;
};

export type FeaturedList = {
  source: string;
  reason?: string;
  model: string | null;
  items: Product[];
};

export type SmartSearchResult = ProductList & {
  query?: string;
  source?: string;
  reason?: string;
  analysis: {
    intent?: string;
    confidence?: number;
    isSearch?: boolean;
    shouldQueryDb?: boolean;
    hardConstraints?: {
      categories?: string[];
      brands?: string[];
      max_price?: number;
      min_price?: number;
      connectivity?: string[];
      max_weight_g?: number;
      layout?: string | null;
      min_weight_g?: number | null;
      polling_rate_hz?: number | null;
      hotswap?: boolean | null;
      mac_support?: boolean | null;
      has_mic?: boolean | null;
      noise_cancelling?: boolean | null;
      silent?: boolean | null;
      rapid_trigger?: boolean | null;
      hand_orientation?: string | null;
      switch_type?: string | null;
      switch?: string | null;
      headphone_type?: string | null;
      size?: string | null;
    };
  } | null;
};

export type User = {
  id: number;
  username: string;
  fullName?: string | null;
  email?: string;
  address?: string | null;
  role?: string;
};

export type Session = { user: User; token?: string };

export type CategoryPreference = {
  categorySlug?: string;
  budgetMin?: number;
  budgetMax?: number;
  attributes?: Record<string, string | boolean>;
};

export type ShoppingPreferences = CategoryPreference | { categories: CategoryPreference[] };

export type PreferenceState = {
  completed: boolean;
  preferences: ShoppingPreferences;
};

export type PreferenceOptions = {
  categories: {
    slug: string;
    name: string;
    budgetOptions: { label: string; min?: number; max?: number }[];
    attributes: {
      key: string;
      label: string;
      options: { value: string | boolean; label: string }[];
    }[];
  }[];
};

export type CartLine = {
  productId: number;
  quantity: number;
  price?: number;
  lineTotal?: number;
  stockQuantity?: number | null;
  product?: Product;
  // dòng giỏ khách (localStorage)
  name?: string;
  imageUrl?: string | null;
  categorySlug?: string | null;
};

export type Cart = {
  items: CartLine[];
  subtotal: number;
  totalItems: number;
};

export type ShippingMethod = {
  id: string; // mã prefix, ví dụ "VC-0001"
  name: string;
  fee: number;
  estimatedDays?: string | null;
  isActive: boolean;
};

export type OrderItem = {
  id: number;
  productId: number;
  quantity: number;
  price: number;
  product?: Product;
};

export type CheckoutPaymentMethod = "cod" | "momo_transfer" | "vietqr";

export type PaymentSettingsInput = {
  momoPhone: string;
  vietQrRecipient: { bankCode: string; account: string; holder: string };
};

export type PaymentSettings = PaymentSettingsInput & {
  banks: { code: string; name: string }[];
};

export type VietQrPayment = {
  qrUrl: string;
  bankName: string;
  account: string;
  holder: string;
  amount: number;
  transferContent: string;
};

export type VietQrReconciliation = { transferContent: string; amount: number; reference: string };

export type Order = {
  id: number;
  code?: string;
  status: "pending" | "confirmed" | "shipping" | "delivered" | "cancelled";
  createdAt: string;
  totalAmount: number;
  paymentMethod?: string;
  paymentStatus?: string;
  momoPhone?: string | null;
  shippingAddress: string;
  shippingPhone?: string;
  shippingMethod?: { name: string };
  items: OrderItem[];
};

export type OrderList = { items: Order[]; pagination: Pagination };

/* ------------------------------- Trang quản trị ------------------------------- */

/** Đơn phía admin: thêm mã DH-, danh tính khách và trạng thái thanh toán. */
export type AdminOrder = {
  id: number;
  code: string;
  userId: number;
  status: Order["status"];
  paymentMethod?: string;
  paymentStatus?: string;
  momoPhone?: string | null;
  paymentReference?: string | null;
  totalAmount: number;
  shippingAddress: string;
  shippingPhone?: string;
  shippingMethodId?: string;
  shippingMethod?: ShippingMethod | null;
  createdAt: string;
  user?: { id: number; username: string; email: string } | null;
  items: OrderItem[];
};

export type AdminOrderList = { items: AdminOrder[]; pagination: Pagination };

export type AdminCustomer = {
  id: number;
  username: string;
  email: string;
  address: string | null;
  role: string;
  emailVerified: boolean;
  isLocked: boolean;
  createdAt: string;
  _count?: { orders: number };
};

export type AdminCustomerList = {
  items: AdminCustomer[];
  pagination: Pagination;
};

export type AdminReview = {
  id: string;
  content: string;
  createdAt: string;
  /** Điểm trung bình của sản phẩm tại lúc xem — nhận xét không lưu score riêng. */
  score: number | null;
  user: { id: number; username: string };
  product: { id: number; name: string; imageUrl: string | null; isActive: boolean };
};

export type AdminReviewList = { items: AdminReview[]; pagination: Pagination };

export type StatsOverview = {
  totalUsers: number;
  totalProducts: number;
  totalReviews?: number;
  ordersByStatus: Record<string, number>;
  deliveredOrders: number;
  revenue: number;
  awaitingPayment: number;
};

export type RevenuePoint = {
  period: string;
  periodLabel: string;
  orderCount: number;
  revenue: number;
};

export type TopProduct = {
  id: number;
  name: string;
  imageUrl: string | null;
  soldQuantity: number;
  revenue: number;
};

export type LowStockItem = {
  id: number;
  name: string;
  stockQuantity: number;
  price: number;
  brand: { id: number; name: string } | null;
};

export type MlFeatureKey = "featured" | "similar" | "bundles" | "personalized" | "search";

export type MlTrainResultStatus = "pending" | "running" | "success" | "error";

export type MlTrainModelResult = {
  status: MlTrainResultStatus;
  error: string | null;
  finished_at: string | null;
};

export type MlTrainStatus = {
  running: boolean;
  current_key: MlFeatureKey | string | null;
  started_at: string | null;
  finished_at: string | null;
  results: Record<string, MlTrainModelResult>;
};

export type MlAutoLearnConfig = {
  enabled: boolean;
  interval_hours: number;
  last_checked_at: string | null;
  last_auto_trained_at: string | null;
};

export type MlStatus = {
  online: boolean;
  lastTrainedAt: string | null;
  autoLearn: MlAutoLearnConfig | null;
  training: MlTrainStatus | null;
};

export type MlFeaturedRules = {
  min_rating: number;
  min_sold_count: number;
  overrides: Record<string, boolean>;
};

export type MlBundleSample = {
  id: string;
  main_product_id: number | string;
  companion_product_ids: Array<number | string>;
  created_at: string;
};

export type MlSearchIntent = "tim_kiem_san_pham" | "ngoai_pham_vi";

export type MlSearchSample = {
  id: string;
  text: string;
  intent: MlSearchIntent;
  created_at: string;
};

export type MlCuration = {
  featured_rules: MlFeaturedRules;
  bundle_samples: MlBundleSample[];
  search_samples: MlSearchSample[];
};

/** Body của POST/PUT /api/products — bỏ trống trường nào thì giữ nguyên trường đó khi sửa. */
export type ProductInput = {
  categoryId?: number;
  brandId?: number;
  name?: string;
  color?: string;
  stockQuantity?: number;
  price?: number;
  imageUrl?: string;
  isActive?: boolean;
  detail?: Record<string, unknown> | null;
};
