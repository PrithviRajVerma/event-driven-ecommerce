export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  imageUrl: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductRequest {
  name: string;
  description: string;
  price: number;
  currency?: string;
  imageUrl: string;
  active?: boolean;
}

export interface UpdateProductRequest {
  name: string;
  description: string;
  price: number;
  currency?: string;
  imageUrl: string;
  active?: boolean;
}
