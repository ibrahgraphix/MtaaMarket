// src/App.tsx
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { HomePage } from "./pages/HomePage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import { SellerShopPage } from "./pages/SellerShopPage";
import { SellerDashboard } from "./pages/SellerDashboard";
import { SellerRegistration } from "./pages/SellerRegistration";
import { AddEditProduct } from "./pages/AddEditProduct";
import { AdminDashboard } from "./pages/AdminDashboard";
import { LoginPage } from "./pages/LoginPage";
import { SignupPage } from "./pages/SignupPage";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        {/* Product detail */}
        <Route path="/product/:id" element={<ProductDetailPage />} />

        {/* Seller shop - support both /seller/:sellerId and /shop/:sellerId */}
        <Route path="/seller/:sellerId" element={<SellerShopPage />} />
        <Route path="/shop/:sellerId" element={<SellerShopPage />} />

        {/* Seller dashboard & flows */}
        <Route path="/seller/dashboard" element={<SellerDashboard />} />
        <Route path="/seller/register" element={<SellerRegistration />} />
        <Route path="/seller/product/add" element={<AddEditProduct />} />
        <Route path="/seller/product/edit/:id" element={<AddEditProduct />} />

        {/* Admin */}
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </Router>
  );
}
