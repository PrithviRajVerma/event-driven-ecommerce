import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, Heart } from 'lucide-react';
import { CartItem } from '../../types/cart';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import { cartApi } from '../../api/cartApi';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';

interface CartItemRowProps {
  item: CartItem;
  onNavigate?: () => void;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&auto=format&fit=crop&q=70';

export const CartItemRow: React.FC<CartItemRowProps> = ({ item, onNavigate }) => {
  const { updateQuantity, removeFromCart, refreshCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { refreshWishlist } = useWishlist();
  const { showToast } = useToast();
  const [imgError, setImgError] = useState(false);

  const productName = item.product?.name || `Item #${item.productId.substring(0, 8)}`;
  const imageSrc = imgError || !item.product?.imageUrl ? FALLBACK_IMAGE : item.product.imageUrl;

  const handleMoveToWishlist = async () => {
    try {
      await cartApi.moveToWishlist(item.productId);
      await Promise.all([refreshCart(), refreshWishlist()]);
      showToast('Moved item to your wishlist.', 'success', {
        label: 'View',
        to: '/wishlist',
      });
    } catch {
      showToast('Could not move item to wishlist.', 'error');
    }
  };

  return (
    <div className="py-4 flex items-center gap-4 border-b border-[#E6E2D8] last:border-b-0">
      <Link
        to={`/products/${item.productId}`}
        onClick={onNavigate}
        className="w-16 h-16 rounded-xl bg-[#EFECE6] border border-[#E6E2D8] overflow-hidden shrink-0"
      >
        <img
          src={imageSrc}
          alt={productName}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </Link>

      <div className="flex-1 min-w-0">
        <Link
          to={`/products/${item.productId}`}
          onClick={onNavigate}
          className="text-sm font-semibold text-[#141413] hover:text-[#166534] transition line-clamp-1"
        >
          {productName}
        </Link>
        <div className="text-xs text-[#57534E] mt-0.5 tabular-nums">
          ${Number(item.unitPrice).toFixed(2)} each
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          {/* Quantity Stepper */}
          <div className="inline-flex items-center border border-[#E6E2D8] rounded-lg bg-[#F7F5F0]">
            <button
              type="button"
              onClick={() => updateQuantity(item.productId, Math.max(0, item.quantity - 1))}
              className="p-1.5 text-[#57534E] hover:text-[#141413] hover:bg-[#EFECE6] rounded-l-lg transition"
              aria-label={`Decrease quantity of ${productName}`}
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2.5 text-xs font-semibold text-[#141413] tabular-nums">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => updateQuantity(item.productId, item.quantity + 1)}
              className="p-1.5 text-[#57534E] hover:text-[#141413] hover:bg-[#EFECE6] rounded-r-lg transition"
              aria-label={`Increase quantity of ${productName}`}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-bold text-sm text-[#141413] tabular-nums mr-1">
              ${Number(item.subtotal).toFixed(2)}
            </span>
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleMoveToWishlist}
                aria-label={`Save ${productName} to wishlist`}
                className="p-1.5 text-[#78716C] hover:text-[#166534] rounded-lg hover:bg-[#F0FDF4] transition"
              >
                <Heart className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => removeFromCart(item.productId)}
              aria-label={`Remove ${productName} from bag`}
              className="p-1.5 text-[#78716C] hover:text-red-600 rounded-lg hover:bg-red-50 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
