import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, ShoppingBag, ArrowRight, Truck } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { CartItemRow } from './CartItemRow';

const FREE_SHIPPING_THRESHOLD = 75;

export const CartDrawer: React.FC = () => {
  const { cart, isDrawerOpen, closeDrawer, itemCount, clearCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  const subtotal = Number(cart?.totalAmount || 0);
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const shippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  const handleCheckoutClick = () => {
    closeDrawer();
    navigate('/checkout');
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      {/* Backdrop */}
      <div
        onClick={closeDrawer}
        aria-hidden="true"
        className="fixed inset-0 bg-[#141413]/45 backdrop-blur-sm transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl border-l border-[#E6E2D8] flex flex-col animate-drawer-in">
          {/* Drawer Header */}
          <div className="px-6 py-4 border-b border-[#E6E2D8] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#166534]" />
              <h2 id="cart-drawer-title" className="text-base font-bold text-[#141413]">
                Your Bag ({itemCount})
              </h2>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close shopping bag"
              className="p-1.5 text-[#78716C] hover:text-[#141413] rounded-full hover:bg-[#EFECE6] transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress */}
          {cart?.items && cart.items.length > 0 && (
            <div className="px-6 py-3 bg-[#F7F5F0] border-b border-[#E6E2D8] space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#57534E]">
                <Truck className="w-4 h-4 text-[#166534] shrink-0" />
                {remainingForFreeShipping > 0 ? (
                  <span>
                    Add{' '}
                    <strong className="text-[#141413] tabular-nums">
                      ${remainingForFreeShipping.toFixed(2)}
                    </strong>{' '}
                    more for complimentary express shipping
                  </span>
                ) : (
                  <span className="text-[#14532D] font-semibold">
                    You unlocked complimentary express shipping
                  </span>
                )}
              </div>
              <div className="w-full h-1.5 bg-line rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#166534] rounded-full transition-all duration-300"
                  style={{ width: `${shippingProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Items List */}
          <div className="flex-1 overflow-y-auto px-6 py-2">
            {!cart?.items || cart.items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 rounded-2xl bg-[#EFECE6] flex items-center justify-center mb-4">
                  <ShoppingBag className="w-7 h-7 text-[#78716C]" />
                </div>
                <p className="text-base font-display font-bold text-[#141413]">Your bag is empty</p>
                <p className="text-sm text-[#57534E] mt-1 max-w-xs">
                  Explore our curated tech and everyday essentials to get started.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    navigate('/products');
                  }}
                  className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold transition"
                >
                  <span>Browse Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div>
                {cart.items.map((item) => (
                  <CartItemRow key={item.productId} item={item} onNavigate={closeDrawer} />
                ))}
              </div>
            )}
          </div>

          {/* Drawer Footer */}
          {cart && cart.items && cart.items.length > 0 && (
            <div className="p-6 border-t border-[#E6E2D8] bg-[#F7F5F0] space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#57534E] font-medium">Estimated Subtotal</span>
                <span className="text-xl font-bold text-[#141413] tabular-nums">
                  ${subtotal.toFixed(2)}
                </span>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleCheckoutClick}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-full text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] transition"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      navigate('/cart');
                    }}
                    className="text-xs font-semibold text-[#57534E] hover:text-[#141413] underline underline-offset-4 transition"
                  >
                    View Full Bag
                  </button>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-xs font-medium text-[#78716C] hover:text-red-600 transition"
                  >
                    Clear Bag
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
