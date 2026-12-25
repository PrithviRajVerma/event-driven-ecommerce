package com.eventdriven.inventory.service;

import com.eventdriven.events.inventory.InventoryReservedEvent;
import com.eventdriven.events.order.OrderCreatedEvent;
import com.eventdriven.inventory.dto.*;
import com.eventdriven.inventory.entity.Inventory;
import com.eventdriven.inventory.exception.InsufficientReservedStockException;
import com.eventdriven.inventory.exception.InsufficientStockException;
import com.eventdriven.inventory.exception.InventoryAlreadyExistsException;
import com.eventdriven.inventory.exception.InventoryNotFoundException;
import com.eventdriven.inventory.repository.InventoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.eventdriven.events.inventory.InventoryReleasedEvent;
import com.eventdriven.inventory.domain.OrderReservation;
import com.eventdriven.inventory.domain.ReservationStatus;
import com.eventdriven.inventory.repository.OrderReservationRepository;

@Slf4j
@Service
@RequiredArgsConstructor
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final OrderReservationRepository orderReservationRepository;

    @Transactional
    public InventoryResponse createInventory(CreateInventoryRequest request) {

        if (inventoryRepository.findByProductId(request.productId()).isPresent()) {
            throw new InventoryAlreadyExistsException();
        }

        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        Inventory inventory = new Inventory();
        inventory.setProductId(request.productId());
        inventory.setAvailableQuantity(request.availableQuantity());
        inventory.setReservedQuantity(0);
        inventory.setCreatedAt(now);
        inventory.setUpdatedAt(now);

        Inventory savedInventory = inventoryRepository.save(inventory);

        return toResponse(savedInventory);
    }

    @Transactional(readOnly = true)
    public InventoryResponse getInventoryByProductId(
            java.util.UUID productId
    ) {
        Inventory inventory = inventoryRepository.findByProductId(productId)
                .orElseThrow(InventoryNotFoundException::new);

        return toResponse(inventory);
    }

    @Transactional
    public InventoryResponse reserveInventory(ReserveInventoryRequest request) {

        Inventory inventory = inventoryRepository
                .findByProductId(request.productId())
                .orElseThrow(InventoryNotFoundException::new);

        if (inventory.getAvailableQuantity() < request.quantity()) {
            throw new InsufficientStockException();
        }

        inventory.setAvailableQuantity(
                inventory.getAvailableQuantity() - request.quantity()
        );

        inventory.setReservedQuantity(
                inventory.getReservedQuantity() + request.quantity()
        );

        inventory.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));

        return toResponse(inventoryRepository.save(inventory));
    }

    @Transactional
    public InventoryResponse releaseInventory(ReleaseInventoryRequest request) {

        Inventory inventory = inventoryRepository
                .findByProductId(request.productId())
                .orElseThrow(InventoryNotFoundException::new);

        if (inventory.getReservedQuantity() < request.quantity()) {
            throw new InsufficientReservedStockException();
        }

        inventory.setAvailableQuantity(
                inventory.getAvailableQuantity() + request.quantity()
        );

        inventory.setReservedQuantity(
                inventory.getReservedQuantity() - request.quantity()
        );

        inventory.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));

        return toResponse(inventoryRepository.save(inventory));
    }

    @Transactional
    public InventoryResponse confirmInventory(ConfirmInventoryRequest request) {

        Inventory inventory = inventoryRepository
                .findByProductId(request.productId())
                .orElseThrow(InventoryNotFoundException::new);

        if (inventory.getReservedQuantity() < request.quantity()) {
            throw new InsufficientReservedStockException();
        }

        inventory.setReservedQuantity(
                inventory.getReservedQuantity() - request.quantity()
        );

        inventory.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));

        return toResponse(inventoryRepository.save(inventory));
    }

    @Transactional
    public InventoryResponse addStock(UUID productId, AddStockRequest request) {

        Inventory inventory = inventoryRepository
                .findByProductId(productId)
                .orElseThrow(InventoryNotFoundException::new);

        inventory.setAvailableQuantity(
                inventory.getAvailableQuantity() + request.quantity()
        );

        inventory.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));

        return toResponse(inventoryRepository.save(inventory));
    }

    @Transactional
    public InventoryResponse updateStock(UUID productId, UpdateStockRequest request) {

        Inventory inventory = inventoryRepository
                .findByProductId(productId)
                .orElseThrow(InventoryNotFoundException::new);

        inventory.setAvailableQuantity(request.availableQuantity());

        inventory.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));

        return toResponse(inventoryRepository.save(inventory));
    }

    @Transactional
    public List<InventoryReservedEvent.ReservedItem> reserveOrderInventory(UUID orderId, List<OrderCreatedEvent.OrderItem> items) {
        if (orderId == null) {
            throw new IllegalArgumentException("OrderId cannot be null");
        }
        if (items == null || items.isEmpty()) {
            throw new IllegalArgumentException("Cannot reserve inventory for empty order items list");
        }

        List<InventoryReservedEvent.ReservedItem> reservedItems = new ArrayList<>();

        for (OrderCreatedEvent.OrderItem item : items) {
            Inventory inventory = inventoryRepository.findByProductId(item.getProductId())
                    .orElseThrow(() -> new InventoryNotFoundException("Inventory not found for product: " + item.getProductId()));

            if (inventory.getAvailableQuantity() < item.getQuantity()) {
                throw new InsufficientStockException(
                        "Insufficient stock for product " + item.getProductId() +
                        ". Available: " + inventory.getAvailableQuantity() + ", Requested: " + item.getQuantity());
            }

            inventory.setAvailableQuantity(inventory.getAvailableQuantity() - item.getQuantity());
            inventory.setReservedQuantity(inventory.getReservedQuantity() + item.getQuantity());
            inventory.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));

            inventoryRepository.save(inventory);

            orderReservationRepository.save(OrderReservation.builder()
                    .orderId(orderId)
                    .productId(item.getProductId())
                    .quantity(item.getQuantity())
                    .status(ReservationStatus.RESERVED)
                    .build());

            reservedItems.add(InventoryReservedEvent.ReservedItem.builder()
                    .productId(item.getProductId())
                    .quantity(item.getQuantity())
                    .build());
        }

        log.info("Successfully reserved inventory for order {} ({} items)", orderId, items.size());
        return reservedItems;
    }

    @Transactional
    public void confirmOrderInventory(UUID orderId) {
        if (orderId == null) {
            log.warn("Cannot confirm inventory for null orderId");
            return;
        }

        List<OrderReservation> activeReservations = orderReservationRepository
                .findByOrderIdAndStatus(orderId, ReservationStatus.RESERVED);

        if (activeReservations.isEmpty()) {
            log.debug("No RESERVED reservations found to confirm for order {}", orderId);
            return;
        }

        for (OrderReservation reservation : activeReservations) {
            inventoryRepository.findByProductId(reservation.getProductId()).ifPresent(inv -> {
                inv.setReservedQuantity(Math.max(0, inv.getReservedQuantity() - reservation.getQuantity()));
                inv.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));
                inventoryRepository.save(inv);
            });

            reservation.setStatus(ReservationStatus.CONFIRMED);
            orderReservationRepository.save(reservation);
        }

        log.info("Confirmed inventory reservations for order {} ({} items)", orderId, activeReservations.size());
    }

    @Transactional
    public List<InventoryReleasedEvent.ReleasedItem> releaseOrderInventory(UUID orderId, String reason) {
        if (orderId == null) {
            log.warn("Cannot release inventory for null orderId");
            return List.of();
        }

        List<OrderReservation> reservedList = orderReservationRepository
                .findByOrderIdAndStatus(orderId, ReservationStatus.RESERVED);
        List<OrderReservation> confirmedList = orderReservationRepository
                .findByOrderIdAndStatus(orderId, ReservationStatus.CONFIRMED);

        List<OrderReservation> activeReservations = new ArrayList<>(reservedList.size() + confirmedList.size());
        activeReservations.addAll(reservedList);
        activeReservations.addAll(confirmedList);

        if (activeReservations.isEmpty()) {
            log.warn("No active reservations found to release for order {}", orderId);
            return List.of();
        }

        List<InventoryReleasedEvent.ReleasedItem> releasedItems = new ArrayList<>();

        for (OrderReservation reservation : activeReservations) {
            boolean wasReserved = reservation.getStatus() == ReservationStatus.RESERVED;
            inventoryRepository.findByProductId(reservation.getProductId()).ifPresent(inv -> {
                inv.setAvailableQuantity(inv.getAvailableQuantity() + reservation.getQuantity());
                if (wasReserved) {
                    inv.setReservedQuantity(Math.max(0, inv.getReservedQuantity() - reservation.getQuantity()));
                }
                inv.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));
                inventoryRepository.save(inv);
            });

            reservation.setStatus(ReservationStatus.RELEASED);
            orderReservationRepository.save(reservation);

            releasedItems.add(InventoryReleasedEvent.ReleasedItem.builder()
                    .productId(reservation.getProductId())
                    .quantity(reservation.getQuantity())
                    .build());
        }

        log.info("Successfully released inventory for order {} ({} items). Reason: {}",
                orderId, releasedItems.size(), reason);
        return releasedItems;
    }

    private InventoryResponse toResponse(Inventory inventory) {
        return new InventoryResponse(
                inventory.getId(),
                inventory.getProductId(),
                inventory.getAvailableQuantity(),
                inventory.getReservedQuantity(),
                inventory.getCreatedAt(),
                inventory.getUpdatedAt()
        );
    }
}