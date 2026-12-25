export interface CartItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  product?: {
    name: string;
    imageUrl: string;
    price: number;
  };
}

export interface Cart {
  cartId: string;
  customerId?: string | null;
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
  updatedAt: string;
}

export interface AddToCartRequest {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface UpdateCartItemRequest {
  quantity: number;
}

export interface WishlistItem {
  productId: string;
  addedAt: string;
  product?: {
    name: string;
    description: string;
    price: number;
    imageUrl: string;
  };
}

export interface Wishlist {
  customerId: string;
  items: WishlistItem[];
}
