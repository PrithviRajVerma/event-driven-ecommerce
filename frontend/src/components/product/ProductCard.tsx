import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Heart, Check } from 'lucide-react';
import { Product } from '../../types/product';
import { useCart } from '../../hooks/useCart';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';

interface ProductCardProps {
  product: Product;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=75';

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { showToast } = useToast();
  const [isAdding, setIsAdding] = useState(false);
  const [imgError, setImgError] = useState(false);

  const saved = isInWishlist(product.id);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsAdding(true);
    try {
      await addToCart(product.id, 1, product.price);
    } catch {
      showToast('Could not add item to bag. Please try again.', 'error');
    } finally {
      setTimeout(() => setIsAdding(false), 600);
    }
  };

  const handleWishlistClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWishlist(product.id);
  };

  return (
    <article className="group bg-white rounded-2xl border border-[#E6E2D8] overflow-hidden transition-colors hover:border-[#141413]/30 flex flex-col h-full">
      {/* Product Image */}
      <Link
        to={`/products/${product.id}`}
        className="relative block aspect-[4/3] bg-[#EFECE6] overflow-hidden"
      >
        <img
          src={imgError || !product.imageUrl ? FALLBACK_IMAGE : product.imageUrl}
          alt={product.name}
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500 ease-out"
        />

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={handleWishlistClick}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={saved}
          className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition ${
            saved
              ? 'bg-white text-red-600 shadow-sm'
              : 'bg-white/85 text-[#57534E] hover:text-red-600 hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
        </button>
      </Link>

      {/* Details */}
      <div className="p-4 sm:p-5 flex flex-col flex-grow">
        <div className="mb-3">
          <Link
            to={`/products/${product.id}`}
            className="font-display font-bold text-base text-[#141413] group-hover:text-[#166534] transition line-clamp-1"
          >
            {product.name}
          </Link>
          <p className="text-xs text-[#57534E] line-clamp-2 mt-1 leading-relaxed">
            {product.description || 'Crafted for daily reliability with a 2-year warranty and express dispatch.'}
          </p>
        </div>

        <div className="mt-auto pt-3 flex items-center justify-between border-t border-[#E6E2D8]/70 gap-3">
          <span className="text-lg font-bold text-[#141413] tabular-nums">
            ${Number(product.price).toFixed(2)}
          </span>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isAdding}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition ${
              isAdding
                ? 'bg-[#14532D] text-white'
                : 'bg-[#166534] hover:bg-[#14532D] text-white active:scale-95'
            }`}
          >
            {isAdding ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add to Bag</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
