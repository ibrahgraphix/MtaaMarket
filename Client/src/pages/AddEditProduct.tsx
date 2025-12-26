// AddEdit.tsx
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Upload, X } from "lucide-react";
import { CATEGORIES } from "../data/mockData";
import {
  addSellerProduct,
  updateSellerProduct,
  fetchProduct,
} from "../services/api";

export function AddEditProduct() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;
  // For editing flow you might fetch product details by id and populate initial state.
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    description: "",
    category: CATEGORIES.find((c) => c !== "All") || "Phones",
    isActive: true,
  });
  // image URLs pasted by user or existing
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  // files selected from device
  const [files, setFiles] = useState<File[]>([]);
  const [filePreviews, setFilePreviews] = useState<string[]>([]);
  // UI mode: either show Upload UI or Paste URL UI (user can toggle)
  const [imageMode, setImageMode] = useState<"upload" | "url">("url");
  // drag state for dropzone styling
  const [isDragging, setIsDragging] = useState(false);
  // file input ref so we can open file dialog programmatically
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const MAX_FILES = 8;
  const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB per file
  // create previews whenever files change. revoke old previews to avoid leaks.
  useEffect(() => {
    // revoke previous preview urls
    filePreviews.forEach((u) => {
      try {
        URL.revokeObjectURL(u);
      } catch {
        // ignore
      }
    });
    const urls = files.map((f) => URL.createObjectURL(f));
    setFilePreviews(urls);
    return () => {
      urls.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // ignore
        }
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]); // note: filePreviews handled inside effect
  // Load product data for editing
  useEffect(() => {
    if (isEditing && id) {
      const loadProduct = async () => {
        try {
          const product = await fetchProduct(id);
          setFormData({
            name: product.title || "",
            price: product.price ? String(product.price) : "",
            description: product.description || "",
            category:
              product.categories?.name ||
              CATEGORIES.find((c) => c !== "All") ||
              "Phones",
            isActive: product.is_active ?? true,
          });
          setImageUrls(product.images || []);
        } catch (err: any) {
          console.error("Failed to fetch product:", err);
          alert(err?.message || "Failed to load product details");
          navigate("/seller/dashboard");
        }
      };
      loadProduct();
    }
  }, [id, isEditing, navigate]);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (imageUrls.length + files.length === 0) {
      alert("Please add at least one product image (upload or paste URL)");
      return;
    }
    try {
      const payload = {
        title: formData.name,
        price: Number(formData.price),
        description: formData.description,
        category: formData.category,
        isActive: formData.isActive ?? true, // Ensure active by default
        imageUrls,
        files,
      };
      if (isEditing && id) {
        await updateSellerProduct(id, payload);
        alert("Product updated successfully!");
      } else {
        await addSellerProduct(payload);
        alert("Product added successfully!");
      }
      navigate("/seller/dashboard");
    } catch (err: any) {
      console.error("Add/Edit product error", err);
      alert(err?.message || "Failed to save product");
    }
  };
  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]:
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    });
  };
  const addImageUrl = () => {
    if (!newImageUrl.trim()) return;
    const currentTotal = imageUrls.length + files.length;
    if (currentTotal >= MAX_FILES) {
      alert(`Maximum ${MAX_FILES} images reached. Remove some to add new.`);
      return;
    }
    setImageUrls([...imageUrls, newImageUrl.trim()]);
    setNewImageUrl("");
  };
  const removeImage = (index: number) => {
    setImageUrls(imageUrls.filter((_, i) => i !== index));
  };
  function validateAndAddFiles(selectedFiles: FileList | File[]) {
    if (!selectedFiles) return;
    const arr = Array.from(selectedFiles);
    const currentTotal = imageUrls.length + files.length;
    if (currentTotal >= MAX_FILES) {
      alert(`Maximum ${MAX_FILES} images reached. Remove some to add new.`);
      return;
    }
    const remainingSlots = MAX_FILES - currentTotal;
    const accepted: File[] = [];
    for (const f of arr) {
      if (accepted.length >= remainingSlots) break;
      if (!f.type.startsWith("image/")) {
        // skip non-images
        continue;
      }
      if (f.size > MAX_FILE_SIZE_BYTES) {
        // skip files too big
        alert(`File "${f.name}" is larger than 5MB and was skipped.`);
        continue;
      }
      accepted.push(f);
    }
    if (accepted.length === 0) return;
    setFiles((prev) => [...prev, ...accepted]);
    // reset input value so same file can be selected again if needed
    if (fileInputRef.current) fileInputRef.current.value = "";
  }
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files;
    if (!selected) return;
    validateAndAddFiles(selected);
  }
  const removeFile = (index: number) => {
    // revoke the preview URL for the removed file
    try {
      if (filePreviews[index]) URL.revokeObjectURL(filePreviews[index]);
    } catch {
      /* ignore */
    }
    setFiles(files.filter((_, i) => i !== index));
  };
  // drop handlers
  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }
  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }
  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dtFiles = e.dataTransfer.files;
    if (!dtFiles) return;
    validateAndAddFiles(dtFiles);
  }
  // open file dialog (used when user clicks the Upload button)
  function openFileDialog() {
    setImageMode("upload");
    // small timeout to ensure mode updated (not strictly necessary)
    setTimeout(() => {
      fileInputRef.current?.click();
    }, 0);
  }
  const remainingSlots = MAX_FILES - (imageUrls.length + files.length);
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link
              to="/seller/dashboard"
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <span className="text-gray-900">
              {isEditing ? "Edit Product" : "Add Product"}
            </span>
            <div className="w-10"></div>
          </div>
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-lg shadow-sm p-6 space-y-6"
        >
          {/* Product Name */}
          <div>
            <label htmlFor="name" className="block text-gray-700 mb-2">
              Product Name *
            </label>
            <input
              type="text"
              id="name"
              name="name"
              required
              placeholder="e.g., iPhone 13 Pro"
              value={formData.name}
              onChange={handleChange}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          {/* Price */}
          <div>
            <label htmlFor="price" className="block text-gray-700 mb-2">
              Price (TZS) *
            </label>
            <input
              type="number"
              id="price"
              name="price"
              required
              min="0"
              step="1000"
              placeholder="0"
              value={formData.price}
              onChange={handleChange}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          {/* Category */}
          <div>
            <label htmlFor="category" className="block text-gray-700 mb-2">
              Category *
            </label>
            <select
              id="category"
              name="category"
              required
              value={formData.category}
              onChange={handleChange}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              {CATEGORIES.filter((c) => c !== "All").map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-gray-700 mb-2">
              Description *
            </label>
            <textarea
              id="description"
              name="description"
              required
              rows={5}
              placeholder="Describe your product in detail..."
              value={formData.description}
              onChange={handleChange}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
            />
          </div>
          {/* Images */}
          <div>
            <label className="block text-gray-700 mb-2">Product Images *</label>
            {/* Mode toggle */}
            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={openFileDialog}
                className={`px-3 py-2 rounded-lg border flex items-center gap-2 ${
                  imageMode === "upload"
                    ? "bg-green-600 text-white border-green-600"
                    : "bg-white text-gray-700 border-gray-200"
                }`}
                disabled={remainingSlots <= 0}
              >
                <Upload className="w-4 h-4" />
                Upload from device
              </button>
              <button
                type="button"
                onClick={() => setImageMode("url")}
                className={`px-3 py-2 rounded-lg border ${
                  imageMode === "url"
                    ? "bg-green-600 text-white border-green-600"
                    : "bg-white text-gray-700 border-gray-200"
                }`}
                disabled={remainingSlots <= 0}
              >
                Paste image URL
              </button>
            </div>
            {/* Hidden native file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
            {/* Upload mode: show dropzone */}
            {imageMode === "upload" && remainingSlots > 0 && (
              <div
                onDragOver={handleDragOver}
                onDragEnter={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`mb-4 border-2 rounded-lg p-4 flex flex-col items-center justify-center text-center ${
                  isDragging
                    ? "border-dashed border-green-500 bg-green-50"
                    : "border-dashed border-gray-200 bg-white"
                }`}
              >
                <div className="mb-3">
                  <p className="text-sm text-gray-700">
                    Click{" "}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-block px-3 py-1 bg-green-600 text-white rounded-md ml-1"
                    >
                      Choose files
                    </button>{" "}
                    or drag & drop images here (max {remainingSlots} remaining,
                    5MB each).
                  </p>
                </div>
              </div>
            )}
            {/* URL mode: paste input */}
            {imageMode === "url" && remainingSlots > 0 && (
              <div className="flex gap-2 mb-4">
                <input
                  type="url"
                  placeholder="Paste image URL (e.g., from Unsplash)"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <button
                  type="button"
                  onClick={addImageUrl}
                  className="px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                >
                  <Upload className="w-5 h-5" />
                  <span className="hidden sm:inline">Add</span>
                </button>
              </div>
            )}
            {/* Selected images grid */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Selected images ({imageUrls.length + files.length}/{MAX_FILES})
              </label>
              {imageUrls.length + files.length === 0 ? (
                <p className="text-gray-500 text-sm">
                  No images selected yet. Add some above.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {imageUrls.map((url, index) => (
                    <div
                      key={index}
                      className="relative aspect-square rounded-lg overflow-hidden bg-gray-100"
                    >
                      <img
                        src={url}
                        alt={`Product image ${index + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            "/placeholder-image.jpg";
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {filePreviews.map((preview, index) => (
                    <div
                      key={`file-${index}`}
                      className="relative aspect-square rounded-lg overflow-hidden bg-gray-100"
                    >
                      <img
                        src={preview}
                        alt={`Pending upload ${files[index]?.name || index}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <p className="text-sm text-gray-500 mt-2">
              {remainingSlots <= 0
                ? "Maximum images reached."
                : "You can switch between Upload and Paste URL to add more."}
            </p>
          </div>
          {/* Active Status */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="isActive"
              name="isActive"
              checked={formData.isActive}
              onChange={handleChange}
              className="w-5 h-5 text-green-600 rounded focus:ring-2 focus:ring-green-500"
            />
            <label htmlFor="isActive" className="text-gray-700">
              Make product active (visible to buyers)
            </label>
          </div>
          {/* Submit */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate("/seller/dashboard")}
              className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              {isEditing ? "Update Product" : "Add Product"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
