import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ShoppingBag,
  Heart,
  ShieldCheck,
  Truck,
  RotateCcw,
  Minus,
  Plus,
} from 'lucide-react';
import { productApi } from '../api/productApi';
import { inventoryApi } from '../api/inventoryApi';
import { Product } from '../types/product';
import { Inventory } from '../types/inventory';
import { useCart } from '../hooks/useCart';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/common/Badge';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [inventory, setInventory] = useState<Inventory | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [imgError, setImgError] = useState(false);

  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  useEffect(() => {
    if (!id) return;

    setIsLoading(true);
    Promise.all([
      productApi.getProductById(id),
      inventoryApi.getStock(id).catch(() => null),
    ])
      .then(([prodData, invData]) => {
        setProduct(prodData);
        setInventory(invData);
        if (prodData?.name) {
          document.title = `${prodData.name} | Kinetic Goods`;
        }
      })
      .catch((err) => console.error('Failed to load product detail', err))
      .finally(() => setIsLoading(false));
  }, [id]);

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto py-8 animate-pulse space-y-6">
        <div className="h-5 bg-[#EFECE6] rounded w-28" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 bg-white rounded-3xl border border-[#E6E2D8] p-6 sm:p-10">
          <div className="aspect-square bg-[#EFECE6] rounded-2xl" />
          <div className="space-y-4">
            <div className="h-6 bg-[#EFECE6] rounded w-24" />
            <div className="h-9 bg-[#EFECE6] rounded w-3/4" />
            <div className="h-8 bg-[#EFECE6] rounded w-1/4" />
            <div className="h-24 bg-[#EFECE6] rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-20 bg-white rounded-3xl border border-[#E6E2D8] max-w-xl mx-auto">
        <h1 className="text-2xl font-display font-bold text-[#141413]">Product Not Found</h1>
        <p className="text-sm text-[#57534E] mt-2">
          This item may have been removed or is no longer available.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532D] transition"
        >
          Back to Catalog
        </Link>
      </div>
    );
  }

  const availableStock = inventory?.availableQuantity ?? 25;
  const isOutOfStock = availableStock <= 0;
  const maxSelectable = Math.min(10, Math.max(1, availableStock));
  const saved = isInWishlist(product.id);

  const handleAddToCart = async () => {
    setIsAdding(true);
    try {
      await addToCart(product.id, quantity, product.price);
    } catch {
      showToast('Could not add item to bag. Please try again.', 'error');
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      <nav aria-label="Breadcrumb">
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] hover:text-[#141413] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Products</span>
        </Link>
      </nav>

      <div className="bg-white rounded-3xl border border-[#E6E2D8] overflow-hidden grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 p-6 sm:p-10">
        {/* Product Image */}
        <div className="aspect-square rounded-2xl bg-[#EFECE6] overflow-hidden border border-[#E6E2D8]/60 flex items-center justify-center">
          <img
            src={imgError || !product.imageUrl ? FALLBACK_IMAGE : product.imageUrl}
            alt={product.name}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center"
          />
        </div>

        {/* Details & Actions */}
        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              {isOutOfStock ? (
                <Badge variant="danger">Out of Stock</Badge>
              ) : availableStock < 5 ? (
                <Badge variant="warning">Only {availableStock} left in stock</Badge>
              ) : (
                <Badge variant="success">In Stock &bull; Ready to Ship</Badge>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-display font-extrabold text-[#141413] leading-tight">
              {product.name}
            </h1>

            <div className="text-3xl font-extrabold text-[#141413] tabular-nums">
              ${Number(product.price).toFixed(2)}
            </div>

            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              {product.description ||
                'Designed for everyday durability and tactile precision. Backed by our 2-year hardware warranty and 30-day returns.'}
            </p>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-5 pt-6 border-t border-[#E6E2D8]">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#141413]">Quantity</span>
              <div className="inline-flex items-center border border-[#E6E2D8] rounded-full bg-[#F7F5F0] p-0.5">
                <button
                  type="button"
                  disabled={isOutOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-2 text-[#57534E] hover:text-[#141413] disabled:opacity-40 rounded-full hover:bg-[#EFECE6] transition"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-bold text-[#141413] tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={isOutOfStock || quantity >= maxSelectable}
                  onClick={() => setQuantity((q) => Math.min(maxSelectable, q + 1))}
                  aria-label="Increase quantity"
                  className="p-2 text-[#57534E] hover:text-[#141413] disabled:opacity-40 rounded-full hover:bg-[#EFECE6] transition"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock || isAdding}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-full font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <ShoppingBag className="w-5 h-5" />
                <span>
                  {isOutOfStock
                    ? 'Currently Unavailable'
                    : isAdding
                    ? 'Adding to Bag...'
                    : 'Add to Bag'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                aria-pressed={saved}
                className={`px-5 py-3.5 rounded-full border font-semibold text-sm transition flex items-center justify-center gap-2 ${
                  saved
                    ? 'border-red-200 bg-red-50 text-red-600'
                    : 'border-[#E6E2D8] bg-[#F7F5F0] text-[#57534E] hover:text-[#141413] hover:border-[#141413]/30'
                }`}
              >
                <Heart className={`w-5 h-5 ${saved ? 'fill-current' : ''}`} />
                <span className="sm:hidden">{saved ? 'Saved' : 'Save'}</span>
              </button>
            </div>

            <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#57534E] border-t border-[#E6E2D8]">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#166534] shrink-0" />
                <span>Free shipping $75+</span>
              </div>
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-[#166534] shrink-0" />
                <span>30-day returns</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#166534] shrink-0" />
                <span>2-year warranty</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
