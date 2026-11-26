import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, CreditCard, Lock, ArrowLeft, LogIn } from 'lucide-react';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { orderApi } from '../api/orderApi';
import { useToast } from '../context/ToastContext';

export const CheckoutPage: React.FC = () => {
  const { cart, refreshCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CREDIT_CARD');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Checkout | Kinetic Goods';
  }, []);

  if (!cart || !cart.items || cart.items.length === 0) {
    return (
      <div className="max-w-md mx-auto py-20 text-center bg-white rounded-3xl border border-[#E6E2D8] p-8">
        <h1 className="text-xl font-display font-bold text-[#141413]">Your bag is empty</h1>
        <p className="text-sm text-[#57534E] mt-2">
          Add items to your bag before checking out.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532D] transition"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  const subtotal = Number(cart.totalAmount);
  const shippingFree = subtotal >= 75;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isAuthenticated) {
      showToast('Please sign in to complete your order.', 'info', {
        label: 'Sign In',
        to: '/login?redirect=/checkout',
      });
      navigate('/login?redirect=/checkout');
      return;
    }

    const formattedAddress = `${fullName.trim()}, ${street.trim()}, ${city.trim()} ${postalCode.trim()}`;

    setIsSubmitting(true);
    try {
      const order = await orderApi.checkout({
        shippingAddress: formattedAddress,
        paymentMethod,
      });

      await refreshCart();
      showToast('Order placed successfully!', 'success');
      navigate(`/orders/${order.id}/confirmation`);
    } catch (err: any) {
      console.error('Checkout failed', err);
      setError(err.response?.data?.message || 'Unable to place your order. Please check your details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      <Link
        to="/cart"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] hover:text-[#141413] transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to Bag</span>
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h1 className="text-3xl font-display font-extrabold text-[#141413]">
          Checkout
        </h1>
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
          <Lock className="w-3.5 h-3.5 text-[#166534]" />
          <span>Encrypted &amp; Secure Checkout</span>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="bg-amber-50 border border-amber-700/25 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-amber-800 font-medium">
            Sign in to save your shipping details and track your order.
          </p>
          <Link
            to="/login?redirect=/checkout"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#141413] text-[#F7F5F0] text-xs font-semibold hover:bg-[#141413]/90 transition self-start sm:self-auto"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In to Continue</span>
          </Link>
        </div>
      )}

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-2xl">
          {error}
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Shipping & Payment Form */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white rounded-2xl border border-[#E6E2D8] p-6 space-y-4">
            <h2 className="text-lg font-display font-bold text-[#141413]">Shipping Details</h2>

            <div className="space-y-4">
              <div>
                <label htmlFor="checkout-name" className="block text-xs font-semibold text-[#57534E] mb-1.5">
                  Full Name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full px-3.5 py-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413] placeholder:text-[#78716C]"
                />
              </div>

              <div>
                <label htmlFor="checkout-street" className="block text-xs font-semibold text-[#57534E] mb-1.5">
                  Street Address
                </label>
                <input
                  id="checkout-street"
                  type="text"
                  required
                  autoComplete="street-address"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="742 Evergreen Terrace, Apt 4B"
                  className="w-full px-3.5 py-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413] placeholder:text-[#78716C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="checkout-city" className="block text-xs font-semibold text-[#57534E] mb-1.5">
                    City &amp; State
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    required
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Portland, OR"
                    className="w-full px-3.5 py-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413] placeholder:text-[#78716C]"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-postal" className="block text-xs font-semibold text-[#57534E] mb-1.5">
                    Postal Code
                  </label>
                  <input
                    id="checkout-postal"
                    type="text"
                    required
                    autoComplete="postal-code"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="97205"
                    className="w-full px-3.5 py-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413] placeholder:text-[#78716C]"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-[#E6E2D8] p-6 space-y-4">
            <h2 className="text-lg font-display font-bold text-[#141413]">Payment Method</h2>
            <div className="space-y-3">
              <label
                className={`flex items-center p-4 border rounded-xl cursor-pointer transition ${
                  paymentMethod === 'CREDIT_CARD'
                    ? 'border-[#166534] bg-[#F0FDF4]/40'
                    : 'border-[#E6E2D8] hover:bg-[#F7F5F0]'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'CREDIT_CARD'}
                  onChange={() => setPaymentMethod('CREDIT_CARD')}
                  className="text-[#166534] focus:ring-[#166534]"
                />
                <CreditCard className="w-5 h-5 ml-3 mr-2.5 text-[#57534E]" />
                <div>
                  <span className="text-sm font-semibold text-[#141413] block">
                    Credit or Debit Card
                  </span>
                  <span className="text-xs text-[#57534E]">
                    Visa, Mastercard, American Express
                  </span>
                </div>
              </label>

              <label
                className={`flex items-center p-4 border rounded-xl cursor-pointer transition ${
                  paymentMethod === 'STRIPE'
                    ? 'border-[#166534] bg-[#F0FDF4]/40'
                    : 'border-[#E6E2D8] hover:bg-[#F7F5F0]'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'STRIPE'}
                  onChange={() => setPaymentMethod('STRIPE')}
                  className="text-[#166534] focus:ring-[#166534]"
                />
                <ShieldCheck className="w-5 h-5 ml-3 mr-2.5 text-[#57534E]" />
                <div>
                  <span className="text-sm font-semibold text-[#141413] block">
                    Express Card Checkout
                  </span>
                  <span className="text-xs text-[#57534E]">
                    Fast, encrypted one-step authorization
                  </span>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Order Summary Box */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E6E2D8] p-6 h-fit space-y-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-display font-bold text-[#141413]">Order Summary</h2>

          <ul className="divide-y divide-[#E6E2D8] max-h-60 overflow-y-auto pr-1">
            {cart.items.map((item) => (
              <li key={item.productId} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-[#141413] truncate">
                    {item.product?.name || `Item #${item.productId.substring(0, 8)}`}
                  </p>
                  <p className="text-xs text-[#57534E] tabular-nums">Qty {item.quantity}</p>
                </div>
                <span className="font-semibold text-[#141413] tabular-nums shrink-0">
                  ${Number(item.subtotal).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-2.5 pt-3 border-t border-[#E6E2D8] text-sm">
            <div className="flex justify-between text-[#57534E]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#141413] tabular-nums">
                ${subtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-[#57534E]">
              <span>Shipping</span>
              <span className="text-[#14532D] font-semibold">
                {shippingFree ? 'Free Express' : 'Complimentary'}
              </span>
            </div>
            <div className="pt-3 border-t border-[#E6E2D8] flex justify-between text-base font-bold text-[#141413]">
              <span>Total</span>
              <span className="text-xl text-[#14532D] tabular-nums">
                ${subtotal.toFixed(2)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-5 rounded-full text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-50 transition flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            <span>{isSubmitting ? 'Placing Order...' : `Place Order · $${subtotal.toFixed(2)}`}</span>
          </button>

          <p className="text-[11px] text-[#78716C] text-center leading-relaxed">
            By placing your order, you agree to our 30-day return policy and 2-year hardware warranty.
          </p>
        </div>
      </form>
    </div>
  );
};
