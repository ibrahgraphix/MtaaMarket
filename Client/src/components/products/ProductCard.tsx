// src/components/products/ProductCard.tsx
import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Eye } from "lucide-react";
import { formatPrice } from "../../utils/helpers";
interface ProductCardProps {
  product: {
    id?: string | number;
    title?: string;
    price?: number | string;
    images?: string[];
    views_count?: number;
    location?: string;
    city?: string;
    street?: string;
    region?: string;
    created_at?: string;
    [key: string]: any;
  };
  seller?: {
    id?: string | number;
    shop_name?: string;
    city?: string;
    street?: string;
    region?: string;
    [key: string]: any;
  } | null;
  onClick?: (id: string | number | undefined) => void;
}
function formatDateShort(dateStr?: string | null) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}
export function ProductCard({ product, seller, onClick }: ProductCardProps) {
  const firstImage = product?.images?.[0] || "/placeholder-image.jpg";
  const title = product?.title || "Untitled product";
  const priceNumber = Number(product?.price ?? 0);
  const priceLabel = formatPrice(Number.isNaN(priceNumber) ? 0 : priceNumber);
  const shopName = seller?.shop_name || "Seller";
  // Determine location as "City, Street" using seller if product doesn't have it
  const city = product?.city || seller?.city || "Unknown city";
  const street =
    product?.street || seller?.street || product?.location || "Unknown street";
  const location = `${city}, ${street}`;
  const views = Math.max(0, Math.floor(Number(product?.views_count ?? 0)));
  const created = formatDateShort(product?.created_at);
  const handleClick = () => onClick?.(product?.id);
  return (
    <div
      className="bg-white rounded-lg shadow-sm overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      {/* Image */}
      <div className="aspect-square overflow-hidden bg-gray-100">
        <img
          src={firstImage}
          alt={title}
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src = "/placeholder-image.jpg";
          }}
        />
      </div>
      {/* Content area */}
      <div className="p-3">
        <div className="flex items-start gap-3">
          {/* Left: stacked info */}
          <div className="flex-1 min-w-0">
            {/* Product name - BOLD */}
            <h3
              className="font-bold text-gray-900 text-sm sm:text-base line-clamp-2 mb-1"
              title={title}
            >
              {title}
            </h3>
            {/* Company name - Now clickable */}
            <Link
              to={`/seller/${seller?.id}`}
              className="text-gray-700 mb-1 truncate block hover:text-green-600 transition-colors"
              style={{ fontSize: "0.85rem" }}
              title={shopName}
              onClick={(e) => e.stopPropagation()}
            >
              {shopName}
            </Link>
            {/* Price */}
            <div
              className="text-green-600 font-semibold mb-1"
              style={{ fontSize: "0.95rem" }}
            >
              {priceLabel}
            </div>
            {/* Location with smaller icon */}
            <div
              className="flex items-center gap-1 text-gray-500 mb-1"
              style={{ fontSize: "0.72rem" }}
            >
              <MapPin className="w-3 h-3 text-gray-400" />
              <span className="truncate">{location}</span>
            </div>
            {/* Date */}
            <div className="text-gray-400" style={{ fontSize: "0.68rem" }}>
              {created ? `Posted ${created}` : ""}
            </div>
          </div>
          {/* Right: views */}
          <div className="flex-shrink-0 flex flex-col items-center justify-start ml-2 pt-1">
            <div className="flex items-center gap-2 text-gray-700">
              <Eye className="w-4 h-4" />
              <span className="text-sm font-medium">{views}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
