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
  try {
    if (data?.seller?.id) {
      localStorage.setItem(PENDING_SELLER_KEY, String(data.seller.id));
    }
  } catch {
    // ignore
  }
  return data;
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
      return Array.isArray(data) ? data : data?.products ?? [];
    }
  } catch (e) {}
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
    const body = await res2.json().catch(() => ({}));
    const err: any = new Error(body?.message || "Failed to fetch products");
    err.status = res2.status;
    throw err;
  } catch (err) {
    throw err;
  }
}
export function logoutSeller(redirect = true) {
  try {
    clearAuthToken();
    clearSeller();
  } catch {}
  if (redirect) {
    window.location.href = "/login";
  }
}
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
  return data;
}
export async function incrementSellerProfileView(sellerId: string) {
  if (!sellerId) {
    const err: any = new Error("No seller id provided");
    err.status = 400;
    throw err;
  }
  const url = `${API_BASE}/api/seller/${encodeURIComponent(sellerId)}/view`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err: any = new Error(
        data?.message || "Failed to increment seller view"
      );
      err.status = res.status;
      throw err;
    }
    return data;
  } catch (err) {
    throw err;
  }
}
export async function fetchSellerProfile(sellerId?: string) {
  const token = getAuthToken();
  const sellerFromStorage = getSeller();
  const id =
    sellerId ?? sellerFromStorage?.id ?? sellerFromStorage?.seller_id ?? null;
  if (!id) {
    const err: any = new Error("No seller id available");
    err.status = 401;
    throw err;
  }

  try {
    const url1 = `${API_BASE}/api/seller/${encodeURIComponent(String(id))}`;
    const res1 = await fetch(url1, {
      headers: token
        ? {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          }
        : { "Content-Type": "application/json" },
    });
    if (res1.ok) {
      const data = await res1.json().catch(() => ({}));
      return data?.seller ?? data ?? {};
    }
  } catch (e) {}

  try {
    const products = await fetchProducts({ sellerId: String(id) });
    if (products && Array.isArray(products) && products.length > 0) {
      const rawSeller = products[0]?.seller ??
        products[0]?.shop ?? {
          id: products[0].sellerId ?? products[0].seller_id ?? String(id),
          shop_name: products[0].shop_name ?? products[0].shopName,
          whatsapp_number:
            products[0].whatsapp_number ?? products[0].whatsappNumber,
          phone_number: products[0].phone ?? products[0].phone_number,
          bio: products[0].seller_bio ?? products[0].bio,
          city: products[0].city,
          region: products[0].region,
          street: products[0].street ?? products[0].location,
          profile_views:
            products[0].profile_views ?? products[0].profileViews ?? 0,
        };
      return rawSeller;
    }
    return {};
  } catch (err) {
    throw err;
  }
}

/* --------------------------
   NEW: Admin API helpers
   -------------------------- */

/**
 * Fetch all products (admin)
 * Requires token of a super admin
 */
export async function fetchAdminAllProducts() {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}/api/admin/products`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: token ? `Bearer ${token}` : "",
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Failed to fetch products");
    err.status = res.status;
    throw err;
  }
  return data?.products ?? [];
}

/**
 * Fetch all sellers (admin)
 */
export async function fetchAdminAllSellers() {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}/api/admin/sellers`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: token ? `Bearer ${token}` : "",
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Failed to fetch sellers");
    err.status = res.status;
    throw err;
  }
  return data?.sellers ?? [];
}

/**
 * Admin block seller
 */
export async function adminBlockSeller(sellerId: number | string) {
  const token = getAuthToken();
  const res = await fetch(
    `${API_BASE}/api/admin/sellers/${encodeURIComponent(
      String(sellerId)
    )}/block`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Failed to block seller");
    err.status = res.status;
    throw err;
  }
  return data;
}

/**
 * Admin unblock seller
 */
export async function adminUnblockSeller(sellerId: number | string) {
  const token = getAuthToken();
  const res = await fetch(
    `${API_BASE}/api/admin/sellers/${encodeURIComponent(
      String(sellerId)
    )}/unblock`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Failed to unblock seller");
    err.status = res.status;
    throw err;
  }
  return data;
}

/**
 * Admin unpublish product
 */
export async function adminUnpublishProduct(productId: string) {
  const token = getAuthToken();
  const res = await fetch(
    `${API_BASE}/api/admin/products/${encodeURIComponent(productId)}/unpublish`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Failed to unpublish product");
    err.status = res.status;
    throw err;
  }
  return data;
}

/**
 * Admin delete product
 */
export async function adminDeleteProduct(productId: string) {
  const token = getAuthToken();
  const res = await fetch(
    `${API_BASE}/api/admin/products/${encodeURIComponent(productId)}`,
    {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.message || "Failed to delete product");
    err.status = res.status;
    throw err;
  }
  return data;
}
