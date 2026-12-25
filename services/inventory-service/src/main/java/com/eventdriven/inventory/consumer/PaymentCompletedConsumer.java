package com.eventdriven.inventory.consumer;

import com.eventdriven.events.KafkaTopics;
import com.eventdriven.events.payment.PaymentCompletedEvent;
import com.eventdriven.inventory.idempotency.IdempotencyService;
import com.eventdriven.inventory.service.InventoryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentCompletedConsumer {

    private static final String CONSUMER_GROUP = "inventory-service-payment-group";

    private final InventoryService inventoryService;
    private final IdempotencyService idempotencyService;

    @KafkaListener(
            topics = KafkaTopics.PAYMENT_COMPLETED,
            groupId = "${spring.kafka.consumer.group-id:" + CONSUMER_GROUP + "}"
    )
    public void handlePaymentCompleted(PaymentCompletedEvent event) {
        if (event == null || event.getOrderId() == null) {
            log.warn("Received invalid or null PaymentCompletedEvent: {}", event);
            return;
        }

        if (event.getEventId() != null && idempotencyService.isAlreadyProcessed(event.getEventId())) {
            log.warn("Duplicate PaymentCompletedEvent {} detected for order {}. Skipping.", event.getEventId(), event.getOrderId());
            return;
        }

        log.info("Received PaymentCompletedEvent for order {}. Confirming inventory reservation.", event.getOrderId());
        try {
            inventoryService.confirmOrderInventory(event.getOrderId());
            if (event.getEventId() != null) {
                idempotencyService.markAsProcessed(event.getEventId(), event.getEventType(), CONSUMER_GROUP);
            }
        } catch (Exception ex) {
            log.error("Failed to confirm inventory for order {}: {}", event.getOrderId(), ex.getMessage(), ex);
        }
    }
}
