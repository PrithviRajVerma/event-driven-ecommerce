# End-to-End Workflows & Gap Analysis

This document catalogs every user, admin, and asynchronous event-driven workflow in the **Event-Driven E-Commerce** platform, tracing each flow end-to-end across:

`Frontend (React/Vite)` → `API Gateway (:8080)` → `Microservices (:8081–:8086)` → `Kafka / Transactional Outbox` → `PostgreSQL / Redis`.

---

## 1. System Architecture & Routing Overview

| Layer | Component | Port | Database / Store |
|---|---|---|---|
| Frontend | React 18 + Vite + TanStack Query | `5173` (dev) / `80` (nginx) | `localStorage` (`auth_user`, `guestCartId`) |
| API Gateway | `api-gateway` | `8080` | Redis (rate limiting) |
| Auth Service | `auth-service` | `8081` | PostgreSQL `auth_db` (`5433`), Redis (rate limit) |
| Product Service | `product-service` | `8082` | PostgreSQL `product_db` (`5434`) |
| Order Service | `order-service` | `8083` | PostgreSQL `order_db` (`5435`), Redis (guest carts) |
| Payment Service | `payment-service` | `8084` | PostgreSQL `payment_db` (`5437`) |
| Inventory Service | `inventory-service` | `8085` | PostgreSQL `inventory_db` (`5436`) |
| Notification Service | `notification-service` | `8086` | PostgreSQL `notification_db` (`5438`) |
| Event Bus | Apache Kafka | `9092` / `9094` | Topics defined in `KafkaTopics.java` |

### API Gateway Route Mapping (`/api/v1/**`)
- `/api/v1/auth/**` → `auth-service`
- `/api/v1/products/**`, `/api/v1/categories/**`, `/api/v1/admin/products/**` → `product-service`
- `/api/v1/orders/**`, `/api/v1/cart/**`, `/api/v1/wishlist/**` → `order-service`
- `/api/v1/payments/**` → `payment-service`
- `/api/v1/inventory/**` → `inventory-service`
- `/api/v1/notifications/**` → `notification-service`

---

## 2. Core Workflows (Expected End-to-End Flows)

### Workflow 1: User Registration & Email Verification
1. **Frontend**: `RegisterPage` (`/register`) validates email & password (≥ 8 chars) and calls `authApi.register()`.
2. **Gateway → Auth Service**: `POST /api/v1/auth/register` → `AuthController.register()` → `AuthService.register()`.
3. **Database**: Creates row in `users` (`email_verified = false`, `status = ACTIVE`), assigns `USER` role in `user_roles`, stores hashed token in `email_verification_tokens`.
4. **Email**: Sends verification link (`/verify-email?token=...`) via `EmailService`.
5. **Verification**: User opens `/verify-email?token=...` → `VerifyEmailPage` calls `GET /api/v1/auth/verify-email?token=...` → `AuthService.verifyEmail()` sets `email_verified = true`, `email_verified_at = now`, `used_at = now`.
6. **Resend Verification**: User submits email on `VerifyEmailPage` → `POST /api/v1/auth/resend-verification` (rate-limited via Redis) → invalidates prior tokens and issues a new token.

### Workflow 2: Credential Login, Session Refresh, Current User (`/me`), & Logout
1. **Login**: `LoginPage` (`/login`) calls `authApi.login()` → `POST /api/v1/auth/login`.
2. **Auth Service**: Verifies BCrypt password & `email_verified`, creates `refresh_sessions` row in `auth_db`, sets `HttpOnly` cookies `accessToken` (15m) and `refreshToken` (30d).
3. **Session Hydration (`/me`)**: Frontend `AuthContext.checkAuth()` calls `GET /api/v1/auth/me` to retrieve the authenticated user's real `id` (UUID), `email`, `role` (`USER` / `ADMIN`), `roles`, and `emailVerified`.
4. **Guest Cart Merge**: Upon login (or `checkAuth` with existing `guestCartId`), `AuthContext` calls `POST /api/v1/cart/merge` with `guestCartId` to merge Redis guest cart items into PostgreSQL `carts` / `cart_items`.
5. **Token Refresh**: On any `401` response, `apiClient` interceptor queues concurrent requests and calls `POST /api/v1/auth/refresh` with the `refreshToken` cookie, rotating the session in `refresh_sessions` and issuing new cookies.
6. **Logout**: `Navbar` calls `authApi.logout()` → `POST /api/v1/auth/logout` → revokes refresh session (if `refreshToken` cookie is present) and clears both `accessToken` and `refreshToken` cookies.

### Workflow 3: Google OAuth2 Login
1. **Frontend**: `LoginPage` / `RegisterPage` redirects to `/oauth2/authorization/google` (on `auth-service`).
2. **Auth Service**: Spring Security OAuth2 handles Google callback → `OAuth2AuthenticationSuccessHandler.onAuthenticationSuccess()` creates/links `users`, `user_roles`, `oauth_accounts`, and `refresh_sessions`, sets `accessToken` & `refreshToken` cookies, and redirects to `app.frontend-url`.
3. **Frontend Hydration**: On redirect back to `/`, `AuthContext.checkAuth()` calls `GET /api/v1/auth/me` to hydrate `user` (`id`, `email`, `role`) without relying on `localStorage` from a prior form login.

### Workflow 4: Password Reset (`Forgot Password` → `Reset Password`)
1. **Request Reset**: `ForgotPasswordPage` (`/forgot-password`) calls `POST /api/v1/auth/forgot-password` (rate-limited).
2. **Auth Service**: Creates hashed token in `password_reset_tokens` and emails reset link (`/reset-password?token=...`).
3. **Complete Reset**: `ResetPasswordPage` (`/reset-password?token=...`) calls `POST /api/v1/auth/reset-password` → validates token, updates `users.password_hash`, marks token used, and revokes all active `refresh_sessions`.

### Workflow 5: Public Product Discovery & Live Stock Availability
1. **Catalog List**: `HomePage` (`/`) and `ProductsPage` (`/products`) call `GET /api/v1/products` → `ProductController.getAllActiveProducts()` → queries `products WHERE active = true` in `product_db`.
2. **Product Detail & Stock**: `ProductDetailPage` (`/products/:id`) calls `GET /api/v1/products/{id}` AND `GET /api/v1/inventory/products/{id}` (publicly readable for shoppers, including guests) → returns `availableQuantity` & `reservedQuantity` from `inventory_db`.

### Workflow 6: Shopping Cart (Guest Redis → Authenticated PostgreSQL → Merge)
1. **Guest Session**: `apiClient` attaches `X-Guest-Cart-Id` (UUID in `localStorage`) to all requests.
2. **Cart CRUD**: `GET /api/v1/cart`, `POST /api/v1/cart/items`, `PATCH /api/v1/cart/items/{productId}`, `DELETE /api/v1/cart/items/{productId}`, `DELETE /api/v1/cart`.
   - Unauthenticated → `GuestCartRedisService` (`guest_cart:{guestCartId}` in Redis).
   - Authenticated → `CartRepository` (`carts` + `cart_items` in `order_db`).
3. **Product Metadata Hydration**: Frontend `CartContext` hydrates `item.product` (`name`, `imageUrl`, `price`) from `productApi` so `CartDrawer`, `CartPage`, and `CheckoutPage` display real product titles and thumbnails.
4. **Merge on Login**: `POST /api/v1/cart/merge` moves items from Redis into `order_db` and deletes the Redis key.

### Workflow 7: Wishlist & Cart ↔ Wishlist Transfers
1. **View / Add / Remove**: `WishlistContext` calls `GET /api/v1/wishlist`, `POST /api/v1/wishlist/items`, `DELETE /api/v1/wishlist/items/{productId}` (`wishlists` + `wishlist_items` in `order_db`).
2. **Move Cart → Wishlist**: `POST /api/v1/cart/items/{productId}/move-to-wishlist` atomically adds to `wishlist_items` and removes from `cart_items`.
3. **Move Wishlist → Cart**: `POST /api/v1/wishlist/items/{productId}/move-to-cart` atomically adds to `cart_items` and removes from `wishlist_items`.
4. **Metadata Hydration**: Frontend `WishlistContext` hydrates `item.product` (`name`, `description`, `price`, `imageUrl`) from `productApi`.

### Workflow 8: Order Checkout & Event-Driven Fulfillment Saga
```
[Customer] POST /api/v1/orders/checkout
    │
    ▼
[order-service]
  - Creates Order (PENDING) + OrderItems in order_db
  - Clears Cart in order_db
  - Saves OrderCreatedEvent to outbox_events (order_db)
    │ (OutboxPublisher → Kafka topic: order.created)
    ├──────────────────────────────────────────┐
    ▼                                          ▼
[inventory-service]                     [notification-service]
  - Consumes order.created                - Consumes order.created
  - Reserves stock (available → reserved) - Saves ORDER_CREATED notification
  - Creates OrderReservation (RESERVED)     in notification_db & sends email
  - On success → outbox: inventory.reserved
  - On failure → outbox: inventory.reservation.failed
    │
    ├───────────────────────────────┐ (if inventory.reserved)
    ▼                               ▼
[order-service]                 [payment-service]
  - Consumes inventory.reserved   - Consumes inventory.reserved
  - Order: PENDING → CONFIRMED    - Processes payment (limit <= $10,000)
  - Outbox: order.confirmed       - Saves Payment (COMPLETED or FAILED) in payment_db
                                  - Outbox: payment.completed OR payment.failed
                                    │
    ┌───────────────────────────────┴───────────────────────┐
    ▼ (if payment.completed)                                ▼ (if payment.failed)
[order-service]                                         [order-service]
  - Order: CONFIRMED/PENDING → COMPLETED                  - Order → CANCELLED
[inventory-service]                                       - Outbox: order.cancelled
  - Confirms OrderReservation (RESERVED → CONFIRMED)    [inventory-service]
  - Deducts reserved_quantity                             - Releases OrderReservation (→ RELEASED)
[notification-service]                                    - Restores available_quantity
  - Sends PAYMENT_COMPLETED email & logs notification     - Outbox: inventory.released
                                                        [notification-service]
                                                          - Sends PAYMENT_FAILED / ORDER_CANCELLED
```

### Workflow 9: Order Cancellation & Compensation (Inventory Release + Payment Refund)
1. **Trigger**: Customer clicks "Cancel Order" on `OrderConfirmationPage` → `POST /api/v1/orders/{orderId}/cancel`.
2. **Order Service**: Validates `order.canBeCancelled()` (`PENDING` or `CONFIRMED`), sets `status = CANCELLED`, emits `order.cancelled` via outbox.
3. **Inventory Compensation**: `inventory-service` `SagaCompensationConsumer` consumes `order.cancelled` → releases `RESERVED` or `CONFIRMED` reservations back to `available_quantity`, marks `OrderReservation` as `RELEASED`, and emits `inventory.released`.
4. **Payment Refund Compensation**: `payment-service` consumes `order.cancelled` → if a `COMPLETED` payment exists for `orderId`, transitions `Payment.status` from `COMPLETED` → `REFUNDED` in `payment_db`.
5. **Notification**: `notification-service` consumes `order.cancelled` → logs `ORDER_CANCELLED` notification and sends cancellation email.

### Workflow 10: Order History, Payment History, & Notifications
1. **Order History**: `OrderHistoryPage` (`/orders`) calls `GET /api/v1/orders` → `OrderController.getOrders()`.
2. **Order Tracking**: `OrderConfirmationPage` (`/orders/:orderId/confirmation`) polls `GET /api/v1/orders/{orderId}` via `useOrderSaga` until terminal state (`COMPLETED` or `CANCELLED`), and fetches `GET /api/v1/payments/order/{orderId}` and `GET /api/v1/notifications/order/{orderId}`.
3. **Payment History**: `PaymentsPage` (`/payments`) calls `GET /api/v1/payments` → `PaymentController.getCustomerPayments()`.
4. **Notifications**: `NotificationsPage` (`/notifications`) uses `user.id` (from `/api/v1/auth/me`) to call `GET /api/v1/notifications/customer/{customerId}`.

### Workflow 11: Admin Catalog & Inventory Management
1. **Route Guard**: `App.tsx` `RequireAdmin` verifies `isAuthenticated && isAdmin` (from `/api/v1/auth/me`).
2. **Product Lifecycle**: `AdminProductsPage` (`/admin/products`) calls:
   - `GET /api/v1/admin/products` (all active + inactive products)
   - `POST /api/v1/admin/products` + `POST /api/v1/inventory` (create product + initialize stock)
   - `PUT /api/v1/admin/products/{id}` (full update including `active` flag)
   - `DELETE /api/v1/admin/products/{id}` (soft-delete `active = false`)
3. **Stock Management**:
   - `POST /api/v1/inventory` (initialize stock if missing)
   - `PATCH /api/v1/inventory/products/{productId}` (set exact `availableQuantity`)
   - `POST /api/v1/inventory/products/{productId}/add-stock` (replenish stock)

---

## 3. Bugs & Missing Flows Identified in End-to-End Audit

| # | Severity | Area | Issue Found | Fix |
|---|---|---|---|---|
| 1 | **High** | Auth (`auth-service` + `frontend`) | Missing `GET /api/v1/auth/me` endpoint. `AuthContext` probed `/test-admin` & `/test-user` and hardcoded fake `id: 'admin'/'user'` and fallback emails, breaking `NotificationsPage` for users with 0 orders and breaking OAuth2 email display. | Add `GET /api/v1/auth/me` returning `{ id, email, role, roles, emailVerified }` from `auth_db`; update `authApi.getMe()` and `AuthContext`. |
| 2 | **Medium** | Auth (`auth-service`) | `POST /api/v1/auth/logout` required `@CookieValue(name = "refreshToken")` (`required = true`), returning `400 Bad Request` if the cookie was already missing/expired. | Make `refreshToken` cookie optional (`required = false`) and always clear both cookies. |
| 3 | **High** | Inventory (`inventory-service`) | `GET /api/v1/inventory/products/{productId}` required authentication, causing `401` for guest shoppers on `ProductDetailPage` and falling back to hardcoded `25` stock. | Permit `GET /api/v1/inventory/products/**` in `inventory-service` `SecurityConfig`. |
| 4 | **High** | Saga (`inventory-service`) | `inventory-service` never consumed `payment.completed` to confirm `OrderReservation` (`RESERVED` → `CONFIRMED`) and decrement `reserved_quantity`, leaving `reserved_quantity` stuck forever. Also `releaseOrderInventory` only released `RESERVED` (not `CONFIRMED`) on later order cancellation. | Add `PaymentCompletedConsumer` in `inventory-service` to confirm reservations and deduct `reserved_quantity`; update `releaseOrderInventory` to release both `RESERVED` and `CONFIRMED` reservations. |
| 5 | **High** | Saga (`payment-service`) | `payment-service` never consumed `order.cancelled` to refund `COMPLETED` payments (`PaymentStatus.REFUNDED`), contradicting order cancellation promises. | Add `OrderCancelledConsumer` + `PaymentService.refundOrderPayment(orderId, reason)` to mark `COMPLETED` payments as `REFUNDED`. |
| 6 | **Medium** | Saga (`frontend` `useOrderSaga.ts`) | `useOrderSaga` stopped polling when `status === 'CONFIRMED'` (before `COMPLETED` / payment completion), and `OrderConfirmationPage` didn't display `COMPLETED` accurately. | Keep polling while `status === 'PENDING' \|\| status === 'CONFIRMED'` so `useOrderSaga` observes the final `COMPLETED` or `CANCELLED` state from payment. |
| 7 | **Medium** | Product (`product-service`) | `UpdateProductRequest` and `ProductService.updateProduct()` ignored `active` status, preventing admins from reactivating archived products via `AdminProductsPage`. | Add optional `Boolean active` to `UpdateProductRequest` and apply it in `ProductService.updateProduct()`. |
| 8 | **Medium** | Cart & Wishlist (`frontend`) | `CartResponse` and `WishlistResponse` only return `productId`, so `CartDrawer`, `CartPage`, `CheckoutPage`, and `WishlistPage` rendered `"Item #xxxxxxxx"` and fallback images. | Hydrate `item.product` in `CartContext` and `WishlistContext` using `productApi.getActiveProducts()` / `getProductById()`. |
| 9 | **Medium** | Notifications (`frontend` `NotificationsPage.tsx`) | `NotificationsPage` fetched `orderApi.getOrders()` to guess `customerId`, failing whenever a user had no orders. | Use `user.id` directly from `useAuth()` (backed by `/api/v1/auth/me`). |
| 10 | **High** | Outbox (`order`, `inventory`, `payment`) | Services called BOTH direct `*EventProducer.publish*()` AND `outboxService.saveEvent()` inside `@Transactional`, causing every Kafka event to be published **twice** and bypassing transactional outbox guarantees. | Remove redundant direct `publish*()` calls where `outboxService.saveEvent()` is used (keeping producer classes/methods intact for outbox/tests), or rely solely on `OutboxPublisher`. |
