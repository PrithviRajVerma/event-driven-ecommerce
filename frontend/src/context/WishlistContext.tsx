import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Wishlist } from '../types/cart';
import { cartApi } from '../api/cartApi';
import { productApi } from '../api/productApi';
import { useAuth } from '../hooks/useAuth';
import { useToast } from './ToastContext';

interface WishlistContextType {
  wishlist: Wishlist | null;
  wishlistCount: number;
  isLoading: boolean;
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<void>;
  removeFromWishlist: (productId: string) => Promise<void>;
  refreshWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [wishlist, setWishlist] = useState<Wishlist | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const hydrateWishlistProducts = async (raw: Wishlist): Promise<Wishlist> => {
    if (!raw?.items?.length) return raw;
    const needsHydration = raw.items.some((i) => !i.product);
    if (!needsHydration) return raw;
    try {
      const products = await productApi.getActiveProducts();
      const map = new Map(products.map((p) => [p.id, p]));
      return {
        ...raw,
        items: raw.items.map((item) => {
          const prod = map.get(item.productId);
          return prod
            ? {
                ...item,
                product: {
                  name: prod.name,
                  description: prod.description,
                  price: prod.price,
                  imageUrl: prod.imageUrl,
                },
              }
            : item;
        }),
      };
    } catch {
      return raw;
    }
  };

  const refreshWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlist(null);
      return;
    }
    setIsLoading(true);
    try {
      const data = await cartApi.getWishlist();
      setWishlist(await hydrateWishlistProducts(data));
    } catch (err) {
      console.error('Failed to load wishlist', err);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist]);

  const isInWishlist = useCallback(
    (productId: string) => {
      return !!wishlist?.items?.some((item) => item.productId === productId);
    },
    [wishlist]
  );

  const toggleWishlist = async (productId: string) => {
    if (!isAuthenticated) {
      showToast('Sign in to save items to your wishlist.', 'info', {
        label: 'Sign In',
        to: '/login',
      });
      return;
    }

    try {
      if (isInWishlist(productId)) {
        const updated = await cartApi.removeFromWishlist(productId);
        setWishlist(await hydrateWishlistProducts(updated));
        showToast('Removed from your wishlist.', 'info');
      } else {
        const updated = await cartApi.addToWishlist(productId);
        setWishlist(await hydrateWishlistProducts(updated));
        showToast('Saved to your wishlist.', 'success', {
          label: 'View',
          to: '/wishlist',
        });
      }
    } catch (err) {
      console.error('Wishlist error', err);
      showToast('Could not update wishlist. Please try again.', 'error');
    }
  };

  const removeFromWishlist = async (productId: string) => {
    try {
      const updated = await cartApi.removeFromWishlist(productId);
      setWishlist(await hydrateWishlistProducts(updated));
      showToast('Removed from wishlist.', 'info');
    } catch (err) {
      console.error('Failed to remove wishlist item', err);
      showToast('Could not remove item from wishlist.', 'error');
    }
  };

  const wishlistCount = wishlist?.items?.length || 0;

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistCount,
        isLoading,
        isInWishlist,
        toggleWishlist,
        removeFromWishlist,
        refreshWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = (): WishlistContextType => {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return ctx;
};
