import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ShoppingBag, CreditCard, Bell, XCircle } from 'lucide-react';
import { useOrderSaga } from '../hooks/useOrderSaga';
import { SagaTracker } from '../components/order/SagaTracker';
import { Badge } from '../components/common/Badge';
import { orderApi } from '../api/orderApi';
import { paymentApi } from '../api/paymentApi';
import { notificationApi } from '../api/notificationApi';
import { Payment } from '../types/payment';
import { NotificationItem } from '../types/notification';
import { useToast } from '../context/ToastContext';

export const OrderConfirmationPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const { order, isPolling, steps } = useOrderSaga(orderId || null);
  const { showToast } = useToast();

  const [payment, setPayment] = useState<Payment | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [cancelReason, setCancelReason] = useState('Changed my mind');
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelledOverride, setCancelledOverride] = useState(false);

  const cancelDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    document.title = 'Order Confirmation | Kinetic Goods';
  }, []);

  useEffect(() => {
    if (!orderId) return;
    paymentApi.getPaymentByOrderId(orderId).then(setPayment).catch(() => null);
    notificationApi.getOrderNotifications(orderId).then(setNotifications).catch(() => []);
  }, [orderId, order?.status]);

  const effectiveStatus = cancelledOverride ? 'CANCELLED' : order?.status;
  const canCancel = effectiveStatus === 'PENDING' || effectiveStatus === 'CONFIRMED';

  const handleConfirmCancel = async () => {
    if (!orderId) return;
    setIsCancelling(true);
    try {
      await orderApi.cancelOrder(orderId, cancelReason.trim() || 'Customer requested cancellation');
      setCancelledOverride(true);
      cancelDialogRef.current?.close();
      showToast('Your order has been cancelled.', 'info');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Unable to cancel this order.', 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusBadgeVariant = (status?: string) => {
    switch (status) {
      case 'CONFIRMED':
      case 'COMPLETED':
        return 'success';
      case 'PENDING':
        return 'warning';
      case 'CANCELLED':
        return 'danger';
      default:
        return 'default';
    }
  };

  const formatStatusLabel = (status?: string) => {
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
        return status || 'Processing';
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-16">
      {/* Banner */}
      <div
        className={`rounded-3xl p-6 sm:p-10 text-white ${
          effectiveStatus === 'CANCELLED' ? 'bg-[#141413]' : 'bg-[#166534]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              {effectiveStatus === 'CANCELLED' ? (
                <XCircle className="w-8 h-8 text-red-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-8 h-8 text-white shrink-0" />
              )}
              <h1 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight">
                {effectiveStatus === 'CANCELLED' ? 'Order Cancelled' : 'Thank you for your order'}
              </h1>
            </div>
            <p className="text-white/80 text-sm">
              Order Reference:{' '}
              <span className="font-mono font-semibold text-white">
                #{orderId?.substring(0, 8).toUpperCase()}
              </span>
            </p>
          </div>

          {canCancel && (
            <button
              type="button"
              onClick={() => cancelDialogRef.current?.showModal()}
              className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition self-start sm:self-auto"
            >
              Cancel Order
            </button>
          )}
        </div>
      </div>

      {/* Live Fulfillment Progress */}
      <SagaTracker steps={steps} isPolling={isPolling && !cancelledOverride} />

      {/* Order Summary Details */}
      {order && (
        <div className="bg-white rounded-2xl border border-[#E6E2D8] p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-[#E6E2D8]">
            <h2 className="text-lg font-display font-bold text-[#141413]">Order Details</h2>
            <Badge variant={getStatusBadgeVariant(effectiveStatus)}>
              {formatStatusLabel(effectiveStatus)}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-xs text-[#78716C] block mb-1">Shipping To</span>
              <span className="font-medium text-[#141413]">{order.shippingAddress}</span>
            </div>
            <div>
              <span className="text-xs text-[#78716C] block mb-1">Total Paid</span>
              <span className="font-bold text-[#14532D] text-base tabular-nums">
                ${Number(order.totalAmount).toFixed(2)} {order.currency}
              </span>
            </div>
          </div>

          {order.items && order.items.length > 0 && (
            <div className="pt-4 border-t border-[#E6E2D8]">
              <span className="text-xs font-semibold text-[#78716C] uppercase tracking-wider block mb-3">
                Items Ordered
              </span>
              <div className="divide-y divide-[#E6E2D8]">
                {order.items.map((item, idx) => (
                  <div key={idx} className="py-2.5 flex justify-between text-sm">
                    <span className="text-[#141413] font-medium">
                      Item #{item.productId.substring(0, 8)} &times; {item.quantity}
                    </span>
                    <span className="font-semibold text-[#141413] tabular-nums">
                      ${Number(item.subtotal).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Payment Receipt Card */}
      {payment && (
        <div className="bg-white rounded-2xl border border-[#E6E2D8] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-display font-bold text-[#141413] flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#166534]" />
              <span>Payment Receipt</span>
            </h2>
            <Badge variant={payment.status === 'COMPLETED' ? 'success' : payment.status === 'FAILED' ? 'danger' : 'info'}>
              {payment.status}
            </Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="text-[#78716C] block">Method</span>
              <span className="font-semibold text-[#141413]">
                {payment.paymentMethod.replace(/_/g, ' ')}
              </span>
            </div>
            <div>
              <span className="text-[#78716C] block">Reference</span>
              <span className="font-mono font-semibold text-[#141413]">
                {payment.transactionReference || payment.id.substring(0, 12)}
              </span>
            </div>
            <div>
              <span className="text-[#78716C] block">Amount</span>
              <span className="font-semibold text-[#141413] tabular-nums">
                ${Number(payment.amount).toFixed(2)} {payment.currency}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Order Notifications */}
      {notifications.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#E6E2D8] p-6 space-y-3">
          <h2 className="text-base font-display font-bold text-[#141413] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#166534]" />
            <span>Email &amp; Order Updates</span>
          </h2>
          <div className="divide-y divide-[#E6E2D8]">
            {notifications.map((n) => (
              <div key={n.id} className="py-2.5 text-xs flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-[#141413]">
                    {n.subject || n.notificationType.replace(/_/g, ' ')}
                  </p>
                  <p className="text-[#57534E]">{n.content}</p>
                </div>
                <span className="text-[#78716C] shrink-0">
                  {new Date(n.sentAt || n.createdAt).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#57534E] hover:text-[#141413] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Continue Shopping</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            to="/payments"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#E6E2D8] bg-white hover:bg-[#EFECE6] text-xs font-semibold text-[#141413] transition"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Payment History</span>
          </Link>
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#141413] text-[#F7F5F0] hover:bg-[#141413]/90 text-xs font-semibold transition"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>View Order History</span>
          </Link>
        </div>
      </div>

      {/* Cancel Order Confirmation Native Dialog */}
      <dialog
        ref={cancelDialogRef}
        aria-labelledby="cancel-order-title"
        className="rounded-3xl max-w-sm w-full p-6 bg-white border border-[#E6E2D8] shadow-2xl m-auto"
      >
        <h1 id="cancel-order-title" className="font-display font-bold text-[#141413] text-lg">
          Cancel This Order?
        </h1>
        <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">
          If you cancel now, any reserved items will be released and any authorized charge will be refunded.
        </p>

        <div className="mt-4">
          <label htmlFor="cancel-reason" className="block text-xs font-semibold text-[#57534E] mb-1">
            Reason (optional)
          </label>
          <input
            id="cancel-reason"
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            className="w-full p-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-xs text-[#141413]"
          />
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => cancelDialogRef.current?.close()}
            className="px-4 py-2 rounded-full border border-[#E6E2D8] text-xs font-semibold text-[#57534E] hover:bg-[#EFECE6]"
          >
            Keep Order
          </button>
          <button
            type="button"
            disabled={isCancelling}
            onClick={handleConfirmCancel}
            className="px-5 py-2 rounded-full bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50"
          >
            {isCancelling ? 'Cancelling...' : 'Confirm Cancel'}
          </button>
        </div>
      </dialog>
    </div>
  );
};
