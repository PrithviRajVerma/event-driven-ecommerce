import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, RotateCcw } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#141413] text-[#F7F5F0]/80 text-sm mt-auto border-t border-[#141413]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white font-display font-bold text-lg">
              <div className="w-8 h-8 rounded-lg bg-[#166534] flex items-center justify-center text-white text-sm">
                K
              </div>
              <span>KineticGoods</span>
            </Link>
            <p className="text-[#F7F5F0]/65 text-sm leading-relaxed max-w-sm">
              Thoughtfully curated tech, tactile desk essentials, and everyday carry designed for clarity, durability, and daily focus.
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-[#F7F5F0]/70">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#22C55E]" />
                <span>Free Shipping $75+</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4 text-[#22C55E]" />
                <span>30-Day Returns</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
                <span>2-Year Warranty</span>
              </span>
            </div>
          </div>

          {/* Shop Links */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Shop
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/products" className="text-[#F7F5F0]/70 hover:text-white transition">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/products?sort=price-asc" className="text-[#F7F5F0]/70 hover:text-white transition">
                  Everyday Essentials
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="text-[#F7F5F0]/70 hover:text-white transition">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/cart" className="text-[#F7F5F0]/70 hover:text-white transition">
                  Shopping Bag
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/orders" className="text-[#F7F5F0]/70 hover:text-white transition">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link to="/payments" className="text-[#F7F5F0]/70 hover:text-white transition">
                  Payment History
                </Link>
              </li>
              <li>
                <Link to="/notifications" className="text-[#F7F5F0]/70 hover:text-white transition">
                  Messages &amp; Updates
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-[#F7F5F0]/70 hover:text-white transition">
                  Member Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-[#F7F5F0]/70 hover:text-white transition">
                  Create an Account
                </Link>
              </li>
              <li className="text-[#F7F5F0]/55 text-xs pt-1">
                Support hours: Mon–Fri, 9am–6pm EST
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F7F5F0]/55">
          <span>&copy; {new Date().getFullYear()} Kinetic Goods. All rights reserved.</span>
          <div className="flex items-center gap-6">
            <span>Secure Encrypted Checkout</span>
            <span>Express Dispatch</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
