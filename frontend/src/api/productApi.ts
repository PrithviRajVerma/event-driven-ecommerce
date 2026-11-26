import { apiClient } from './client';
import { Product, CreateProductRequest, UpdateProductRequest } from '../types/product';

export const productApi = {
  getActiveProducts: async (): Promise<Product[]> => {
    const { data } = await apiClient.get<Product[]>('/products');
    return data;
  },

  getProductById: async (id: string): Promise<Product> => {
    const { data } = await apiClient.get<Product>(`/products/${id}`);
    return data;
  },

  // Admin routes
  getAllProductsAdmin: async (): Promise<Product[]> => {
    const { data } = await apiClient.get<Product[]>('/admin/products');
    return data;
  },

  getProductAdmin: async (id: string): Promise<Product> => {
    const { data } = await apiClient.get<Product>(`/admin/products/${id}`);
    return data;
  },

  createProduct: async (product: CreateProductRequest): Promise<Product> => {
    const { data } = await apiClient.post<Product>('/admin/products', product);
    return data;
  },

  updateProduct: async (id: string, product: UpdateProductRequest): Promise<Product> => {
    const { data } = await apiClient.put<Product>(`/admin/products/${id}`, product);
    return data;
  },

  deleteProduct: async (id: string): Promise<void> => {
    await apiClient.delete(`/admin/products/${id}`);
  },
};
