import { apiClient } from './client';
import { Payment } from '../types/payment';

export const paymentApi = {
  getCustomerPayments: async (): Promise<Payment[]> => {
    const { data } = await apiClient.get<Payment[]>('/payments');
    return data;
  },

  getPaymentByOrderId: async (orderId: string): Promise<Payment> => {
    const { data } = await apiClient.get<Payment>(`/payments/order/${orderId}`);
    return data;
  },

  getPaymentById: async (id: string): Promise<Payment> => {
    const { data } = await apiClient.get<Payment>(`/payments/${id}`);
    return data;
  },
};
