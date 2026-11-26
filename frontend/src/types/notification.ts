export interface NotificationItem {
  id: string;
  orderId?: string;
  customerId?: string;
  recipientEmail: string;
  notificationType: string;
  subject: string;
  content: string;
  status: string;
  sentAt?: string;
  createdAt: string;
}
