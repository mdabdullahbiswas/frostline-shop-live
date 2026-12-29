// Data layer for the Cloudflare Pages + D1 backend (same-origin /api/*).
// Function signatures match what App.tsx already calls; pricing, stock and
// risk checks happen in the Pages Function, never in the browser. The admin
// session rides in an HttpOnly cookie set by /api/authSignIn|authSignUp.

export type Product = {
  id: number;
  slug: string;
  name: string;
  category: string;
  price: number;
  comparePrice: number | null;
  colors: string[];
  fabric: string;
  description: string;
  stock: Record<string, number>;
  imageKey: string;
  active: boolean;
};

export type OrderStatus =
  | "new"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "returned"
  | "cancelled";

export type Order = {
  id: number;
  orderNo: string;
  customerName: string;
  phone: string;
  district: string;
  area: string;
  address: string;
  items: {
    productId: number;
    name: string;
    size: string;
    color: string;
    qty: number;
    price: number;
  }[];
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  total: number;
  advanceAmount: number;
  advanceTrxid: string | null;
  coupon: string | null;
  status: OrderStatus;
  riskFlags: string[];
  createdAt: string;
};

export type Settings = {
  deliveryInside: number;
  deliveryOutside: number;
  advanceOutside: boolean;
  freeDeliveryThreshold: number;
};

export type ShopResponse = { products: Product[]; settings: Settings };

export type AdminResponse = {
  readOnly: boolean;
  canClaim: boolean;
  signedInEmail: string | null;
  orders: Order[];
  incomplete: {
    id: number;
    customerName: string;
    phone: string;
    district: string;
    area: string;
    address: string;
    cartSummary: string;
    cartTotal: number;
    updatedAt: string;
  }[];
  messages: {
    id: number;
    name: string;
    phone: string;
    message: string;
    createdAt: string;
  }[];
  products: Product[];
  settings: Settings;
  stats: {
    todayOrders: number;
    todaySales: number;
    totalOrders: number;
    returns: number;
    lowStock: { name: string; size: string; left: number }[];
  };
};

// Keeps App.tsx's `ApiResponse<typeof api, "getShop">` type usage working.
export type ApiResponse<T, K extends keyof T> = T[K] extends (
  ...args: never[]
) => Promise<infer R>
  ? R
  : never;

async function post<T>(action: string, args: unknown): Promise<T> {
  const res = await fetch(`/api/${action}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(args ?? {}),
  });
  const data = (await res.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!res.ok) throw new Error(data?.error ?? "সার্ভারে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
  return data as T;
}

export const api = {
  getShop: (_args: Record<string, never>) => post<ShopResponse>("getShop", {}),
  placeOrder: (args: {
    customerName: string;
    phone: string;
    district: string;
    area: string;
    address: string;
    items: { productId: number; size: string; color: string; qty: number }[];
    coupon?: string;
    advanceTrxid?: string;
    sessionKey?: string;
  }) =>
    post<{
      ok: boolean;
      orderNo: string | null;
      total: number;
      deliveryCharge: number;
      discount: number;
      error: string | null;
    }>("placeOrder", args),
  trackOrder: (args: { orderNo: string; phone: string }) =>
    post<{ found: boolean; order: Order | null }>("trackOrder", args),
  saveIncomplete: (args: {
    sessionKey: string;
    customerName: string;
    phone: string;
    district: string;
    area: string;
    address: string;
    cartSummary: string;
    cartTotal: number;
  }) => post<{ ok: boolean }>("saveIncomplete", args),
  submitMessage: (args: { name: string; phone: string; message: string }) =>
    post<{ ok: boolean }>("submitMessage", args),
  adminData: (_args: Record<string, never>) => post<AdminResponse>("adminData", {}),
  updateOrderStatus: (args: { orderId: number; status: OrderStatus }) =>
    post<{ ok: boolean }>("updateOrderStatus", args),
  updateProduct: (args: {
    productId: number;
    price: number;
    stock: Record<string, number>;
    active: boolean;
  }) => post<{ ok: boolean }>("updateProduct", args),
  updateSettings: (args: Settings) => post<{ ok: boolean }>("updateSettings", args),
};

export const auth = {
  signIn: (email: string, password: string) =>
    post<{ ok: boolean; email: string }>("authSignIn", { email, password }),
  // First sign-up claims the single admin slot; after that sign-up is locked.
  signUp: (email: string, password: string, _name: string) =>
    post<{ ok: boolean; email: string }>("authSignUp", { email, password }),
  signOut: () => post<{ ok: boolean }>("authSignOut", {}),
  claimAdmin: () => post<{ ok: boolean }>("claimAdmin", {}),
};
