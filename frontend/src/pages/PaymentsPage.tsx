import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, ArrowRight, ChevronRight } from 'lucide-react';
import { paymentApi } from '../api/paymentApi';
import { Payment } from '../types/payment';
import { Badge } from '../components/common/Badge';

export const PaymentsPage: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    document.title = 'Payment History | Kinetic Goods';
    paymentApi
      .getCustomerPayments()
      .then(setPayments)
      .catch((err) => console.error('Failed to load payments', err))
      .finally(() => setIsLoading(false));
  }, []);

  const getBadgeVariant = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'success';
      case 'REFUNDED':
        return 'info';
      case 'FAILED':
        return 'danger';
      default:
        return 'warning';
    }
  };

  const formatMethod = (method: string) => {
    switch (method) {
      case 'CREDIT_CARD':
        return 'Credit / Debit Card';
      case 'STRIPE':
        return 'Express Card';
      default:
        return method.replace(/_/g, ' ');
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
          Payment History
        </h1>
        <p className="text-sm text-[#57534E] mt-1">
          View receipts, payment methods, and transaction statuses for your orders.
        </p>
      </div>

      {payments.length === 0 ? (
        <div className="text-center py-16 px-6 bg-white rounded-3xl border border-dashed border-[#E6E2D8]">
          <div className="w-14 h-14 rounded-2xl bg-[#EFECE6] flex items-center justify-center mx-auto mb-4">
            <CreditCard className="w-7 h-7 text-[#78716C]" />
          </div>
          <h2 className="text-lg font-display font-bold text-[#141413]">
            No transactions yet
          </h2>
          <p className="text-sm text-[#57534E] mt-1 max-w-xs mx-auto">
            Your payment receipts and billing history will appear here after your first order.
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
          {payments.map((payment) => (
            <div
              key={payment.id}
              className="bg-white rounded-2xl border border-[#E6E2D8] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-mono font-semibold text-sm text-[#141413]">
                    {payment.transactionReference || `TXN-${payment.id.substring(0, 8).toUpperCase()}`}
                  </span>
                  <Badge variant={getBadgeVariant(payment.status)}>{payment.status}</Badge>
                </div>
                <p className="text-xs text-[#57534E]">
                  {formatMethod(payment.paymentMethod)} &bull;{' '}
                  {new Date(payment.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </p>
                {payment.failureReason && (
                  <p className="text-xs text-red-600">{payment.failureReason}</p>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#E6E2D8]">
                <div className="sm:text-right">
                  <span className="text-[11px] text-[#78716C] block">Amount</span>
                  <span className="text-base font-bold text-[#141413] tabular-nums">
                    ${Number(payment.amount).toFixed(2)} {payment.currency}
                  </span>
                </div>

                <Link
                  to={`/orders/${payment.orderId}/confirmation`}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#F0FDF4] text-[#14532D] hover:bg-[#DCFCE7] text-xs font-semibold transition"
                >
                  <span>View Order</span>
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
