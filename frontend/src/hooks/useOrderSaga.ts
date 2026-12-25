import { useState, useEffect, useRef } from 'react';
import { orderApi } from '../api/orderApi';
import { Order, OrderStatus } from '../types/order';

export interface SagaStep {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  topic: string;
}

export function useOrderSaga(orderId: string | null) {
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPolling, setIsPolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!orderId) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    const fetchOrder = async () => {
      try {
        const data = await orderApi.getOrderById(orderId);
        if (!isMounted) return;
        setOrder(data);
        setError(null);

        if (data.status === 'PENDING' || data.status === 'CONFIRMED') {
          setIsPolling(true);
          pollTimerRef.current = setTimeout(fetchOrder, 1500);
        } else {
          setIsPolling(false);
        }
      } catch (err: any) {
        if (!isMounted) return;
        setError(err.response?.data?.message || 'Unable to load order status right now.');
        setIsPolling(false);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchOrder();

    return () => {
      isMounted = false;
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
      }
    };
  }, [orderId]);

  const status: OrderStatus | undefined = order?.status;

  const steps: SagaStep[] = [
    {
      id: 'order-created',
      title: 'Order Received',
      description: 'We have received your order and queued it for fulfillment.',
      status: order ? 'completed' : 'pending',
      topic: 'order',
    },
    {
      id: 'inventory-reserved',
      title: 'Inventory Confirmed',
      description: 'Your items have been reserved from our warehouse stock.',
      status:
        status === 'CONFIRMED' || status === 'COMPLETED'
          ? 'completed'
          : status === 'CANCELLED'
          ? 'failed'
          : 'in_progress',
      topic: 'inventory',
    },
    {
      id: 'payment-processed',
      title: 'Payment Verified',
      description: 'Your payment method has been authorized and securely processed.',
      status:
        status === 'COMPLETED'
          ? 'completed'
          : status === 'CANCELLED'
          ? 'failed'
          : status === 'PENDING' || status === 'CONFIRMED'
          ? 'in_progress'
          : 'pending',
      topic: 'payment',
    },
    {
      id: 'order-confirmed',
      title: status === 'CANCELLED' ? 'Order Cancelled' : 'Confirmed & Preparing Shipment',
      description:
        status === 'CANCELLED'
          ? 'This order was cancelled and any reserved items or charges have been released.'
          : 'Your order is confirmed and a receipt has been sent to your email.',
      status:
        status === 'COMPLETED'
          ? 'completed'
          : status === 'CANCELLED'
          ? 'failed'
          : status === 'CONFIRMED'
          ? 'in_progress'
          : 'pending',
      topic: 'fulfillment',
    },
  ];

  return {
    order,
    isLoading,
    isPolling,
    error,
    steps,
  };
}
