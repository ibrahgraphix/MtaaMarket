import { Home, Search, PlusCircle, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

export function BottomNav() {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2 z-40 sm:hidden">
      <div className="flex items-center justify-around max-w-md mx-auto">
        <Link
          to="/"
          className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${
            isActive('/') ? 'text-green-600' : 'text-gray-600'
          }`}
        >
          <Home className="w-6 h-6" />
          <span className="text-xs">Home</span>
        </Link>

        <Link
          to="/"
          className="flex flex-col items-center gap-1 p-2 rounded-lg text-gray-600"
        >
          <Search className="w-6 h-6" />
          <span className="text-xs">Search</span>
        </Link>

        <Link
          to="/seller/product/add"
          className="flex flex-col items-center gap-1 p-2 rounded-lg text-gray-600"
        >
          <PlusCircle className="w-6 h-6" />
          <span className="text-xs">Sell</span>
        </Link>

        <Link
          to="/seller/dashboard"
          className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${
            isActive('/seller/dashboard') ? 'text-green-600' : 'text-gray-600'
          }`}
        >
          <User className="w-6 h-6" />
          <span className="text-xs">Account</span>
        </Link>
      </div>
    </nav>
  );
}
