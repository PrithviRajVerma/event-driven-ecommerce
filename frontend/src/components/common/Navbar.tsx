import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShoppingBag,
  Heart,
  LogOut,
  Shield,
  Search,
  Menu,
  X,
  User,
  Package,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const { wishlistCount } = useWishlist();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchTerm, setSearchTerm] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get('q') || '';
    setSearchTerm(q);
  }, [location.search]);

  const handleLogout = async () => {
    await logout();
    showToast('You have been signed out.', 'info');
    navigate('/');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      navigate(`/products?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/products');
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#166534] focus:text-white focus:rounded-lg focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Subtle Storefront Announcement Strip */}
      <div className="bg-[#141413] text-[#F7F5F0] text-xs py-2 px-4 text-center font-medium tracking-wide">
        Complimentary express shipping on orders over $75 &middot; 30-day hassle-free returns
      </div>

      <header className="sticky top-0 z-40 bg-[#F7F5F0]/95 backdrop-blur-md border-b border-[#E6E2D8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            {/* Left: Mobile Menu + Brand + Nav */}
            <div className="flex items-center gap-3 lg:gap-8">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
                className="md:hidden p-2 -ml-2 text-[#57534E] hover:text-[#141413] rounded-lg hover:bg-[#EFECE6] transition"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <Link to="/" className="flex items-center gap-2.5 shrink-0">
                <div className="w-8 h-8 rounded-lg bg-[#166534] flex items-center justify-center text-white font-display font-bold text-base">
                  K
                </div>
                <span className="font-display font-bold text-lg text-[#141413] tracking-tight">
                  Kinetic<span className="text-[#166534]">Goods</span>
                </span>
              </Link>

              <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm font-medium">
                <Link
                  to="/products"
                  className={`transition ${
                    isActive('/products')
                      ? 'text-[#166534] font-semibold'
                      : 'text-[#57534E] hover:text-[#141413]'
                  }`}
                >
                  Shop All
                </Link>
                {isAuthenticated && (
                  <>
                    <Link
                      to="/orders"
                      className={`transition ${
                        isActive('/orders')
                          ? 'text-[#166534] font-semibold'
                          : 'text-[#57534E] hover:text-[#141413]'
                      }`}
                    >
                      Orders
                    </Link>
                    <Link
                      to="/payments"
                      className={`transition ${
                        isActive('/payments')
                          ? 'text-[#166534] font-semibold'
                          : 'text-[#57534E] hover:text-[#141413]'
                      }`}
                    >
                      Payments
                    </Link>
                    <Link
                      to="/notifications"
                      className={`transition ${
                        isActive('/notifications')
                          ? 'text-[#166534] font-semibold'
                          : 'text-[#57534E] hover:text-[#141413]'
                      }`}
                    >
                      Updates
                    </Link>
                    <Link
                      to="/wishlist"
                      className={`transition ${
                        isActive('/wishlist')
                          ? 'text-[#166534] font-semibold'
                          : 'text-[#57534E] hover:text-[#141413]'
                      }`}
                    >
                      Wishlist
                    </Link>
                  </>
                )}
                {isAdmin && (
                  <Link
                    to="/admin/products"
                    className={`inline-flex items-center gap-1.5 transition ${
                      isActive('/admin/products')
                        ? 'text-[#14532D] font-semibold'
                        : 'text-[#57534E] hover:text-[#166534]'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Catalog Admin</span>
                  </Link>
                )}
              </nav>
            </div>

            {/* Center: Search Bar (Desktop) */}
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className="hidden sm:flex flex-1 max-w-md mx-2"
            >
              <div className="relative w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search desk gear, audio, everyday carry..."
                  aria-label="Search products"
                  className="w-full pl-10 pr-4 py-2 bg-white border border-[#E6E2D8] rounded-full text-sm text-[#141413] placeholder:text-[#78716C] focus:border-[#166534] transition"
                />
              </div>
            </form>

            {/* Right: Wishlist, Cart, Account */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {isAuthenticated && (
                <Link
                  to="/wishlist"
                  aria-label={`Saved wishlist (${wishlistCount} items)`}
                  className="relative p-2 text-[#57534E] hover:text-[#141413] rounded-full hover:bg-[#EFECE6] transition"
                >
                  <Heart className="w-5 h-5" />
                  {wishlistCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center text-[10px] font-bold text-white bg-amber-700 rounded-full tabular-nums">
                      {wishlistCount}
                    </span>
                  )}
                </Link>
              )}

              <button
                type="button"
                onClick={openDrawer}
                aria-label={`Open shopping bag (${itemCount} items)`}
                className="relative p-2 text-[#57534E] hover:text-[#141413] rounded-full hover:bg-[#EFECE6] transition"
              >
                <ShoppingBag className="w-5 h-5" />
                {itemCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center text-[10px] font-bold text-white bg-[#166534] rounded-full tabular-nums">
                    {itemCount}
                  </span>
                )}
              </button>

              {isAuthenticated ? (
                <div className="flex items-center gap-2 pl-2 ml-1 border-l border-[#E6E2D8]">
                  <Link
                    to="/orders"
                    className="hidden lg:flex items-center gap-2 text-right px-2 py-1 rounded-lg hover:bg-[#EFECE6] transition"
                  >
                    <div className="w-7 h-7 rounded-full bg-[#DCFCE7] text-[#14532D] flex items-center justify-center text-xs font-bold uppercase">
                      {user?.email?.charAt(0) || 'U'}
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="text-xs font-semibold text-[#141413] max-w-[120px] truncate">
                        {user?.email?.split('@')[0]}
                      </span>
                      <span className="text-[10px] text-[#78716C]">
                        {isAdmin ? 'Store Admin' : 'Member'}
                      </span>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Sign out"
                    className="p-2 text-[#57534E] hover:text-red-600 rounded-full hover:bg-red-50 transition"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 pl-1">
                  <Link
                    to="/login"
                    className="px-3 py-1.5 text-sm font-semibold text-[#57534E] hover:text-[#141413] rounded-lg transition"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="hidden sm:inline-flex px-4 py-1.5 text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] rounded-full transition"
                  >
                    Join
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Search + Drawer Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden pb-4 pt-2 border-t border-[#E6E2D8] space-y-3">
              <form onSubmit={handleSearchSubmit} role="search">
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search products..."
                    aria-label="Search products"
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E6E2D8] rounded-xl text-sm text-[#141413] placeholder:text-[#78716C]"
                  />
                </div>
              </form>

              <nav aria-label="Mobile" className="flex flex-col space-y-1">
                <Link
                  to="/products"
                  className="px-3 py-2.5 rounded-xl text-sm font-medium text-[#141413] hover:bg-[#EFECE6] transition"
                >
                  Shop All Products
                </Link>
                <Link
                  to="/cart"
                  className="px-3 py-2.5 rounded-xl text-sm font-medium text-[#141413] hover:bg-[#EFECE6] transition flex items-center justify-between"
                >
                  <span>Shopping Bag</span>
                  <span className="text-xs font-semibold text-[#166534] tabular-nums">{itemCount}</span>
                </Link>
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/orders"
                      className="px-3 py-2.5 rounded-xl text-sm font-medium text-[#141413] hover:bg-[#EFECE6] transition flex items-center gap-2"
                    >
                      <Package className="w-4 h-4 text-[#78716C]" />
                      <span>My Orders</span>
                    </Link>
                    <Link
                      to="/payments"
                      className="px-3 py-2.5 rounded-xl text-sm font-medium text-[#141413] hover:bg-[#EFECE6] transition flex items-center gap-2"
                    >
                      <span>Payment History</span>
                    </Link>
                    <Link
                      to="/notifications"
                      className="px-3 py-2.5 rounded-xl text-sm font-medium text-[#141413] hover:bg-[#EFECE6] transition flex items-center gap-2"
                    >
                      <span>Messages &amp; Updates</span>
                    </Link>
                    <Link
                      to="/wishlist"
                      className="px-3 py-2.5 rounded-xl text-sm font-medium text-[#141413] hover:bg-[#EFECE6] transition flex items-center gap-2"
                    >
                      <Heart className="w-4 h-4 text-[#78716C]" />
                      <span>Saved Wishlist</span>
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin/products"
                        className="px-3 py-2.5 rounded-xl text-sm font-medium text-[#14532D] hover:bg-[#F0FDF4] transition flex items-center gap-2"
                      >
                        <Shield className="w-4 h-4" />
                        <span>Catalog Admin</span>
                      </Link>
                    )}
                  </>
                ) : (
                  <Link
                    to="/register"
                    className="px-3 py-2.5 rounded-xl text-sm font-semibold text-[#166534] hover:bg-[#F0FDF4] transition flex items-center gap-2"
                  >
                    <User className="w-4 h-4" />
                    <span>Create Account</span>
                  </Link>
                )}
              </nav>
            </div>
          )}
        </div>
      </header>
    </>
  );
};
