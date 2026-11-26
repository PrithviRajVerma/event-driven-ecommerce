import { apiClient } from './client';
import {
  Inventory,
  AddStockRequest,
  UpdateStockRequest,
  CreateInventoryRequest,
} from '../types/inventory';

export const inventoryApi = {
  getStock: async (productId: string): Promise<Inventory> => {
    const { data } = await apiClient.get<Inventory>(`/inventory/products/${productId}`);
    return data;
  },

  createInventory: async (request: CreateInventoryRequest): Promise<Inventory> => {
    const { data } = await apiClient.post<Inventory>('/inventory', request);
    return data;
  },

  updateStock: async (productId: string, request: UpdateStockRequest): Promise<Inventory> => {
    const { data } = await apiClient.patch<Inventory>(`/inventory/products/${productId}`, request);
    return data;
  },

  addStock: async (productId: string, request: AddStockRequest): Promise<Inventory> => {
    const { data } = await apiClient.post<Inventory>(
      `/inventory/products/${productId}/add-stock`,
      request
    );
    return data;
  },
};
