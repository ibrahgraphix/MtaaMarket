// src/pages/SellerRegistration.tsx
import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Store } from "lucide-react";
import {
  completeSellerRegistration,
  getSeller,
  setSeller,
  getAuthToken,
} from "../services/api";

export function SellerRegistration() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    phoneNumber: "",
    whatsappNumber: "",
    shopName: "",
    bio: "",
    region: "",
    city: "",
    street: "",
  });

  // Prefill phone/whatsapp if we have seller in localStorage (non-blocking)
  useEffect(() => {
    const existingSeller = getSeller();
    if (existingSeller) {
      setFormData((s) => ({
        ...s,
        phoneNumber: existingSeller.phone ?? s.phoneNumber,
        whatsappNumber:
          existingSeller.whatsapp_number ??
          existingSeller.phone ??
          s.whatsappNumber,
      }));
    }
    // If not authenticated, redirect to login
    if (!getAuthToken()) {
      alert("Please login first");
      navigate("/login");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // minimal client-side validation (required fields)
    if (
      !formData.shopName ||
      !formData.region ||
      !formData.city ||
      !formData.street
    ) {
      alert("Please fill all required fields.");
      return;
    }

    setLoading(true);
    try {
      const res = await completeSellerRegistration({
        shopName: formData.shopName,
        whatsappNumber: formData.whatsappNumber || undefined,
        bio: formData.bio || undefined,
        region: formData.region,
        city: formData.city,
        street: formData.street,
      });

      // success: update local seller copy and navigate
      if (res?.seller) {
        try {
          setSeller(res.seller);
        } catch {}
      }

      alert(
        res?.message || "Registration successful! Redirecting to dashboard."
      );
      navigate("/seller/dashboard");
    } catch (err: any) {
      console.error("Registering seller:", err);
      alert(err?.message || "Registration failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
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
            <span className="text-gray-900">Seller Registration</span>
            <div className="w-10" />
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <Store className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-gray-900 mb-2">Start Selling Today</h1>
          <p className="text-gray-600">
            Create your shop and reach thousands of buyers
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-lg shadow-sm p-6 space-y-6"
        >
          {/* Contact Information */}
          <div>
            <h2 className="text-gray-900 mb-4">Contact Information</h2>
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="phoneNumber"
                  className="block text-gray-700 mb-2"
                >
                  Phone Number *
                </label>
                <input
                  type="tel"
                  id="phoneNumber"
                  name="phoneNumber"
                  required
                  placeholder="+255712345678"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div>
                <label
                  htmlFor="whatsappNumber"
                  className="block text-gray-700 mb-2"
                >
                  WhatsApp Number *
                </label>
                <input
                  type="tel"
                  id="whatsappNumber"
                  name="whatsappNumber"
                  required
                  placeholder="+255712345678"
                  value={formData.whatsappNumber}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>
          </div>

          {/* Shop Information */}
          <div>
            <h2 className="text-gray-900 mb-4">Shop Information</h2>
            <div className="space-y-4">
              <div>
                <label htmlFor="shopName" className="block text-gray-700 mb-2">
                  Shop Name *
                </label>
                <input
                  type="text"
                  id="shopName"
                  name="shopName"
                  required
                  placeholder="e.g., TechHub Store"
                  value={formData.shopName}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div>
                <label htmlFor="bio" className="block text-gray-700 mb-2">
                  Short Bio *
                </label>
                <textarea
                  id="bio"
                  name="bio"
                  required
                  rows={3}
                  placeholder="Tell buyers about your shop..."
                  value={formData.bio}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                />
              </div>
            </div>
          </div>

          {/* Location */}
          <div>
            <h2 className="text-gray-900 mb-4">Location</h2>
            <div className="space-y-4">
              <div>
                <label htmlFor="region" className="block text-gray-700 mb-2">
                  Region *
                </label>
                <select
                  id="region"
                  name="region"
                  required
                  value={formData.region}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <option value="">Select Region</option>
                  <option value="Dar es Salaam">Dar es Salaam</option>
                  <option value="Arusha">Arusha</option>
                  <option value="Mwanza">Mwanza</option>
                  <option value="Dodoma">Dodoma</option>
                  <option value="Mbeya">Mbeya</option>
                </select>
              </div>

              <div>
                <label htmlFor="city" className="block text-gray-700 mb-2">
                  City/District *
                </label>
                <input
                  type="text"
                  id="city"
                  name="city"
                  required
                  placeholder="e.g., Kinondoni"
                  value={formData.city}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div>
                <label htmlFor="street" className="block text-gray-700 mb-2">
                  Street/Area *
                </label>
                <input
                  type="text"
                  id="street"
                  name="street"
                  required
                  placeholder="e.g., Mwenge"
                  value={formData.street}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60"
          >
            {loading ? "Creating shop..." : "Create Shop"}
          </button>
        </form>
      </main>
    </div>
  );
}
