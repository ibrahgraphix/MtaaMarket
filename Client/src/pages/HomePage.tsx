// src/pages/HomePage.tsx
import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "../components/layout/Header";
import { BottomNav } from "../components/layout/BottomNav";
import { ProductCard } from "../components/products/ProductCard";
import { ProductFilters } from "../components/products/ProductFilters";
import { FilterOptions } from "../types";
import { fetchProducts } from "../services/api";

export function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<FilterOptions>({
    category: "All",
    minPrice: "",
    maxPrice: "",
    sortBy: "latest",
  });
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    setLoading(true);
    try {
      const data = await fetchProducts();
      setProducts(data);
    } catch (err) {
      console.error("Failed to fetch products", err);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }

  const handleProductClick = (productId: string) => {
    navigate(`/product/${productId}`);
  };

  const filteredProducts = useMemo(() => {
    let list = [...products];

    // Filter by search query (local search)
    if (searchQuery) {
      list = list.filter((p) =>
        p.title?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter by category
    if (filters.category !== "All") {
      list = list.filter((p) => p.categories?.name === filters.category);
    }

    // Price filters
    if (filters.minPrice)
      list = list.filter((p) => Number(p.price) >= Number(filters.minPrice));
    if (filters.maxPrice)
      list = list.filter((p) => Number(p.price) <= Number(filters.maxPrice));

    // Sort
    if (filters.sortBy === "latest") {
      list.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    } else if (filters.sortBy === "price-low") {
      list.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (filters.sortBy === "price-high") {
      list.sort((a, b) => Number(b.price) - Number(a.price));
    }

    return list;
  }, [products, searchQuery, filters]);

  const getSeller = (product: any) => {
    return product.seller ?? { id: product.seller_id, shop_name: "Seller" };
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20 sm:pb-0">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        showAuthButtons={true}
        isAuthenticated={false}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Page Title */}
        <div className="mb-6">
          <h1 className="text-gray-900 mb-1">Discover Products</h1>
          <p className="text-gray-600">
            {filteredProducts.length} product
            {filteredProducts.length !== 1 ? "s" : ""} available
          </p>
        </div>

        {/* Filters */}
        <ProductFilters
          filters={filters}
          onFilterChange={setFilters}
          isOpen={isFilterOpen}
          onToggle={() => setIsFilterOpen(!isFilterOpen)}
        />

        {/* Products Grid */}
        {loading ? (
          <div className="text-center py-16">Loading...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-500">No products found</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                seller={getSeller(product)}
                onClick={() => handleProductClick(product.id)}
              />
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
