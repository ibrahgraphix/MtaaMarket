import { Search, Menu, Store, LogIn, UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import { MobileMenu } from "./MobileMenu";

interface HeaderProps {
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  showSearch?: boolean;
  showAuthButtons?: boolean;
  isAuthenticated?: boolean;
}

export function Header({
  searchQuery = "",
  onSearchChange,
  showSearch = true,
  showAuthButtons = false,
  isAuthenticated = false,
}: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <>
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-700 rounded-lg flex items-center justify-center">
                <Store className="w-6 h-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <div className="text-gray-900">MtaaMarket</div>
                <div className="text-xs text-gray-500">Smart Shopping</div>
              </div>
            </Link>

            {/* Auth Buttons & Menu */}
            <div className="flex items-center gap-2">
              {showAuthButtons && (
                <>
                  <Link
                    to="/login"
                    className="hidden sm:flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Login</span>
                  </Link>
                  <Link
                    to="/signup"
                    className="hidden sm:flex items-center gap-2 px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Sign Up</span>
                  </Link>
                  {/* Mobile Auth Buttons */}
                  <Link
                    to="/login"
                    className="sm:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Login"
                  >
                    <LogIn className="w-5 h-5 text-gray-700" />
                  </Link>
                  <Link
                    to="/signup"
                    className="sm:hidden p-2 bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors"
                    title="Sign Up"
                  >
                    <UserPlus className="w-5 h-5" />
                  </Link>
                </>
              )}
              <button
                onClick={() => setIsMenuOpen(true)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Menu className="w-6 h-6 text-gray-700" />
              </button>
            </div>
          </div>

          {/* Search */}
          {showSearch && onSearchChange && (
            <div className="pb-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Mobile Menu */}
      <MobileMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        isAuthenticated={isAuthenticated}
      />
    </>
  );
}
