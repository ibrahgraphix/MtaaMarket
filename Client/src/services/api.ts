// src/services/api.ts
const API_BASE =
  (import.meta.env.VITE_API_BASE as string) || "http://localhost:4000";
const TOKEN_KEY = "mtaamarket_token";
const SELLER_KEY = "mtaamarket_seller";
const PENDING_SELLER_KEY = "mtaamarket_pending_seller";
type SignupPayload = {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
};
type LoginPayload = {
  phoneNumber: string;
  password: string;
};
export async function signupSeller(payload: SignupPayload) {
  const res = await fetch(`${API_BASE}/api/auth/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Signup failed");
    err.status = data?.status || res.status;
    if (data?.sellerId) err.sellerId = data.sellerId;
    throw err;
  }
  // keep for convenience (not used for registration anymore)
  try {
    if (data?.seller?.id) {
      localStorage.setItem(PENDING_SELLER_KEY, String(data.seller.id));
    }
  } catch {
    // ignore
  }
  return data; // { message: "Seller created", seller: { ... } }
}
export async function loginSeller(phoneNumber: string, password: string) {
  const payload: LoginPayload = { phoneNumber, password };
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Login failed");
    err.status = data?.status || res.status;
    if (data?.sellerId) err.sellerId = data.sellerId;
    throw err;
  }
  return data; // { message: "Login successful", token, seller }
}
/**
 * Complete seller registration (protected endpoint).
 * IMPORTANT: This call will include Authorization: Bearer <token>.
 */
export async function completeSellerRegistration(payload: {
  shopName: string;
  whatsappNumber?: string | null;
  bio?: string | null;
  region: string;
  city: string;
  street: string;
}) {
  const token = getAuthToken();
  if (!token) {
    const err: any = new Error("Not authenticated");
    err.status = 401;
    throw err;
  }
  const body = {
    shopName: payload.shopName,
    whatsappNumber: payload.whatsappNumber ?? null,
    bio: payload.bio ?? null,
    region: payload.region,
    city: payload.city,
    street: payload.street,
  };
  const res = await fetch(`${API_BASE}/api/seller/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Registration failed");
    err.status = data?.status || res.status;
    if (data?.sellerId) err.sellerId = data.sellerId;
    throw err;
  }
  return data; // { message: "Seller profile completed", seller: {...} }
}
export function setAuthToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(SELLER_KEY);
}
/* Seller storage helpers */
export function setSeller(seller: any) {
  try {
    localStorage.setItem(SELLER_KEY, JSON.stringify(seller));
  } catch {
    // ignore
  }
}
export function getSeller(): any | null {
  try {
    const raw = localStorage.getItem(SELLER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
export function clearSeller() {
  try {
    localStorage.removeItem(SELLER_KEY);
  } catch {}
}
/* pending seller helpers (kept for backward compatibility but no longer required) */
export function setPendingSellerId(id: string) {
  try {
    localStorage.setItem(PENDING_SELLER_KEY, id);
  } catch {}
}
export function getPendingSellerId(): string | null {
  try {
    const v = localStorage.getItem(PENDING_SELLER_KEY);
    return v ?? null;
  } catch {
    return null;
  }
}
export function clearPendingSellerId() {
  try {
    localStorage.removeItem(PENDING_SELLER_KEY);
  } catch {}
}
/* -----------------------
   New helpers for dashboard
   ----------------------- */
export async function fetchSellerProducts(sellerId?: string) {
  const token = getAuthToken();
  const sellerFromStorage = getSeller();
  const id =
    sellerId ?? sellerFromStorage?.id ?? sellerFromStorage?.seller_id ?? null;
  if (!id) {
    const err: any = new Error("No seller id available");
    err.status = 401;
    throw err;
  }
  // First try protected seller-specific endpoint
  try {
    const url1 = `${API_BASE}/api/seller/${encodeURIComponent(
      String(id)
    )}/products`;
    const res1 = await fetch(url1, {
      headers: token
        ? {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          }
        : { "Content-Type": "application/json" },
    });
    if (res1.ok) {
      const data = await res1.json().catch(() => []);
      // If backend returns { products: [...] } normalize
      return Array.isArray(data) ? data : data?.products ?? [];
    }
    // If not ok, fall through to try public endpoint
  } catch (e) {
    // ignore and try fallback
  }
  // Fallback to public products endpoint using query param
  try {
    const url2 = `${API_BASE}/api/products?sellerId=${encodeURIComponent(
      String(id)
    )}`;
    const res2 = await fetch(url2, {
      headers: { "Content-Type": "application/json" },
    });
    if (res2.ok) {
      const data = await res2.json().catch(() => []);
      return Array.isArray(data) ? data : data?.products ?? [];
    }
    // final: throw a helpful error with backend message if available
    const body = await res2.json().catch(() => ({}));
    const err: any = new Error(body?.message || "Failed to fetch products");
    err.status = res2.status;
    throw err;
  } catch (err) {
    throw err;
  }
}
/**
 * Log out seller (clear tokens + seller) and redirect to login page.
 */
export function logoutSeller(redirect = true) {
  try {
    clearAuthToken();
    clearSeller();
  } catch {}
  if (redirect) {
    // Use location to force full reload and clear any in-memory state
    window.location.href = "/login";
  }
}
/**
 * Return current seller id if available (string | null)
 */
export function getCurrentSellerId(): string | null {
  const s = getSeller();
  if (!s) return null;
  return String(s.id ?? s.seller_id ?? s.sellerId ?? "");
}
export async function addSellerProduct(payload: {
  title: string;
  price: number | string;
  description: string;
  category: string;
  isActive?: boolean;
  imageUrls?: string[]; // external urls
  files?: File[]; // uploaded files from device
}) {
  const token = getAuthToken();
  if (!token) {
    const err: any = new Error("Not authenticated");
    err.status = 401;
    throw err;
  }
  const fd = new FormData();
  fd.append("title", String(payload.title));
  fd.append("price", String(payload.price));
  fd.append("description", String(payload.description));
  fd.append("category", payload.category);
  fd.append("isActive", String(payload.isActive ?? true));
  if (payload.imageUrls && payload.imageUrls.length > 0) {
    fd.append("imageUrls", JSON.stringify(payload.imageUrls));
  }
  if (payload.files && payload.files.length > 0) {
    for (const f of payload.files) {
      fd.append("images", f, f.name);
    }
  }
  const res = await fetch(`${API_BASE}/api/seller/products`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      // DO NOT set Content-Type — the browser will set the multipart boundary
    },
    body: fd,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Failed to add product");
    err.status = data?.status || res.status;
    throw err;
  }
  return data;
}
export async function updateSellerProduct(
  productId: string,
  payload: {
    title: string;
    price: number | string;
    description: string;
    category: string;
    isActive?: boolean;
    imageUrls?: string[]; // kept + pasted urls
    files?: File[]; // new uploaded files
  }
) {
  const token = getAuthToken();
  if (!token) {
    const err: any = new Error("Not authenticated");
    err.status = 401;
    throw err;
  }
  const fd = new FormData();
  fd.append("title", String(payload.title));
  fd.append("price", String(payload.price));
  fd.append("description", String(payload.description));
  fd.append("category", payload.category);
  fd.append("isActive", String(payload.isActive ?? true));
  if (payload.imageUrls && payload.imageUrls.length > 0) {
    fd.append("imageUrls", JSON.stringify(payload.imageUrls));
  }
  if (payload.files && payload.files.length > 0) {
    for (const f of payload.files) {
      fd.append("images", f, f.name);
    }
  }
  const res = await fetch(
    `${API_BASE}/api/seller/products/${encodeURIComponent(productId)}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        // DO NOT set Content-Type — the browser will set the multipart boundary
      },
      body: fd,
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Failed to update product");
    err.status = data?.status || res.status;
    throw err;
  }
  return data;
}
export async function deleteSellerProduct(productId: string) {
  const token = getAuthToken();
  if (!token) {
    const err: any = new Error("Not authenticated");
    err.status = 401;
    throw err;
  }
  const res = await fetch(
    `${API_BASE}/api/seller/products/${encodeURIComponent(productId)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Failed to delete product");
    err.status = data?.status || res.status;
    throw err;
  }
  return data;
}
/**
 * Fetch public products
 * optional query params: sellerId, search
 */
export async function fetchProducts(params?: {
  sellerId?: string;
  search?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.sellerId) qs.set("sellerId", params.sellerId);
  if (params?.search) qs.set("search", params.search);
  const url = `${API_BASE}/api/products${
    qs.toString() ? `?${qs.toString()}` : ""
  }`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
  });
  const data = await res.json().catch(() => []);
  if (!res.ok) {
    const err: any = new Error(data?.message || "Failed to fetch products");
    err.status = res.status;
    throw err;
  }
  return Array.isArray(data) ? data : data?.products ?? [];
}
/**
 * Fetch single product by ID (public endpoint)
 */
export async function fetchProduct(productId: string) {
  const url = `${API_BASE}/api/products/${encodeURIComponent(productId)}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Failed to fetch product");
    err.status = res.status;
    throw err;
  }
  return data; // Expect { product: { ... with images, seller, category } }
}
/**
 * Increment product view count (public endpoint, no auth required)
 */
export async function incrementProductView(productId: string) {
  const url = `${API_BASE}/api/products/${encodeURIComponent(productId)}/view`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Failed to increment view");
    err.status = res.status;
    throw err;
  }
  return data; // Expect { success: true, views: updated_count } or similar
}
