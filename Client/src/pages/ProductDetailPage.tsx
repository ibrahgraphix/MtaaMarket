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
          // Do not set localStorage on failure to allow retry on refresh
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
            {/* Contact Actions - Sticky on Mobile */}
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 lg:static lg:border-0 lg:p-0">
              <div className="max-w-7xl mx-auto grid grid-cols-2 gap-3">
                <a
                  href={`tel:${
                    seller?.phone_number || seller?.whatsapp_number
                  }`}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <Phone className="w-5 h-5" />
                  <span>Call Seller</span>
                </a>
                <a
                  href={generateWhatsAppLink(
                    seller?.whatsapp_number,
                    product.title,
                    product.id
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
