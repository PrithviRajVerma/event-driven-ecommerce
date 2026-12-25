import { apiClient } from './client';
import { Cart, AddToCartRequest, UpdateCartItemRequest, Wishlist } from '../types/cart';

export const cartApi = {
  getCart: async (): Promise<Cart> => {
    const { data } = await apiClient.get<Cart>('/cart');
    return data;
  },

  addItem: async (item: AddToCartRequest): Promise<Cart> => {
    const { data } = await apiClient.post<Cart>('/cart/items', item);
    return data;
  },

  updateItem: async (productId: string, update: UpdateCartItemRequest): Promise<Cart> => {
    const { data } = await apiClient.patch<Cart>(`/cart/items/${productId}`, update);
    return data;
  },

  removeItem: async (productId: string): Promise<Cart> => {
    const { data } = await apiClient.delete<Cart>(`/cart/items/${productId}`);
    return data;
  },

  clearCart: async (): Promise<void> => {
    await apiClient.delete('/cart');
  },

  mergeGuestCart: async (guestCartId: string): Promise<Cart> => {
    const { data } = await apiClient.post<Cart>('/cart/merge', { guestCartId });
    return data;
  },

  moveToWishlist: async (productId: string): Promise<void> => {
    await apiClient.post(`/cart/items/${productId}/move-to-wishlist`);
  },

  // Wishlist
  getWishlist: async (): Promise<Wishlist> => {
    const { data } = await apiClient.get<Wishlist>('/wishlist');
    return data;
  },

  addToWishlist: async (productId: string): Promise<Wishlist> => {
    const { data } = await apiClient.post<Wishlist>('/wishlist/items', { productId });
    return data;
  },

  removeFromWishlist: async (productId: string): Promise<Wishlist> => {
    const { data } = await apiClient.delete<Wishlist>(`/wishlist/items/${productId}`);
    return data;
  },

  moveWishlistItemToCart: async (
    productId: string,
    quantity = 1,
    unitPrice: number
  ): Promise<void> => {
    await apiClient.post(`/wishlist/items/${productId}/move-to-cart`, {
      quantity,
      unitPrice,
    });
  },
};
