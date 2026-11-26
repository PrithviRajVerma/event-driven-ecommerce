import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight, ChevronRight } from 'lucide-react';
import { orderApi } from '../api/orderApi';
import { Order } from '../types/order';
import { Badge } from '../components/common/Badge';

export const OrderHistoryPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    document.title = 'My Orders | Kinetic Goods';
    orderApi
      .getOrders()
      .then(setOrders)
      .catch((err) => console.error('Failed to load orders', err))
      .finally(() => setIsLoading(false));
  }, []);

  const formatStatus = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return 'Confirmed';
      case 'COMPLETED':
        return 'Delivered';
      case 'PENDING':
        return 'Processing';
      case 'CANCELLED':
        return 'Cancelled';
      default:
        return status;
    }
  };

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
          Your Orders
        </h1>
        <p className="text-sm text-[#57534E] mt-1">
          Track recent purchases and view fulfillment details.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-16 px-6 bg-white rounded-3xl border border-dashed border-[#E6E2D8]">
          <div className="w-14 h-14 rounded-2xl bg-[#EFECE6] flex items-center justify-center mx-auto mb-4">
            <Package className="w-7 h-7 text-[#78716C]" />
          </div>
          <h2 className="text-lg font-display font-bold text-[#141413]">No orders yet</h2>
          <p className="text-sm text-[#57534E] mt-1 max-w-xs mx-auto">
            Once you place an order, you can track its progress and delivery details right here.
          </p>
          <Link
            to="/products"
            className="mt-5 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold transition"
          >
            <span>Browse Collection</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-[#E6E2D8] p-5 sm:p-6 hover:border-[#141413]/30 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-semibold text-sm text-[#141413]">
                    Order #{order.id.substring(0, 8).toUpperCase()}
                  </span>
                  <Badge
                    variant={
                      order.status === 'CONFIRMED' || order.status === 'COMPLETED'
                        ? 'success'
                        : order.status === 'CANCELLED'
                        ? 'danger'
                        : 'warning'
                    }
                  >
                    {formatStatus(order.status)}
                  </Badge>
                </div>
                <p className="text-xs text-[#57534E]">
                  Placed {new Date(order.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}{' '}
                  &bull; {order.items?.length || 0} {order.items?.length === 1 ? 'item' : 'items'}
                </p>
                <p className="text-xs text-[#78716C] line-clamp-1">
                  Ship to: {order.shippingAddress}
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#E6E2D8]">
                <div className="sm:text-right">
                  <span className="text-[11px] text-[#78716C] block">Total</span>
                  <span className="text-base font-bold text-[#141413] tabular-nums">
                    ${Number(order.totalAmount).toFixed(2)}
                  </span>
                </div>

                <Link
                  to={`/orders/${order.id}/confirmation`}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#F0FDF4] text-[#14532D] hover:bg-[#DCFCE7] text-xs font-semibold transition"
                >
                  <span>Track Order</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
