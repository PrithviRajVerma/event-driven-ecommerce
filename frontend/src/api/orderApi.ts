import { apiClient } from './client';
import { Order, CheckoutRequest, CancelOrderRequest } from '../types/order';

export const orderApi = {
  checkout: async (request: CheckoutRequest = {}): Promise<Order> => {
    const { data } = await apiClient.post<Order>('/orders/checkout', request);
    return data;
  },

  getOrders: async (): Promise<Order[]> => {
    const { data } = await apiClient.get<Order[]>('/orders');
    return data;
  },

  getOrderById: async (orderId: string): Promise<Order> => {
    const { data } = await apiClient.get<Order>(`/orders/${orderId}`);
    return data;
  },

  cancelOrder: async (orderId: string, reason = 'Customer requested cancellation'): Promise<Order> => {
    const { data } = await apiClient.post<Order>(`/orders/${orderId}/cancel`, { reason });
    return data;
  },
};
