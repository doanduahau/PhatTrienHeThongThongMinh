import type {
  AdminCustomer,
  AdminCustomerList,
  AdminOrder,
  AdminOrderList,
  AdminReviewList,
  Brand,
  Cart,
  CheckoutPaymentMethod,
  PaymentSettings,
  PaymentSettingsInput,
  Category,
  CategorySpec,
  CategorySpecInput,
  FeaturedList,
  LowStockItem,
  MlAutoLearnConfig,
  MlBundleSample,
  MlCuration,
  MlFeaturedRules,
  MlFeatureKey,
  MlSearchIntent,
  MlSearchSample,
  MlStatus,
  MlTrainStatus,
  Order,
  OrderList,
  Product,
  ProductInput,
  ProductList,
  ProductRatingSummary,
  ProductReviewList,
  MyProductReview,
  PreferenceOptions,
  PreferenceState,
  ShoppingPreferences,
  RevenuePoint,
  Session,
  ShippingMethod,
  SmartSearchResult,
  StatsOverview,
  TopProduct,
  User,
  VietQrPayment,
  VietQrReconciliation,
} from "./types";

// Cổng 5001 vì macOS chạy ControlCenter/AirPlay Receiver trên 5000; .env.example vẫn là 3000.
export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001";

export class ApiError extends Error {
  httpStatus: number;
  data: unknown;
  constructor(message: string, httpStatus: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.httpStatus = httpStatus;
    this.data = data;
  }
}

type QueryParams = Record<string, string | number | boolean | undefined>;

const buildQuery = (params: QueryParams = {}) => {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : "";
};

/** Gọi công khai thẳng business service (không cần đăng nhập). */
async function request<T>(
  path: string,
  {
    method = "GET",
    body,
    revalidate,
    cache,
  }: { method?: string; body?: unknown; revalidate?: number; cache?: RequestCache } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      ...(cache !== undefined ? { cache } : {}),
      ...(revalidate !== undefined ? { next: { revalidate } } : {}),
    });
  } catch {
    throw new ApiError(
      "Không kết nối được tới API. Kiểm tra business service đang chạy.",
      0,
    );
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      (payload as { message?: string }).message || "Yêu cầu thất bại.",
      response.status,
      (payload as { data?: unknown }).data,
    );
  }
  return (payload as { data: T }).data;
}

/** Gọi endpoint cần đăng nhập qua proxy same-origin — cookie httpOnly tự đính kèm. */
async function authRequest<T>(
  path: string,
  { method = "GET", body }: { method?: string; body?: unknown } = {},
): Promise<T> {
  const multipart = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`/api/proxy/${path}`, {
      method,
      headers: multipart ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Không kết nối được máy chủ.", 0);
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      (payload as { message?: string }).message || "Yêu cầu thất bại.",
      response.status,
      (payload as { data?: unknown }).data,
    );
  }
  return (payload as { data: T }).data;
}

/** Gọi route auth same-origin (login/register/me/logout) — trả JSON thô của route. */
async function authFetch<T>(
  path: string,
  { method = "GET", body }: { method?: string; body?: unknown } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Không kết nối được máy chủ.", 0);
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      (payload as { message?: string }).message || "Yêu cầu thất bại.",
      response.status,
    );
  }
  return payload as T;
}

/** API công khai — đọc phía server, cache ngắn theo Catalog. */
export const catalogApi = {
  ratingSummary: (id: number) => request<ProductRatingSummary>(`/api/products/${id}/rating`, { cache: "no-store" }),
  productReviews: (id: number, page = 1) => request<ProductReviewList>(`/api/products/${id}/reviews${buildQuery({ page, limit: 3 })}`, { cache: "no-store" }),
  categories: () =>
    request<Category[]>("/api/categories", { revalidate: 300 }),
  categorySpecs: (categoryId: number) =>
    request<CategorySpec[]>(`/api/categories/${categoryId}/specs`, { cache: "no-store" }),
  categorySpecsBySlug: (slug: string) =>
    request<CategorySpec[]>(`/api/categories/slug/${encodeURIComponent(slug)}/specs`, { cache: "no-store" }),
  allCategorySpecs: (params?: { categoryId?: number; slug?: string }) =>
    request<CategorySpec[]>(`/api/category-specs${buildQuery(params)}`, { cache: "no-store" }),
  brands: (params?: QueryParams) => request<Brand[]>(`/api/brands${buildQuery(params)}`, { revalidate: 300 }),
  products: (params: QueryParams) =>
    request<ProductList>(`/api/products${buildQuery(params)}`, {
      revalidate: 60,
    }),
  product: (id: number) =>
    request<Product>(`/api/products/${id}`, { revalidate: 60 }),
  featured: (limit = 8, categoryId?: number, fresh = false) =>
    request<FeaturedList>(
      `/api/recommendations/featured${buildQuery({ limit, categoryId })}`,
      fresh ? { cache: "no-store" } : { revalidate: 60 },
    ),
  similar: (id: number, limit = 4) =>
    request<{ source: string; items: Product[] }>(
      `/api/products/${id}/similar${buildQuery({ limit })}`,
      { cache: "no-store" },
    ),
  bundles: (id: number, limit = 4) =>
    request<{ source?: string; items: Product[] }>(
      `/api/products/${id}/bundles${buildQuery({ limit })}`,
      { cache: "no-store" },
    ),
  smartSearch: (params: QueryParams) =>
    request<SmartSearchResult>(
      `/api/products/search/smart${buildQuery(params)}`,
      { cache: "no-store" },
    ),
};

/** API phía client — đăng nhập qua cookie httpOnly, không cache. */
export const api = {
  forgotPassword: (email: string) =>
    request<{ sent: boolean }>("/api/auth/forgot-password", { method: "POST", body: { email } }),
  resetPassword: (token: string, newPassword: string) =>
    request<{ reset: boolean }>("/api/auth/reset-password", { method: "POST", body: { token, newPassword } }),
  myProductReview: (id: number) => authRequest<MyProductReview>(`products/${id}/reviews/mine`),
  rateProduct: (id: number, score: number) => authRequest<{ rating: number; ratingCount: number; myScore: number }>(`products/${id}/rating`, { method: "POST", body: { score } }),
  reviewProduct: (id: number, body: { score: number; content: string }) => authRequest<{ myScore: number }>(`products/${id}/reviews`, { method: "POST", body }),
  removeProductRating: (id: number) => authRequest<unknown>(`products/${id}/rating`, { method: "DELETE" }),
  removeProductReview: (id: number) => authRequest<unknown>(`products/${id}/reviews`, { method: "DELETE" }),
  searchPreferences: (params: { q: string; preferences: string }) =>
    authRequest<SmartSearchResult>(`products/search/smart${buildQuery({ ...params, limit: 8 })}`),
  preferenceOptions: () => authRequest<PreferenceOptions>("recommendations/preference-options"),
  preferences: () => authRequest<PreferenceState>("recommendations/preferences"),
  savePreferences: (body: ShoppingPreferences) =>
    authRequest<PreferenceState>("recommendations/preferences", { method: "PUT", body }),
  recordProductView: (productId: number) =>
    authRequest<{ productId: number; viewCount: number }>(`products/${productId}/view`, {
      method: "POST",
    }),
  login: (account: string, password: string) =>
    authFetch<Session>("/api/auth/login", {
      method: "POST",
      body: { account, password },
    }),
  register: (payload: {
    username: string;
    email: string;
    password: string;
    address?: string;
  }) =>
    authFetch<Session>("/api/auth/register", { method: "POST", body: payload }),
  me: () => authFetch<User>("/api/auth/me"),
  updateProfile: (payload: { fullName?: string; email?: string; address?: string }) =>
    authRequest<User>("auth/me", { method: "PUT", body: payload }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    authRequest<unknown>("auth/password", { method: "PUT", body: payload }),
  logout: () => authFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),

  shippingMethods: () => request<ShippingMethod[]>("/api/shipping-methods"),
  cart: () => authRequest<Cart>("cart"),
  addToCart: (productId: number, quantity: number) =>
    authRequest<Cart>("cart/items", {
      method: "POST",
      body: { productId, quantity },
    }),
  updateCartItem: (productId: number, quantity: number) =>
    authRequest<Cart>(`cart/items/${productId}`, {
      method: "PUT",
      body: { quantity },
    }),
  removeCartItem: (productId: number) =>
    authRequest<Cart>(`cart/items/${productId}`, { method: "DELETE" }),

  orders: (params: QueryParams = {}) =>
    authRequest<OrderList>(`orders${buildQuery(params)}`),
  order: (id: number) => authRequest<Order>(`orders/${id}`),
  paymentInfo: () => request<{ methods: CheckoutPaymentMethod[] }>("/api/payment-info", { cache: "no-store" }),
  checkout: (payload: {
    shippingMethodId: string;
    shippingAddress: string;
    shippingPhone: string;
    paymentMethod: CheckoutPaymentMethod;
  }) => authRequest<Order>("orders", { method: "POST", body: payload }),
  startMomo: (id: number) => authRequest<{ payUrl: string }>(`orders/${id}/payment/momo`, { method: "POST" }),
  startVnpay: (id: number) => authRequest<{ payUrl: string }>(`orders/${id}/payment/vnpay`, { method: "POST" }),
  vietQr: (id: number) => authRequest<VietQrPayment>(`orders/${id}/payment/vietqr`),
  cancelOrder: (id: number) =>
    authRequest<Order>(`orders/${id}/cancel`, { method: "PATCH" }),

  /**
   * Quản trị — mọi quyền thật đều do backend chặn (requireAdmin); UI chỉ hiển thị
   * cho token admin. Danh mục/thương hiệu/đơn hàng dùng PATCH/PUT theo validator backend.
   */
  admin: {
    paymentSettings: () => authRequest<PaymentSettings>("admin/payment-settings"),
    savePaymentSettings: (settings: PaymentSettingsInput) =>
      authRequest<PaymentSettings>("admin/payment-settings", { method: "PUT", body: settings }),
    orders: (params: QueryParams = {}) =>
      authRequest<AdminOrderList>(`admin/orders${buildQuery(params)}`),
    setOrderStatus: (id: number, status: string) =>
      authRequest<AdminOrder>(`admin/orders/${id}/status`, {
        method: "PATCH",
        body: { status },
      }),
    setOrderPayment: (id: number, paymentStatus: string, reconciliation?: VietQrReconciliation) =>
      authRequest<AdminOrder>(`admin/orders/${id}/payment`, {
        method: "PATCH",
        body: { paymentStatus, reconciliation },
      }),

    customers: (params: QueryParams = {}) =>
      authRequest<AdminCustomerList>(`admin/users${buildQuery(params)}`),
    createCustomer: (payload: {
      username: string;
      email: string;
      password: string;
      address?: string;
      role?: string;
    }) =>
      authRequest<AdminCustomer>("admin/users", {
        method: "POST",
        body: payload,
      }),
    setCustomerLock: (id: number, isLocked: boolean) =>
      authRequest<AdminCustomer>(`admin/users/${id}/lock`, {
        method: "PATCH",
        body: { isLocked },
      }),
    setCustomerRole: (id: number, role: string) =>
      authRequest<AdminCustomer>(`admin/users/${id}/role`, {
        method: "PATCH",
        body: { role },
      }),
    resetCustomerPassword: (id: number, password: string) =>
      authRequest<AdminCustomer>(`admin/users/${id}/reset-password`, {
        method: "POST",
        body: { password },
      }),
    deleteCustomer: (id: number) =>
      authRequest<AdminCustomer>(`admin/users/${id}`, { method: "DELETE" }),

    reviews: (params: QueryParams = {}) =>
      authRequest<AdminReviewList>(`admin/reviews${buildQuery(params)}`),
    deleteReview: (productId: number, reviewId: string) =>
      authRequest<unknown>(`products/${productId}/reviews/${reviewId}`, {
        method: "DELETE",
      }),

    products: (params: QueryParams = {}) =>
      authRequest<ProductList>(`products${buildQuery(params)}`),
    uploadProductImage: (image: Blob) => {
      const body = new FormData();
      body.append("image", image, "product.webp");
      return authRequest<{ url: string }>("admin/uploads", { method: "POST", body });
    },
    createProduct: (payload: ProductInput) =>
      authRequest<Product>("products", { method: "POST", body: payload }),
    updateProduct: (id: number, payload: ProductInput) =>
      authRequest<Product>(`products/${id}`, { method: "PUT", body: payload }),
    deleteProduct: (id: number) =>
      authRequest<unknown>(`products/${id}`, { method: "DELETE" }),

    categories: () => authRequest<Category[]>("categories"),
    createCategory: (payload: { name: string; slug: string }) =>
      authRequest<Category>("categories", { method: "POST", body: payload }),
    updateCategory: (id: number, payload: { name?: string; slug?: string }) =>
      authRequest<Category>(`categories/${id}`, { method: "PUT", body: payload }),
    deleteCategory: (id: number) =>
      authRequest<unknown>(`categories/${id}`, { method: "DELETE" }),

    categorySpecs: (categoryId: number) =>
      authRequest<CategorySpec[]>(`admin/categories/${categoryId}/specs`),
    createCategorySpec: (categoryId: number, payload: CategorySpecInput) =>
      authRequest<CategorySpec>(`admin/categories/${categoryId}/specs`, {
        method: "POST",
        body: payload,
      }),
    updateCategorySpec: (
      categoryId: number,
      specId: number,
      payload: Partial<CategorySpecInput>,
    ) =>
      authRequest<CategorySpec>(`admin/categories/${categoryId}/specs/${specId}`, {
        method: "PUT",
        body: payload,
      }),
    deleteCategorySpec: (categoryId: number, specId: number) =>
      authRequest<unknown>(`admin/categories/${categoryId}/specs/${specId}`, {
        method: "DELETE",
      }),

    brands: () => authRequest<Brand[]>("brands"),
    createBrand: (name: string) =>
      authRequest<Brand>("brands", { method: "POST", body: { name } }),
    updateBrand: (id: number, name: string) =>
      authRequest<Brand>(`brands/${id}`, { method: "PUT", body: { name } }),
    deleteBrand: (id: number) =>
      authRequest<unknown>(`brands/${id}`, { method: "DELETE" }),

    shipping: () => authRequest<ShippingMethod[]>("shipping-methods"),
    createShipping: (payload: {
      name: string;
      fee: number;
      estimatedDays?: string;
      isActive?: boolean;
    }) =>
      authRequest<ShippingMethod>("shipping-methods", {
        method: "POST",
        body: payload,
      }),
    updateShipping: (
      id: string,
      payload: {
        name?: string;
        fee?: number;
        estimatedDays?: string;
        isActive?: boolean;
      },
    ) =>
      authRequest<ShippingMethod>(`shipping-methods/${id}`, {
        method: "PUT",
        body: payload,
      }),
    deleteShipping: (id: string) =>
      authRequest<unknown>(`shipping-methods/${id}`, { method: "DELETE" }),

    stats: {
      overview: () => authRequest<StatsOverview>("admin/stats/overview"),
      revenue: (params: QueryParams = {}) =>
        authRequest<{ groupBy: string; items: RevenuePoint[] }>(
          `admin/stats/revenue${buildQuery(params)}`,
        ),
      topProducts: (limit = 5) =>
        authRequest<{ items: TopProduct[] }>(
          `admin/stats/top-products${buildQuery({ limit })}`,
        ),
      lowStock: (threshold = 5, limit = 8) =>
        authRequest<{ threshold: number; total: number; items: LowStockItem[] }>(
          `admin/stats/low-stock${buildQuery({ threshold, limit })}`,
        ),
    },

    mlStatus: () => authRequest<MlStatus>("admin/ml/status"),
    mlTrain: (key?: MlFeatureKey) =>
      authRequest<MlTrainStatus>("admin/ml/train", {
        method: "POST",
        body: key ? { key } : {},
      }),
    mlTrainStatus: () => authRequest<MlTrainStatus>("admin/ml/train/status"),
    updateMlAutoLearn: (payload: { enabled?: boolean; interval_hours?: number }) =>
      authRequest<MlAutoLearnConfig>("admin/ml/auto-learn", {
        method: "PATCH",
        body: payload,
      }),
    mlCuration: () => authRequest<MlCuration>("admin/ml/curation"),
    mlBundleGroups: () => authRequest<Pick<Product, "id" | "name" | "imageUrl">[][]>("admin/ml/bundle-groups"),
    updateMlFeaturedRules: (payload: {
      min_rating?: number;
      min_sold_count?: number;
      overrides?: Record<string, boolean | null>;
    }) =>
      authRequest<MlFeaturedRules>("admin/ml/curation/featured-rules", {
        method: "PATCH",
        body: payload,
      }),
    addMlBundleSample: (payload: {
      main_product_id: number | string;
      companion_product_ids: Array<number | string>;
    }) =>
      authRequest<MlBundleSample>("admin/ml/curation/bundle-samples", {
        method: "POST",
        body: payload,
      }),
    updateMlBundleSample: (id: string, body: {
      main_product_id: number;
      companion_product_ids: number[];
    }) =>
      authRequest<MlBundleSample>(`admin/ml/curation/bundle-samples/${encodeURIComponent(id)}`, { method: "PUT", body }),
    deleteMlBundleSample: (id: string) =>
      authRequest<{ deleted: boolean; id: string }>(
        `admin/ml/curation/bundle-samples/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      ),
    addMlSearchSample: (payload: { text: string; intent: MlSearchIntent }) =>
      authRequest<MlSearchSample>("admin/ml/curation/search-samples", {
        method: "POST",
        body: payload,
      }),
    deleteMlSearchSample: (id: string) =>
      authRequest<{ deleted: boolean; id: string }>(
        `admin/ml/curation/search-samples/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      ),
  },
};
