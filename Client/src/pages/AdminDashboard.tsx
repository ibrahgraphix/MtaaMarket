import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Ban, Eye, Trash2, AlertCircle } from "lucide-react";
import { MOCK_PRODUCTS, MOCK_SELLERS } from "../data/mockData";
import { formatPrice, formatDate } from "../utils/helpers";
import { Product, Seller } from "../types";

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<"products" | "sellers">(
    "products"
  );
  const [products, setProducts] = useState(MOCK_PRODUCTS);
  const [sellers, setSellers] = useState(MOCK_SELLERS);

  const blockProduct = (productId: string) => {
    if (confirm("Are you sure you want to unpublish this product?")) {
      setProducts(
        products.map((p) =>
          p.id === productId ? { ...p, isActive: false } : p
        )
      );
    }
  };

  const deleteProduct = (productId: string) => {
    if (
      confirm(
        "Are you sure you want to delete this product? This action cannot be undone."
      )
    ) {
      setProducts(products.filter((p) => p.id !== productId));
    }
  };

  const blockSeller = (sellerId: string) => {
    if (
      confirm(
        "Are you sure you want to block this seller? They will not be able to list products."
      )
    ) {
      setSellers(
        sellers.map((s) => (s.id === sellerId ? { ...s, isBlocked: true } : s))
      );
    }
  };

  const unblockSeller = (sellerId: string) => {
    setSellers(
      sellers.map((s) => (s.id === sellerId ? { ...s, isBlocked: false } : s))
    );
  };

  const getSeller = (sellerId: string): Seller => {
    return sellers.find((s) => s.id === sellerId)!;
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
              {sellers.filter((s) => s.isBlocked).length}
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

        {/* Products Tab */}
        {activeTab === "products" && (
          <div className="space-y-4">
            {products.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-lg">
                <p className="text-gray-500">No products found</p>
              </div>
            ) : (
              products.map((product) => {
                const seller = getSeller(product.sellerId);
                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-lg shadow-sm p-4 flex gap-4"
                  >
                    {/* Product Image */}
                    <div className="w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 relative">
                      <img
                        src={product.images[0]}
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
                        {formatPrice(product.price)}
                      </p>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span>By: {seller.shopName}</span>
                        <div className="flex items-center gap-1">
                          <Eye className="w-4 h-4" />
                          <span>{product.views}</span>
                        </div>
                        <span>{formatDate(product.createdAt)}</span>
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
                    {seller.shopName.charAt(0).toUpperCase()}
                  </div>

                  {/* Seller Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-gray-900">{seller.shopName}</h3>
                      {seller.isBlocked && (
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
                        {seller.city}, {seller.region}
                      </span>
                      <span>{seller.productCount} products</span>
                      <span>{seller.profileViews} views</span>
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
                    {seller.isBlocked ? (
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
