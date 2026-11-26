import { apiClient } from './client';
import { NotificationItem } from '../types/notification';

export const notificationApi = {
  getCustomerNotifications: async (customerId: string): Promise<NotificationItem[]> => {
    const { data } = await apiClient.get<NotificationItem[]>(`/notifications/customer/${customerId}`);
    return data;
  },

  getOrderNotifications: async (orderId: string): Promise<NotificationItem[]> => {
    const { data } = await apiClient.get<NotificationItem[]>(`/notifications/order/${orderId}`);
    return data;
  },
};
