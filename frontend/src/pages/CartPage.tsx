import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, ArrowRight, ArrowLeft, Truck } from 'lucide-react';
import { useCart } from '../hooks/useCart';
import { CartItemRow } from '../components/cart/CartItemRow';

const FREE_SHIPPING_THRESHOLD = 75;

export const CartPage: React.FC = () => {
  const { cart, itemCount, clearCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Shopping Bag | Kinetic Goods';
  }, []);

  if (!cart || !cart.items || cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-20 px-6 text-center bg-white rounded-3xl border border-dashed border-[#E6E2D8]">
        <div className="w-16 h-16 rounded-2xl bg-[#EFECE6] flex items-center justify-center mx-auto mb-4">
          <ShoppingBag className="w-8 h-8 text-[#78716C]" />
        </div>
        <h1 className="text-2xl font-display font-bold text-[#141413]">Your shopping bag is empty</h1>
        <p className="text-sm text-[#57534E] mt-2 max-w-sm mx-auto">
          Looks like you haven&apos;t added any essentials yet. Explore our collection to find your next upgrade.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#166534] hover:bg-[#14532D] text-white font-semibold text-sm transition"
        >
          <span>Explore Collection</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const subtotal = Number(cart.totalAmount);
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-3xl font-display font-extrabold text-[#141413]">
            Shopping Bag
          </h1>
          <p className="text-sm text-[#57534E] mt-1 tabular-nums">
            {itemCount} {itemCount === 1 ? 'item' : 'items'} ready for checkout
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-[#78716C] hover:text-red-600 underline underline-offset-4 self-start sm:self-auto transition"
        >
          Clear All Items
        </button>
      </div>

      {/* Free Shipping Banner */}
      <div className="bg-white border border-[#E6E2D8] rounded-2xl px-5 py-3.5 flex items-center gap-3 text-sm">
        <Truck className="w-5 h-5 text-[#166534] shrink-0" />
        {remainingForFreeShipping > 0 ? (
          <span className="text-[#57534E]">
            Add{' '}
            <strong className="text-[#141413] tabular-nums">
              ${remainingForFreeShipping.toFixed(2)}
            </strong>{' '}
            more to qualify for complimentary express shipping.
          </span>
        ) : (
          <span className="font-semibold text-[#14532D]">
            Your order qualifies for complimentary express shipping.
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Items List */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E6E2D8] p-6">
          <div>
            {cart.items.map((item) => (
              <CartItemRow key={item.productId} item={item} />
            ))}
          </div>

          <div className="pt-6 mt-4 border-t border-[#E6E2D8]">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#57534E] hover:text-[#141413] transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Continue Shopping</span>
            </Link>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E6E2D8] p-6 h-fit space-y-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-display font-bold text-[#141413]">Order Summary</h2>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between text-[#57534E]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#141413] tabular-nums">
                ${subtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-[#57534E]">
              <span>Shipping</span>
              <span className="text-[#14532D] font-semibold">
                {remainingForFreeShipping === 0 ? 'Free' : 'Calculated at checkout'}
              </span>
            </div>
            <div className="flex justify-between text-[#57534E]">
              <span>Estimated Tax</span>
              <span className="tabular-nums">$0.00</span>
            </div>
            <div className="pt-4 border-t border-[#E6E2D8] flex justify-between text-base font-bold text-[#141413]">
              <span>Total</span>
              <span className="text-lg text-[#14532D] tabular-nums">
                ${subtotal.toFixed(2)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-full text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] transition"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
