// src/pages/AdminDashboard.tsx
import { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Ban, Eye, Trash2, AlertCircle } from "lucide-react";
import { formatPrice, formatDate } from "../utils/helpers";
import {
  fetchAdminAllProducts,
  fetchAdminAllSellers,
  adminBlockSeller,
  adminUnblockSeller,
  adminUnpublishProduct,
  adminDeleteProduct,
  getSeller as getSellerFromStorage,
  getAuthToken,
} from "../services/api";

type Seller = {
  id: number | string;
  shop_name?: string | null;
  shopName?: string | null;
  bio?: string | null;
  region?: string | null;
  city?: string | null;
  is_blocked?: boolean;
  product_count?: number;
  profile_views?: number;
  phone?: string;
};

type Product = {
  id: string;
  seller_id: string;
  sellerId?: string;
  title?: string;
  name?: string;
  price?: number;
  description?: string;
  isActive?: boolean;
  is_blocked?: boolean;
  views?: number;
  views_count?: number;
  createdAt?: string;
  created_at?: string;
  images?: string[];
};

const SUPER_ADMIN_PHONE = "+255626178632";

export function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"products" | "sellers">(
    "products"
  );
  const [products, setProducts] = useState<Product[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(false);
  const esRef = useRef<EventSource | null>(null);

  // Admin guard: ensure current logged seller is SUPER_ADMIN_PHONE
  useEffect(() => {
    const s = getSellerFromStorage();
    const phone = s?.phone ?? s?.whatsapp_number ?? s?.phone_number ?? null;
    if (String(phone) !== SUPER_ADMIN_PHONE && s?.is_super_admin !== true) {
      alert("Access denied: super admin only");
      navigate("/");
    }
    // otherwise proceed
  }, [navigate]);

  useEffect(() => {
    loadData();

    // open SSE after initial load
    openStream();

    return () => {
      // cleanup EventSource
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [p, s] = await Promise.all([
        fetchAdminAllProducts(),
        fetchAdminAllSellers(),
      ]);
      setProducts(normalizeProducts(p));
      setSellers(normalizeSellers(s));
    } catch (err: any) {
      console.error("Failed to load admin data:", err);
      alert(err?.message || "Failed to load admin data");
    } finally {
      setLoading(false);
    }
  }

  function normalizeProducts(raw: any[]): Product[] {
    return (raw || []).map((prod: any) => ({
      id: prod.id,
      seller_id: prod.seller_id,
      title: prod.title ?? prod.name,
      name: prod.title ?? prod.name,
      price: prod.price,
      isActive: prod.is_active ?? prod.isActive ?? true,
      is_blocked: prod.is_blocked ?? prod.isBlocked ?? false,
      views: prod.views_count ?? prod.views ?? 0,
      createdAt: prod.created_at ?? prod.createdAt,
      images:
        prod.images ??
        (prod.product_images
          ? prod.product_images.map((i: any) => i.image_url)
          : []),
    }));
  }

  function normalizeSellers(raw: any[]): Seller[] {
    return (raw || []).map((sl: any) => ({
      id: sl.id,
      shop_name: sl.shop_name ?? sl.shopName,
      shopName: sl.shop_name ?? sl.shopName,
      bio: sl.bio ?? "",
      region: sl.region ?? "",
      city: sl.city ?? "",
      is_blocked: sl.is_blocked ?? sl.isBlocked ?? false,
      product_count: sl.product_count ?? sl.products_count ?? 0,
      profile_views: sl.profile_views ?? sl.profileViews ?? 0,
      phone: sl.phone ?? sl.whatsapp_number ?? null,
    }));
  }

  function openStream() {
    const token = getAuthToken();
    if (!token) return;
    const url = `${
      import.meta.env.VITE_API_BASE || "http://localhost:4000"
    }/api/admin/stream?token=${encodeURIComponent(token)}`;
    try {
      const es = new EventSource(url);
      esRef.current = es;

      es.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data);
          // If an error payload arrives, ignore
          if (data?.error) {
            console.warn("admin stream error payload:", data);
            return;
          }
          if (data?.products) {
            setProducts(normalizeProducts(data.products));
          }
          if (data?.sellers) {
            setSellers(normalizeSellers(data.sellers));
          }
        } catch (err) {
          console.error("Failed to parse admin stream message:", err);
        }
      };

      es.onerror = (err) => {
        console.warn("EventSource error:", err);
        // try reconnect logic: EventSource will auto-reconnect by default
      };
    } catch (err) {
      console.error("Failed to open admin stream:", err);
    }
  }

  const blockProduct = async (productId: string) => {
    if (!confirm("Are you sure you want to unpublish this product?")) return;
    try {
      await adminUnpublishProduct(productId);
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, isActive: false } : p))
      );
    } catch (err: any) {
      console.error("Unpublish product error:", err);
      alert(err?.message || "Failed to unpublish product");
    }
  };

  const deleteProduct = async (productId: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this product? This action cannot be undone."
      )
    )
      return;
    try {
      await adminDeleteProduct(productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
    } catch (err: any) {
      console.error("Delete product error:", err);
      alert(err?.message || "Failed to delete product");
    }
  };

  const blockSeller = async (sellerId: number | string) => {
    if (
      !confirm(
        "Are you sure you want to block this seller? They will not be able to list products."
      )
    )
      return;
    try {
      await adminBlockSeller(sellerId);
      setSellers((prev) =>
        prev.map((s) =>
          String(s.id) === String(sellerId) ? { ...s, is_blocked: true } : s
        )
      );
    } catch (err: any) {
      console.error("Block seller error:", err);
      alert(err?.message || "Failed to block seller");
    }
  };

  const unblockSeller = async (sellerId: number | string) => {
    try {
      await adminUnblockSeller(sellerId);
      setSellers((prev) =>
        prev.map((s) =>
          String(s.id) === String(sellerId) ? { ...s, is_blocked: false } : s
        )
      );
    } catch (err: any) {
      console.error("Unblock seller error:", err);
      alert(err?.message || "Failed to unblock seller");
    }
  };

  const getSeller = (sellerId: string) => {
    return (
      sellers.find((s) => String(s.id) === String(sellerId)) || {
        shopName: "Unknown",
      }
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link
              to="/"
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <span className="text-gray-900">Admin Dashboard</span>
            <div className="w-10"></div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-sm p-4">
            <p className="text-gray-600 text-sm">Total Products</p>
            <p className="text-gray-900 text-2xl">{products.length}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <p className="text-gray-600 text-sm">Active Products</p>
            <p className="text-gray-900 text-2xl">
              {products.filter((p) => p.isActive).length}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <p className="text-gray-600 text-sm">Total Sellers</p>
            <p className="text-gray-900 text-2xl">{sellers.length}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <p className="text-gray-600 text-sm">Blocked Sellers</p>
            <p className="text-gray-900 text-2xl">
              {sellers.filter((s) => s.is_blocked).length}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab("products")}
            className={`px-4 py-2 rounded-lg transition-colors ${
              activeTab === "products"
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            Products
          </button>
          <button
            onClick={() => setActiveTab("sellers")}
            className={`px-4 py-2 rounded-lg transition-colors ${
              activeTab === "sellers"
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            Sellers
          </button>
        </div>

        {loading && <p className="text-sm text-gray-500 mb-4">Loading...</p>}

        {/* Products Tab */}
        {activeTab === "products" && (
          <div className="space-y-4">
            {products.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-lg">
                <p className="text-gray-500">No products found</p>
              </div>
            ) : (
              products.map((product) => {
                const seller = getSeller(
                  (product.seller_id || product.sellerId) ?? ""
                );
                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-lg shadow-sm p-4 flex gap-4"
                  >
                    {/* Product Image */}
                    <div className="w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 relative">
                      <img
                        src={
                          (product.images && product.images[0]) ||
                          "/placeholder.png"
                        }
                        alt={product.title ?? product.name}
                        className="w-full h-full object-cover"
                      />
                      {!product.isActive && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                          <span className="text-white text-xs">Inactive</span>
                        </div>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-gray-900 mb-1 line-clamp-1">
                        {product.title ?? product.name}
                      </h3>
                      <p className="text-green-600 mb-2">
                        {formatPrice(product.price ?? 0)}
                      </p>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span>By: {seller.shopName ?? seller.shop_name}</span>
                        <div className="flex items-center gap-1">
                          <Eye className="w-4 h-4" />
                          <span>
                            {product.views ?? product.views_count ?? 0}
                          </span>
                        </div>
                        <span>
                          {formatDate(product.createdAt ?? product.created_at)}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2">
                      <Link
                        to={`/product/${product.id}`}
                        className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors"
                        title="View"
                      >
                        <Eye className="w-5 h-5" />
                      </Link>
                      <button
                        onClick={() => blockProduct(product.id)}
                        disabled={!product.isActive}
                        className={`p-2 rounded-lg transition-colors ${
                          product.isActive
                            ? "bg-yellow-100 text-yellow-600 hover:bg-yellow-200"
                            : "bg-gray-100 text-gray-400 cursor-not-allowed"
                        }`}
                        title="Unpublish"
                      >
                        <Ban className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => deleteProduct(product.id)}
                        className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Sellers Tab */}
        {activeTab === "sellers" && (
          <div className="space-y-4">
            {sellers.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-lg">
                <p className="text-gray-500">No sellers found</p>
              </div>
            ) : (
              sellers.map((seller) => (
                <div
                  key={seller.id}
                  className="bg-white rounded-lg shadow-sm p-4 flex gap-4"
                >
                  {/* Seller Avatar */}
                  <div className="w-16 h-16 flex-shrink-0 bg-gradient-to-br from-green-500 to-green-700 rounded-full flex items-center justify-center text-white text-2xl">
                    {(seller.shopName ?? seller.shop_name ?? "S")
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  {/* Seller Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-gray-900">
                        {seller.shopName ?? seller.shop_name}
                      </h3>
                      {seller.is_blocked && (
                        <span className="px-2 py-0.5 bg-red-100 text-red-600 text-xs rounded">
                          Blocked
                        </span>
                      )}
                    </div>
                    <p className="text-gray-600 text-sm mb-2 line-clamp-1">
                      {seller.bio}
                    </p>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <span>
                        {seller.city ?? ""}, {seller.region ?? ""}
                      </span>
                      <span>{seller.product_count ?? 0} products</span>
                      <span>{seller.profile_views ?? 0} views</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2">
                    <Link
                      to={`/shop/${seller.id}`}
                      className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors"
                      title="View Shop"
                    >
                      <Eye className="w-5 h-5" />
                    </Link>
                    {seller.is_blocked ? (
                      <button
                        onClick={() => unblockSeller(seller.id)}
                        className="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200 transition-colors"
                        title="Unblock"
                      >
                        <AlertCircle className="w-5 h-5" />
                      </button>
                    ) : (
                      <button
                        onClick={() => blockSeller(seller.id)}
                        className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                        title="Block Seller"
                      >
                        <Ban className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
