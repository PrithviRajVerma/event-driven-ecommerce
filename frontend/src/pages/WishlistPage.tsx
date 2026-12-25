import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2, ArrowRight } from 'lucide-react';
import { cartApi } from '../api/cartApi';
import { productApi } from '../api/productApi';
import { useCart } from '../hooks/useCart';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&auto=format&fit=crop&q=70';

export const WishlistPage: React.FC = () => {
  const { wishlist, isLoading, removeFromWishlist, refreshWishlist } = useWishlist();
  const { refreshCart, openDrawer } = useCart();
  const { showToast } = useToast();

  useEffect(() => {
    document.title = 'Saved Wishlist | Kinetic Goods';
    refreshWishlist();
  }, [refreshWishlist]);

  const handleMoveToCart = async (productId: string, unitPrice?: number) => {
    try {
      const resolvedPrice =
        unitPrice ?? (await productApi.getProductById(productId)).price;
      await cartApi.moveWishlistItemToCart(productId, 1, resolvedPrice);
      await Promise.all([refreshCart(), refreshWishlist()]);
      showToast('Moved item to your shopping bag.', 'success');
      openDrawer();
    } catch (err) {
      console.error('Failed to move to cart', err);
      showToast('Could not move item to bag.', 'error');
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto py-8 space-y-4 animate-pulse">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-24 bg-[#EFECE6] rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      <div>
        <h1 className="text-3xl font-display font-extrabold text-[#141413]">
          Saved Wishlist
        </h1>
        <p className="text-sm text-[#57534E] mt-1">
          Favorites you have saved for later.
        </p>
      </div>

      {!wishlist || !wishlist.items || wishlist.items.length === 0 ? (
        <div className="text-center py-16 px-6 bg-white rounded-3xl border border-dashed border-[#E6E2D8]">
          <div className="w-14 h-14 rounded-2xl bg-[#EFECE6] flex items-center justify-center mx-auto mb-4">
            <Heart className="w-7 h-7 text-[#78716C]" />
          </div>
          <h2 className="text-lg font-display font-bold text-[#141413]">Your wishlist is empty</h2>
          <p className="text-sm text-[#57534E] mt-1 max-w-xs mx-auto">
            Tap the heart icon on any product to save it here for quick access.
          </p>
          <Link
            to="/products"
            className="mt-5 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold transition"
          >
            <span>Explore Collection</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E6E2D8] divide-y divide-[#E6E2D8] overflow-hidden">
          {wishlist.items.map((item) => {
            const title = item.product?.name || `Item #${item.productId.substring(0, 8)}`;
            return (
              <div
                key={item.productId}
                className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <Link
                    to={`/products/${item.productId}`}
                    className="w-16 h-16 rounded-xl bg-[#EFECE6] border border-[#E6E2D8] overflow-hidden shrink-0"
                  >
                    <img
                      src={item.product?.imageUrl || FALLBACK_IMAGE}
                      alt={title}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="space-y-1 min-w-0">
                    <Link
                      to={`/products/${item.productId}`}
                      className="font-display font-bold text-base text-[#141413] hover:text-[#166534] transition line-clamp-1"
                    >
                      {title}
                    </Link>
                    {item.product?.price !== undefined && (
                      <p className="text-sm font-semibold text-[#141413] tabular-nums">
                        ${Number(item.product.price).toFixed(2)}
                      </p>
                    )}
                    <p className="text-xs text-[#78716C]">
                      Saved {new Date(item.addedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleMoveToCart(item.productId, item.product?.price)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#166534] hover:bg-[#14532D] text-white text-xs font-semibold transition"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Move to Bag</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromWishlist(item.productId)}
                    aria-label={`Remove ${title} from wishlist`}
                    className="p-2 text-[#78716C] hover:text-red-600 rounded-full hover:bg-red-50 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
