import React, { useEffect, useState } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import { ArrowLeft, MapPin, Phone, Eye, Package } from "lucide-react";
import { ProductCard } from "../components/products/ProductCard";
import { generateWhatsAppLink, generateCallLink } from "../utils/helpers";
import {
  fetchProducts,
  fetchSellerProfile,
  incrementSellerProfileView,
} from "../services/api";

export function SellerShopPage() {
  const params = useParams<Record<string, string | undefined>>();
  const location = useLocation();

  // Accept multiple possible param names: sellerId, id, slug, shopSlug
  const routeParam =
    params.sellerId ?? params.id ?? params.slug ?? params.shopSlug ?? null;
  const queryParam = new URLSearchParams(location.search).get("sellerId");
  const sellerIdentifier = routeParam ?? queryParam ?? null;

  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [sellerProfile, setSellerProfile] = useState<any | null>(null);

  useEffect(() => {
    async function loadSellerProductsAndProfile() {
      setLoading(true);
      setError(null);
      setProducts([]);
      setSellerProfile(null);

      if (!sellerIdentifier) {
        setError("No seller id provided");
        setLoading(false);
        return;
      }

      try {
        // 1) fetch products for the seller
        const fetched = await fetchProducts({ sellerId: sellerIdentifier });
        const normalizedProducts = Array.isArray(fetched)
          ? fetched
          : fetched?.products ?? [];
        setProducts(normalizedProducts);

        // 2) fetch seller profile (public endpoint)
        try {
          const profile = await fetchSellerProfile(String(sellerIdentifier));
          // fetchSellerProfile returns either { ... } seller-like object or {} when none
          if (profile && Object.keys(profile).length > 0) {
            setSellerProfile(profile);
          }
        } catch (pfErr) {
          // ignore; we'll still render based on products if available
          console.warn("Failed to fetch seller profile", pfErr);
        }

        // 3) increment seller profile view once per device per 24 hours
        try {
          const viewedKey = `viewed_seller_${sellerIdentifier}`;
          const lastStr = localStorage.getItem(viewedKey);
          const now = Date.now();
          const oneDayMs = 24 * 60 * 60 * 1000;
          const last = lastStr ? parseInt(lastStr, 10) : 0;
          if (!lastStr || now - last > oneDayMs) {
            // try incrementing on server
            await incrementSellerProfileView(String(sellerIdentifier));
            localStorage.setItem(viewedKey, String(now));
            // optionally refresh profile to show updated count
            try {
              const refreshed = await fetchSellerProfile(
                String(sellerIdentifier)
              );
              if (refreshed && Object.keys(refreshed).length > 0) {
                setSellerProfile(refreshed);
              }
            } catch (re) {
              // ignore
            }
          }
        } catch (incErr) {
          console.warn("Failed to increment seller profile view", incErr);
        }
      } catch (err: any) {
        console.error("Failed to fetch seller products", err);
        setError(err?.message ?? "Failed to fetch products");
      } finally {
        setLoading(false);
      }
    }

    loadSellerProductsAndProfile();
  }, [sellerIdentifier]);

  // Determine if we have seller details from the first product or from fetched profile
  const firstProduct = products?.[0] ?? null;
  const rawSellerFromProduct =
    firstProduct?.seller ??
    firstProduct?.shop ??
    (firstProduct
      ? {
          id:
            firstProduct.sellerId ?? firstProduct.seller_id ?? sellerIdentifier,
          shop_name: firstProduct.shop_name ?? firstProduct.shopName,
          whatsapp_number:
            firstProduct.whatsapp_number ??
            firstProduct.whatsappNumber ??
            firstProduct.whatsapp,
          phone_number: firstProduct.phone ?? firstProduct.phone_number,
          bio: firstProduct.seller_bio ?? firstProduct.bio,
          city: firstProduct.city,
          region: firstProduct.region,
          street: firstProduct.street ?? firstProduct.location,
          profile_views:
            firstProduct.profile_views ?? firstProduct.profileViews ?? 0,
        }
      : null);

  // prefer sellerProfile fetched from API, otherwise fallback to rawSellerFromProduct
  const rawSeller = sellerProfile ?? rawSellerFromProduct;

  // If there are no products AND no seller profile, treat as not found
  if (!loading && (!products || products.length === 0) && !rawSeller) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Shop not found</p>
          <Link to="/" className="text-green-600 hover:underline">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  // If still loading, show loading UI
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500">Loading shop...</p>
        </div>
      </div>
    );
  }

  // Normalize seller fields
  const normalizedSeller = {
    id:
      rawSeller?.id ??
      rawSeller?.sellerId ??
      rawSeller?.seller_id ??
      sellerIdentifier ??
      "",
    shopName:
      rawSeller?.shop_name ??
      rawSeller?.shopName ??
      rawSeller?.name ??
      "Seller",
    bio: rawSeller?.bio ?? "",
    region: rawSeller?.region ?? "",
    city: rawSeller?.city ?? "",
    street: rawSeller?.street ?? rawSeller?.location ?? "",
    whatsappNumber:
      rawSeller?.whatsapp_number ??
      rawSeller?.whatsappNumber ??
      rawSeller?.whatsapp ??
      "",
    phoneNumber:
      rawSeller?.phone ??
      rawSeller?.phone_number ??
      rawSeller?.phoneNumber ??
      "",
    productCount: products.length,
    profileViews: rawSeller?.profile_views ?? rawSeller?.profileViews ?? 0,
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
            <span className="text-gray-900">Seller Shop</span>
            <div className="w-10"></div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Seller Profile */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-start gap-4 mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-700 rounded-full flex items-center justify-center text-white text-2xl flex-shrink-0">
              {String(normalizedSeller.shopName || "S")
                .charAt(0)
                .toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-gray-900 mb-2">
                {normalizedSeller.shopName}
              </h1>
              <p className="text-gray-600 mb-3">{normalizedSeller.bio}</p>

              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 flex-shrink-0" />
                  <span>
                    {normalizedSeller.street}, {normalizedSeller.city}{" "}
                    {normalizedSeller.region}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <Package className="w-4 h-4" />
                    <span>{normalizedSeller.productCount} products</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Eye className="w-4 h-4" />
                    <span>{normalizedSeller.profileViews} profile views</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <a
              href={generateCallLink(normalizedSeller.phoneNumber)}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <Phone className="w-5 h-5" />
              <span>Call</span>
            </a>
            <a
              href={generateWhatsAppLink(
                normalizedSeller.whatsappNumber,
                "General Inquiry",
                normalizedSeller.id
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              <span>WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Products */}
        <div>
          <h2 className="text-gray-900 mb-4">Products ({products.length})</h2>
          {products.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-lg">
              <p className="text-gray-500">No products available</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map((product) => (
                <ProductCard
                  key={product.id ?? product._id ?? JSON.stringify(product)}
                  product={product}
                  seller={
                    product.seller ?? {
                      id: normalizedSeller.id,
                      shopName: normalizedSeller.shopName,
                      shop_name: normalizedSeller.shopName,
                      city: normalizedSeller.city,
                      street: normalizedSeller.street,
                      region: normalizedSeller.region,
                      whatsapp_number: normalizedSeller.whatsappNumber,
                      phone: normalizedSeller.phoneNumber,
                    }
                  }
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
