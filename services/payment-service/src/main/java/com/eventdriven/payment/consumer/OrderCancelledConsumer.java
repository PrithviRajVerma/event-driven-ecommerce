package com.eventdriven.payment.consumer;

import com.eventdriven.events.KafkaTopics;
import com.eventdriven.events.order.OrderCancelledEvent;
import com.eventdriven.payment.idempotency.IdempotencyService;
import com.eventdriven.payment.service.PaymentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class OrderCancelledConsumer {

    private static final String CONSUMER_GROUP = "payment-service-cancellation-group";

    private final PaymentService paymentService;
    private final IdempotencyService idempotencyService;

    @KafkaListener(
            topics = KafkaTopics.ORDER_CANCELLED,
            groupId = "${spring.kafka.consumer.group-id:" + CONSUMER_GROUP + "}"
    )
    public void handleOrderCancelled(OrderCancelledEvent event) {
        if (event == null || event.getOrderId() == null) {
            log.warn("Received invalid or null OrderCancelledEvent: {}", event);
            return;
        }

        if (event.getEventId() != null && idempotencyService.isAlreadyProcessed(event.getEventId())) {
            log.warn("Duplicate OrderCancelledEvent {} detected for order {}. Skipping.", event.getEventId(), event.getOrderId());
            return;
        }

        log.info("Received OrderCancelledEvent for order {}. Checking for payment refund.", event.getOrderId());
        try {
            paymentService.refundOrderPayment(event.getOrderId(), event.getReason());
            if (event.getEventId() != null) {
                idempotencyService.markAsProcessed(event.getEventId(), event.getEventType(), CONSUMER_GROUP);
            }
        } catch (Exception ex) {
            log.error("Failed to refund payment for cancelled order {}: {}", event.getOrderId(), ex.getMessage(), ex);
        }
    }
}
