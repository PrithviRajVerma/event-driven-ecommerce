import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ArrowRight, ChevronRight } from 'lucide-react';
import { orderApi } from '../api/orderApi';
import { notificationApi } from '../api/notificationApi';
import { NotificationItem } from '../types/notification';
import { Badge } from '../components/common/Badge';

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    document.title = 'Notifications | Kinetic Goods';
    const load = async () => {
      try {
        const orders = await orderApi.getOrders();
        const customerId = orders.find((o) => o.customerId)?.customerId;
        if (customerId) {
          const data = await notificationApi.getCustomerNotifications(customerId);
          setNotifications(data);
        }
      } catch (err) {
        console.error('Failed to load notifications', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto py-8 space-y-4 animate-pulse">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 bg-[#EFECE6] rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      <div>
        <h1 className="text-3xl font-display font-extrabold text-[#141413]">
          Messages &amp; Updates
        </h1>
        <p className="text-sm text-[#57534E] mt-1">
          Order confirmations, delivery updates, and account notifications.
        </p>
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-16 px-6 bg-white rounded-3xl border border-dashed border-[#E6E2D8]">
          <div className="w-14 h-14 rounded-2xl bg-[#EFECE6] flex items-center justify-center mx-auto mb-4">
            <Bell className="w-7 h-7 text-[#78716C]" />
          </div>
          <h2 className="text-lg font-display font-bold text-[#141413]">No messages yet</h2>
          <p className="text-sm text-[#57534E] mt-1 max-w-xs mx-auto">
            Order confirmations and shipping notifications will appear here once you place an order.
          </p>
          <Link
            to="/products"
            className="mt-5 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold transition"
          >
            <span>Shop Essentials</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((item) => (
            <article
              key={item.id}
              className="bg-white rounded-2xl border border-[#E6E2D8] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="font-display font-bold text-base text-[#141413]">
                    {item.subject || item.notificationType.replace(/_/g, ' ')}
                  </h2>
                  <Badge variant={item.status === 'SENT' ? 'success' : 'default'}>
                    {item.status}
                  </Badge>
                </div>
                <p className="text-sm text-[#57534E] leading-relaxed">{item.content}</p>
                <p className="text-xs text-[#78716C]">
                  {new Date(item.sentAt || item.createdAt).toLocaleString()}
                </p>
              </div>

              {item.orderId && (
                <Link
                  to={`/orders/${item.orderId}/confirmation`}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#F0FDF4] text-[#14532D] hover:bg-[#DCFCE7] text-xs font-semibold transition shrink-0 self-start"
                >
                  <span>View Order</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
