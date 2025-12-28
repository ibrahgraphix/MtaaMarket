// src/pages/ProductDetailPage.tsx
import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Phone, Share2, Eye, Calendar, Tag } from "lucide-react";
import { ImageGallery } from "../components/products/ImageGallery";
import { SellerCard } from "../components/seller/SellerCard";
import {
  formatPrice,
  formatDate,
  generateWhatsAppLink,
  shareViaWhatsApp,
  copyToClipboard,
  generateShareText,
} from "../utils/helpers";
import { fetchProduct, incrementProductView } from "../services/api";

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [product, setProduct] = useState<any>(null);
  const [seller, setSeller] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setError("No product ID provided");
      setLoading(false);
      return;
    }
    async function loadProduct() {
      try {
        setLoading(true);
        setError(null);
        const fetchedProduct = await fetchProduct(id);
        console.log("Fetched product:", fetchedProduct); // Debug log
        setProduct(fetchedProduct);
        // Seller is enriched in fetchedProduct
        const enrichedSeller = fetchedProduct?.seller;
        if (enrichedSeller) {
          setSeller({
            ...enrichedSeller,
            shop_name: enrichedSeller.shop_name,
            bio: enrichedSeller.bio,
            city: enrichedSeller.city,
            region: enrichedSeller.region,
            whatsapp_number: enrichedSeller.whatsapp_number,
            phone_number:
              enrichedSeller.phone_number || enrichedSeller.whatsapp_number,
            product_count: enrichedSeller.product_count || 0,
            profile_views: enrichedSeller.profile_views || 0,
          });
        }
      } catch (err: any) {
        console.error("Failed to fetch product", err);
        setError(err?.message || "Product not found");
      } finally {
        setLoading(false);
      }
    }
    loadProduct();
  }, [id]);

  useEffect(() => {
    if (!product || !id) return;

    const viewedKey = `viewed_product_${id}`;
    const lastViewedStr = localStorage.getItem(viewedKey);
    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    const lastViewed = lastViewedStr ? parseInt(lastViewedStr, 10) : 0;

    if (!lastViewedStr || now - lastViewed > oneDayMs) {
      const incrementViewIfNeeded = async () => {
        try {
          await incrementProductView(id);
          localStorage.setItem(viewedKey, now.toString());
          try {
            const updatedProduct = await fetchProduct(id);
            setProduct(updatedProduct);
            const enrichedSeller = updatedProduct?.seller;
            if (enrichedSeller) {
              setSeller({
                ...enrichedSeller,
                shop_name: enrichedSeller.shop_name,
                bio: enrichedSeller.bio,
                city: enrichedSeller.city,
                region: enrichedSeller.region,
                whatsapp_number: enrichedSeller.whatsapp_number,
                phone_number:
                  enrichedSeller.phone_number || enrichedSeller.whatsapp_number,
                product_count: enrichedSeller.product_count || 0,
                profile_views: enrichedSeller.profile_views || 0,
              });
            }
          } catch (refetchErr) {
            console.error("Refetch failed after increment", refetchErr);
          }
        } catch (incErr) {
          console.error("Failed to increment product view", incErr);
        }
      };
      incrementViewIfNeeded();
    }
  }, [product, id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500">Loading product...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">{error || "Product not found"}</p>
          <button
            onClick={() => navigate("/")}
            className="text-green-600 hover:underline"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const handleCopyLink = async () => {
    const text = generateShareText(product.title, product.id);
    const success = await copyToClipboard(text);
    if (success) {
      alert("Link copied to clipboard!");
      setShowShareMenu(false);
    }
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
            <span className="text-gray-900">Product Details</span>
            <div className="relative">
              <button
                onClick={() => setShowShareMenu(!showShareMenu)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Share2 className="w-6 h-6" />
              </button>
              {showShareMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2">
                  <button
                    onClick={() => {
                      shareViaWhatsApp(product.title, product.id);
                      setShowShareMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-gray-50 transition-colors"
                  >
                    Share via WhatsApp
                  </button>
                  <button
                    onClick={handleCopyLink}
                    className="w-full px-4 py-2 text-left hover:bg-gray-50 transition-colors"
                  >
                    Copy Link
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Column - Images */}
          <div>
            <ImageGallery
              images={product.images || []}
              productName={product.title}
            />
          </div>

          {/* Right Column - Details */}
          <div className="space-y-6">
            {/* Product Info */}
            <div>
              <h1 className="text-gray-900 mb-3">{product.title}</h1>
              <div className="text-green-600 mb-4">
                {formatPrice(product.price)}
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
                <div className="flex items-center gap-1">
                  <Tag className="w-4 h-4" />
                  <span>{product.categories?.name || "Uncategorized"}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  <span>{product.views_count || 0} views</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>Posted {formatDate(product.created_at)}</span>
                </div>
              </div>
              <div>
                <h2 className="text-gray-900 mb-2">Description</h2>
                <p className="text-gray-600 whitespace-pre-line">
                  {product.description}
                </p>
              </div>
            </div>

            {/* Seller Info */}
            {seller && (
              <div>
                <h2 className="text-gray-900 mb-3">Seller Information</h2>
                <SellerCard seller={seller} />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
