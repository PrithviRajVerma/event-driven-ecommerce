import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Cart } from '../types/cart';
import { cartApi } from '../api/cartApi';
import { productApi } from '../api/productApi';
import { getOrCreateGuestCartId } from '../api/client';
import { useAuth } from '../hooks/useAuth';

interface CartContextType {
  cart: Cart | null;
  itemCount: number;
  isDrawerOpen: boolean;
  isLoading: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addToCart: (productId: string, quantity?: number, unitPrice?: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const hydrateCartProducts = async (rawCart: Cart): Promise<Cart> => {
    if (!rawCart?.items?.length) return rawCart;
    const needsHydration = rawCart.items.some((i) => !i.product);
    if (!needsHydration) return rawCart;
    try {
      const products = await productApi.getActiveProducts();
      const map = new Map(products.map((p) => [p.id, p]));
      return {
        ...rawCart,
        items: rawCart.items.map((item) => {
          const prod = map.get(item.productId);
          return prod
            ? {
                ...item,
                product: {
                  name: prod.name,
                  imageUrl: prod.imageUrl,
                  price: prod.price,
                },
              }
            : item;
        }),
      };
    } catch {
      return rawCart;
    }
  };

  const refreshCart = async () => {
    try {
      setIsLoading(true);
      const data = await cartApi.getCart();
      setCart(await hydrateCartProducts(data));
    } catch (err) {
      console.error('Failed to load cart', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      getOrCreateGuestCartId();
      refreshCart();
    }
  }, [isAuthenticated, authLoading]);

  const openDrawer = () => setIsDrawerOpen(true);
  const closeDrawer = () => setIsDrawerOpen(false);

  const addToCart = async (productId: string, quantity = 1, unitPrice?: number) => {
    setIsLoading(true);
    try {
      const resolvedPrice =
        unitPrice ?? (await productApi.getProductById(productId)).price;
      const updated = await cartApi.addItem({
        productId,
        quantity,
        unitPrice: resolvedPrice,
      });
      setCart(await hydrateCartProducts(updated));
      setIsDrawerOpen(true);
    } finally {
      setIsLoading(false);
    }
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    setIsLoading(true);
    try {
      const updated = await cartApi.updateItem(productId, { quantity });
      setCart(await hydrateCartProducts(updated));
    } finally {
      setIsLoading(false);
    }
  };

  const removeFromCart = async (productId: string) => {
    setIsLoading(true);
    try {
      const updated = await cartApi.removeItem(productId);
      setCart(await hydrateCartProducts(updated));
    } finally {
      setIsLoading(false);
    }
  };

  const clearCart = async () => {
    setIsLoading(true);
    try {
      await cartApi.clearCart();
      setCart(null);
    } finally {
      setIsLoading(false);
    }
  };

  const itemCount = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        isDrawerOpen,
        isLoading,
        openDrawer,
        closeDrawer,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = (): CartContextType => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
