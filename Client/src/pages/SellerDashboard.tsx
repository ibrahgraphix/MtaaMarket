import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  TrendingUp,
  Package,
  PowerOff,
} from "lucide-react";
import { Header } from "../components/layout/Header";
import { BottomNav } from "../components/layout/BottomNav";
import { formatPrice, formatDate } from "../utils/helpers";
import {
  getSeller,
  fetchSellerProducts,
  getAuthToken,
  logoutSeller,
  deleteSellerProduct,
  fetchSellerProfile,
} from "../services/api";

type Product = {
  id: string | number;
  name: string;
  images?: string[];
  price?: number;
  views?: number;
  createdAt?: string;
  created_at?: string;
  isActive?: boolean;
};

export function SellerDashboard() {
  const navigate = useNavigate();
  const [seller, setSeller] = useState<any | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const sField = (key1: string, key2?: string) => {
    if (!seller) return undefined;
    return seller[key1] ?? (key2 ? seller[key2] : undefined);
  };

  const shopName = () =>
    sField("shop_name", "shopName") ??
    sField("shopName", "shop_name") ??
    sField("shopName") ??
    "My Shop";

  const profileViews = () =>
    sField("profile_views", "profileViews") ?? sField("profileViews") ?? 0;

  const productLimit = () =>
    sField("max_products", "maxProducts") ?? sField("maxProducts") ?? 15;

  const loadProducts = useCallback(async () => {
    try {
      const loggedSeller = getSeller();
      if (!loggedSeller) return;
      const fetched = await fetchSellerProducts(
        String(
          loggedSeller.id ?? loggedSeller.seller_id ?? loggedSeller.sellerId
        )
      );
      const normalized: Product[] = (fetched || []).map((p: any) => ({
        id: p.id ?? p.product_id ?? p._id,
        name: p.name ?? p.title ?? "Unnamed product",
        images: p.images ?? p.photos ?? (p.image ? [p.image] : []),
        price: p.price ?? Number(p.amount ?? 0),
        views: p.views_count ?? p.views ?? p.view_count ?? 0,
        createdAt: p.createdAt ?? p.created_at ?? p.created ?? undefined,
        isActive: (p.isActive ?? p.is_active ?? true) as boolean,
      }));
      setProducts(normalized);
    } catch (err) {
      console.error("Failed fetching seller products", err);
    }
  }, []);

  const loadSellerProfile = useCallback(async () => {
    try {
      const loggedSeller = getSeller();
      if (!loggedSeller) return;
      const sellerId = String(
        loggedSeller.id ?? loggedSeller.seller_id ?? loggedSeller.sellerId
      );
      const profile = await fetchSellerProfile(sellerId);
      // fetchSellerProfile returns either seller object or {} - merge with local stored seller
      const merged = { ...(loggedSeller || {}), ...(profile || {}) };
      setSeller(merged);
    } catch (err) {
      console.error("Failed fetching seller profile", err);
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const loggedSeller = getSeller();
      const token = getAuthToken();
      if (!loggedSeller || !token) {
        navigate("/login");
        return;
      }
      // set initial seller from storage immediately for instant UI
      setSeller(loggedSeller);
      // load products and remote profile
      await Promise.all([loadProducts(), loadSellerProfile()]);
      setLoading(false);
    };
    load();

    // Poll every 30 seconds to refresh products and seller profile
    const interval = setInterval(() => {
      loadProducts();
      loadSellerProfile();
    }, 30000);
    return () => clearInterval(interval);
  }, [navigate, loadProducts, loadSellerProfile]);

  const toggleProductStatus = (productId: string | number) => {
    setProducts((prev) =>
      prev.map((p) =>
        String(p.id) === String(productId) ? { ...p, isActive: !p.isActive } : p
      )
    );
  };

  const deleteProduct = async (productId: string | number) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    try {
      await deleteSellerProduct(String(productId));
      setProducts((prev) =>
        prev.filter((p) => String(p.id) !== String(productId))
      );
      alert("Product deleted successfully!");
    } catch (err: any) {
      console.error("Delete failed:", err);
      alert(err?.message || "Failed to delete product");
    }
  };

  const totalViews = products.reduce((sum, p) => sum + (p.views || 0), 0);
  const activeProducts = products.filter((p) => p.isActive).length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20 sm:pb-0">
      <Header showSearch={false} isAuthenticated={true} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Dashboard Header */}
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Seller Dashboard</h1>
            <p className="text-gray-600">{shopName()}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                // clear auth/seller WITHOUT internal redirect, then navigate to homepage
                logoutSeller(false);
                navigate("/");
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg"
            >
              <PowerOff className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-gray-600 text-sm">Products</p>
                <p className="text-gray-900">
                  {products.length}/{productLimit()}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <PowerOff className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-gray-600 text-sm">Active Products</p>
                <p className="text-gray-900">{activeProducts}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Eye className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-gray-600 text-sm">Products Views</p>
                <p className="text-gray-900">{totalViews}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-gray-600 text-sm">Profile Views</p>
                <p className="text-gray-900">{profileViews()}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Add Product Button */}
        <div className="mb-6">
          <Link
            to="/seller/product/add"
            className={`inline-flex items-center gap-2 px-4 py-3 rounded-lg transition-colors ${
              products.length >= productLimit()
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-green-600 text-white hover:bg-green-700"
            }`}
            onClick={(e) => {
              if (products.length >= productLimit()) {
                e.preventDefault();
                alert(
                  `You have reached the product limit (${productLimit()}). Delete some products to add new ones.`
                );
              }
            }}
          >
            <Plus className="w-5 h-5" />
            <span>Add New Product</span>
          </Link>
        </div>

        {/* Products List */}
        <div>
          <h2 className="text-gray-900 mb-4">My Products</h2>
          {products.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-lg">
              <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">No products yet</p>
              <Link
                to="/seller/product/add"
                className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                <span>Add Your First Product</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {products.map((product) => (
                <div
                  key={String(product.id)}
                  className="bg-white rounded-lg shadow-sm p-4 flex gap-4"
                >
                  {/* Product Image */}
                  <div className="w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 relative">
                    <img
                      src={
                        product.images && product.images.length
                          ? product.images[0]
                          : "/placeholder.png"
                      }
                      alt={product.name}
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
                      {product.name}
                    </h3>
                    <p className="text-green-600 mb-2">
                      {typeof product.price === "number"
                        ? formatPrice(product.price)
                        : formatPrice(0)}
                    </p>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Eye className="w-4 h-4" />
                        <span>{product.views ?? 0} views</span>
                      </div>
                      <span>
                        {formatDate(
                          (product.createdAt as string) ??
                            (product.created_at as string) ??
                            new Date().toISOString()
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2">
                    <Link
                      to={`/seller/product/edit/${product.id}`}
                      className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors"
                      title="Edit"
                    >
                      <Edit className="w-5 h-5" />
                    </Link>
                    <button
                      onClick={() => deleteProduct(product.id)}
                      className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
