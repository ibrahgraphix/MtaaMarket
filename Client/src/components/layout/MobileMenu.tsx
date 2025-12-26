import {
  X,
  Home,
  Store,
  Package,
  User,
  LogIn,
  UserPlus,
  Shield,
  LogOut,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  isAuthenticated?: boolean;
}

export function MobileMenu({
  isOpen,
  onClose,
  isAuthenticated = false,
}: MobileMenuProps) {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleLogout = () => {
    alert("Logged out successfully!");
    onClose();
    navigate("/"); // redirect to homepage
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={onClose}
      ></div>

      {/* Menu Sidebar */}
      <div className="fixed right-0 top-0 h-full w-80 max-w-[85vw] bg-white shadow-xl z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-gray-900">Menu</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Menu Items */}
        <div className="flex-1 overflow-y-auto p-4">
          <nav className="space-y-2">
            {/* Home */}
            <Link
              to="/"
              onClick={onClose}
              className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Home className="w-5 h-5" />
              <span>Home</span>
            </Link>

            {/* Browse Products */}
            <Link
              to="/"
              onClick={onClose}
              className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Package className="w-5 h-5" />
              <span>Browse Products</span>
            </Link>

            {isAuthenticated ? (
              <>
                {/* Seller Dashboard */}
                <Link
                  to="/seller/dashboard"
                  onClick={onClose}
                  className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <Store className="w-5 h-5" />
                  <span>My Shop</span>
                </Link>

                {/* My Account */}
                <Link
                  to="/seller/dashboard"
                  onClick={onClose}
                  className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <User className="w-5 h-5" />
                  <span>My Account</span>
                </Link>

                {/* Divider */}
                <div className="border-t my-2"></div>

                {/* Admin (Optional) */}
                <Link
                  to="/admin"
                  onClick={onClose}
                  className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <Shield className="w-5 h-5" />
                  <span>Admin Dashboard</span>
                </Link>

                {/* Logout */}
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                {/* Divider */}
                <div className="border-t my-2"></div>

                {/* Login */}
                <Link
                  to="/login"
                  onClick={onClose}
                  className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <LogIn className="w-5 h-5" />
                  <span>Login</span>
                </Link>

                {/* Sign Up */}
                <Link
                  to="/signup"
                  onClick={onClose}
                  className="flex items-center gap-3 px-4 py-3 bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors"
                >
                  <UserPlus className="w-5 h-5" />
                  <span>Sign Up</span>
                </Link>
              </>
            )}
          </nav>
        </div>

        {/* Footer */}
        <div className="border-t p-4">
          <div className="text-center text-sm text-gray-500">
            <p>MarketHub v1.0</p>
            <p className="text-xs mt-1">WhatsApp-First Marketplace</p>
          </div>
        </div>
      </div>
    </>
  );
}
