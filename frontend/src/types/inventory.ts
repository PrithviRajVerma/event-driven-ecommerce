export interface Inventory {
  id: string;
  productId: string;
  availableQuantity: number;
  reservedQuantity: number;
  createdAt: string;
  updatedAt: string;
}

export interface AddStockRequest {
  quantity: number;
}

export interface UpdateStockRequest {
  availableQuantity: number;
}

export interface CreateInventoryRequest {
  productId: string;
  availableQuantity: number;
}
