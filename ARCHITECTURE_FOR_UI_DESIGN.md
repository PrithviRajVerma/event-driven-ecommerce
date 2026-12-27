# Event-Driven E-Commerce Platform — Complete Architecture & UI Design Brief

> **Purpose of this document:** This is a complete technical and product specification of the **Kinetic Goods** event-driven e-commerce platform, designed to give a UI/UX designer or AI assistant (like Claude) everything needed to design or redesign the frontend interface without breaking any backend contracts, routes, or asynchronous workflows.

---

## 1. Product Identity & UX Positioning

- **Storefront Brand:** **Kinetic Goods** (`Modern Tech & Lifestyle Essentials` — desk gear, audio, everyday carry, accessories).
- **Target Users:**
  1. **Shoppers (Guest & Authenticated):** Browse catalog, search/filter/sort products, inspect real-time stock, manage a persistent shopping bag (even as a guest), curate a wishlist, check out, track live order fulfillment, view payment receipts, and check order notifications.
  2. **Store Administrators (`ADMIN` role):** Create, edit, archive/soft-delete products, initialize inventory records, and replenish or set exact stock quantities.
- **Core UX Principles:**
  - **100% Customer-Facing Copy on Shopper Screens:** Never expose internal engineering jargon (e.g., *Kafka, Saga, Outbox, Microservices, Zipkin, Prometheus, localhost ports*) to shoppers. Translate distributed system states into clear, reassuring customer language (e.g., *"Order Received" → "Inventory Confirmed" → "Payment Verified" → "Confirmed & Preparing Shipment"*).
  - **Zero-Friction Guest-to-User Continuity:** Guests can add items to their bag immediately (tracked via `X-Guest-Cart-Id`). Upon signing in, the guest bag automatically merges into their account.
  - **Async-Aware Feedback:** Checkout triggers an asynchronous distributed workflow. The UI must gracefully handle `PENDING` → `CONFIRMED` → `COMPLETED` (or `CANCELLED`) transitions via live polling.

---

## 2. High-Level System Architecture

The backend is a **Java 21 / Spring Boot 4.1.1** microservices platform following a **Database-per-Service** architecture, communicating asynchronously via **Apache Kafka** and synchronously through a centralized **API Gateway**.

```text
                        ┌────────────────────────────────────┐
                        │   React + Vite Frontend (:5173)    │
                        │   Proxies /api/* ──► :8080         │
                        └─────────────────┬──────────────────┘
                                          │ HTTP + HttpOnly Cookies
                                          │ Headers: X-Guest-Cart-Id, X-Correlation-ID
                                          ▼
                        ┌────────────────────────────────────┐
                        │       API Gateway (:8080)          │
                        │  • Reverse Proxy & Route Discovery │
                        │  • CORS & Redis Rate Limiting      │
                        │    (120 req/min token bucket)      │
                        └─────────────────┬──────────────────┘
                                          │
      ┌───────────────┬───────────────────┼───────────────────┬───────────────────┐
      ▼               ▼                   ▼                   ▼                   ▼
┌───────────┐   ┌───────────┐       ┌───────────┐       ┌───────────┐       ┌───────────┐
│   Auth    │   │  Product  │       │   Order   │       │  Payment  │       │ Inventory │
│  (:8081)  │   │  (:8082)  │       │  (:8083)  │       │  (:8084)  │       │  (:8085)  │
└─────┬─────┘   └─────┬─────┘       └─────┬─────┘       └─────┬─────┘       └─────┬─────┘
      │               │                   │                   │                   │
  auth_db         product_db          order_db            payment_db         inventory_db
  (:5433)         (:5434)             (:5435)             (:5437)             (:5436)
                                          │
                                      Redis (:6379)
                               (Carts, Rate Limits)
                                          │
      ┌───────────────────────────────────┴───────────────────────────────────────┐
      ▼                                                                           ▼
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                          Apache Kafka Event Bus (:9092)                             │
│   Outbox Relay Workers (Order, Inventory, Payment) + Idempotent Event Consumers     │
└─────────────────────────────────────────┬───────────────────────────────────────────┘
                                          │
                                          ▼
                                ┌───────────────────┐
                                │   Notification    │
                                │  Service (:8086)  │
                                └─────────┬─────────┘
                                          │
                                  notification_db (:5438)
```

### Infrastructure & Observability Stack
- **Databases:** 6 isolated **PostgreSQL 18.6** instances (`auth_db`, `product_db`, `order_db`, `inventory_db`, `payment_db`, `notification_db`) managed with Flyway migrations.
- **Cache & Ephemeral State:** **Redis 7** (`:6379`) for guest/user shopping carts and API Gateway / Auth rate limiting.
- **Messaging:** **Apache Kafka** (KRaft mode, `:9092` / `:9094`) + **Kafka UI** (`:8090`).
- **Observability (Ops-only, not exposed in storefront UI):** Prometheus (`:9090`), Grafana (`:3001`), Zipkin (`:9411`).

### Key Backend Architectural Patterns
1. **Transactional Outbox Pattern:** `order-service`, `inventory-service`, and `payment-service` persist domain changes and outbox events in the same database transaction. Background relay workers (`OutboxPublisher`) publish them to Kafka, guaranteeing at-least-once delivery.
2. **Consumer Idempotency:** Consuming services store processed event IDs in `processed_events` tables to prevent duplicate processing.
3. **HttpOnly Cookie Auth + Refresh Rotation:** JWT access tokens and hashed refresh tokens are stored in `HttpOnly` cookies. Downstream services validate JWTs locally without calling `auth-service` per request.

---

## 3. Event-Driven Order Saga (How Checkout Works)

When a user clicks **Place Order**, `order-service` creates an order in `PENDING` state and initiates a **choreographed Saga** across Kafka:

### Happy Path
1. `order-service` → publishes **`OrderCreatedEvent`**
2. `inventory-service` → reserves stock → publishes **`InventoryReservedEvent`**
3. `order-service` → updates order status to **`CONFIRMED`**
4. `payment-service` → processes payment → publishes **`PaymentCompletedEvent`**
5. `order-service` → updates order status to **`COMPLETED`** → publishes **`OrderConfirmedEvent`**
6. `notification-service` → listens to `SendNotificationEvent` / saga events → sends email & stores delivery audit log.

### Compensation / Failure Path
- If stock is insufficient → `inventory-service` publishes **`ReservationFailedEvent`** → `order-service` marks order **`CANCELLED`**.
- If payment fails → `payment-service` publishes **`PaymentFailedEvent`** → `inventory-service` (`SagaCompensationConsumer`) releases reserved stock and publishes **`InventoryReleasedEvent`**, and `order-service` marks order **`CANCELLED`** + publishes **`OrderCancelledEvent`**.
- Customers can also manually cancel an order while it is `PENDING` or `CONFIRMED` via `POST /api/v1/orders/{orderId}/cancel`.

### How the Frontend Tracks the Saga
The hook `frontend/src/hooks/useOrderSaga.ts` polls `GET /api/v1/orders/{orderId}` every **1,500ms** while `status === 'PENDING' || status === 'CONFIRMED'`, and maps the status to a 4-step visual tracker:
1. **Order Received** (`order ? 'completed' : 'pending'`)
2. **Inventory Confirmed** (`CONFIRMED` / `COMPLETED` → completed; `CANCELLED` → failed; else → in_progress)
3. **Payment Verified** (`COMPLETED` → completed; `CANCELLED` → failed; `PENDING` / `CONFIRMED` → in_progress)
4. **Confirmed & Preparing Shipment** (or **Order Cancelled** if `CANCELLED`)

---

## 4. Frontend Tech Stack & Current Visual System

### Stack (`frontend/package.json`)
- **Framework:** React `18.3.1` + TypeScript `5.7.2` + Vite `6.0.3`
- **Routing:** `react-router-dom` `6.28.0`
- **Server State:** `@tanstack/react-query` `5.62.0`
- **HTTP Client:** `axios` `1.7.9`
- **Styling:** `tailwindcss` `3.4.16` + `clsx` + `tailwind-merge`
- **Icons:** `lucide-react` `0.468.0`

### Current Design Tokens (`frontend/tailwind.config.js` & `frontend/src/index.css`)
*(You may refine or reimagine the visual aesthetic while preserving accessibility, layout responsiveness, and all functional components.)*
- **Typography:**
  - Display / Headings (`h1–h4`): `'Bricolage Grotesque'`
  - Body / UI: `'Manrope'`
  - Monospace (IDs, codes, tabular numbers): `'JetBrains Mono'`
- **Color Palette (Warm Editorial Storefront):**
  - Canvas background: `#F7F5F0` (warm stone)
  - Surface / Cards: `#FFFFFF`
  - Muted surface: `#EFECE6`
  - Border / Line: `#E6E2D8`
  - Ink (Primary / Secondary / Tertiary): `#141413` / `#57534E` / `#78716C`
  - Brand Accent (Forest Green): `#166534` (hover `#14532D`, light `#F0FDF4` / `#DCFCE7`)
  - Warm Accent (Amber): `#B45309` (light `#FFFBEB` / `#FEF3C7`)

---

## 5. Session, Auth & API Gateway Mechanics

All frontend API calls go through `frontend/src/api/client.ts` (`baseURL: '/api/v1'`, `withCredentials: true`):

1. **HttpOnly Cookie Authentication & Silent Refresh:**
   - Login sets `accessToken` and `refreshToken` as `HttpOnly` cookies.
   - If any request returns `401 Unauthorized` (excluding `/auth/login`, `/auth/refresh`, `/auth/register`), the Axios response interceptor queues concurrent failed requests, calls `POST /api/v1/auth/refresh`, and replays the queue. If refresh fails, it clears `localStorage.getItem('auth_user')`.
2. **Guest Cart Session (`X-Guest-Cart-Id`):**
   - `getOrCreateGuestCartId()` generates and persists a UUID in `localStorage` under `guestCartId`.
   - Every outgoing request attaches `X-Guest-Cart-Id`.
   - On login, the frontend calls `POST /api/v1/cart/merge` with `{ guestCartId }` so guest items are merged into the user's account.
3. **Request Correlation:**
   - Every outgoing request attaches a fresh UUID in `X-Correlation-ID`.
4. **Role Resolution:**
   - `AuthContext` resolves user identity via `/auth/me` and role checks (`USER` vs `ADMIN`).
5. **Rate Limits (Design error states for `429 Too Many Requests`):**
   - Global API Gateway: 120 req/min
   - Login & Forgot Password: 5 req/min
   - Resend Verification Email: 3 req/15 min

---

## 6. Complete Frontend Routes & Screen Specifications

All routes are defined in `frontend/src/App.tsx`:

### Global Chrome & Overlays
- **Navbar (`Navbar.tsx`):** Brand logo, navigation links (Catalog, Orders, Wishlist, Payments, Notifications, Admin if `ADMIN`), global search bar (navigates to `/products?q=...`), cart bag button with item count badge, auth/user menu, mobile drawer/menu.
- **Slide-Over Cart Drawer (`CartDrawer.tsx`):** Accessible from anywhere. Shows `$75` complimentary shipping progress bar, line items with `- / +` quantity steppers, remove item, clear bag, subtotal, **Proceed to Checkout**, **View Full Bag**, keyboard `Escape` & backdrop close.
- **Toast Notifications (`ToastContext.tsx`):** Non-blocking inline feedback replacing `alert()` / `confirm()`.
- **Footer (`Footer.tsx`):** Storefront links, category/filter shortcuts, customer support links.

### Public Storefront Screens
| Route | Screen | Key UI Elements & States |
| :--- | :--- | :--- |
| `/` | **Home / Storefront** (`HomePage.tsx`) | Above-the-fold curated hero + live shoppable product grid; inline search, price-range pills (`All Prices`, `Under $50`, `$50–$150`, `$150+`), sort dropdown (`Featured`, `Price: Low to High`, `Price: High to Low`), quick Add-to-Bag & Wishlist heart toggle, skeleton loaders, empty filter reset. |
| `/products` | **Full Catalog** (`ProductsPage.tsx`) | URL-synced (`?q=`, `?sort=`, `?maxPrice=`) catalog grid, active filter chips, search input, sort & price controls. |
| `/products/:id` | **Product Detail** (`ProductDetailPage.tsx`) | Breadcrumbs, high-res image with fallback, price & description, live stock badge from `inventory-service` (`In Stock`, `Only X left`, `Out of Stock`), quantity stepper (`1` to `min(10, availableQuantity)`), Add to Bag CTA, Wishlist toggle, 404 Not Found state. |
| `/cart` | **Full Shopping Bag** (`CartPage.tsx`) | Line-item table/cards, quantity steppers, remove, clear bag, "Save for later" (move to wishlist for signed-in users), order summary card, checkout CTA, empty bag state. |

### Auth & Account Recovery Screens
| Route | Screen | Key UI Elements & States |
| :--- | :--- | :--- |
| `/login` | **Sign In** (`LoginPage.tsx`) | Email & password form, `?redirect=` support, "Forgot password?" link, inline resend-verification prompt if account is unverified, triggers guest cart merge on success. |
| `/register` | **Create Account** (`RegisterPage.tsx`) | Email & password registration, password validation, success state instructing user to check email + resend verification option. |
| `/verify-email` | **Email Verification** (`VerifyEmailPage.tsx`) | Reads `?token=` on mount, auto-calls verification endpoint, shows loading/verified/expired states with resend verification form. |
| `/forgot-password` | **Forgot Password** (`ForgotPasswordPage.tsx`) | Email input to request password reset link, rate-limit-aware feedback. |
| `/reset-password` | **Reset Password** (`ResetPasswordPage.tsx`) | Reads `?token=`, new password + confirm password form, redirects to `/login` on success. |

### Authenticated Customer Screens
| Route | Screen | Key UI Elements & States |
| :--- | :--- | :--- |
| `/checkout` | **Checkout** (`CheckoutPage.tsx`) | Redirects guests to `/login?redirect=/checkout`. Shipping address form (Full Name, Street Address, City & State, Postal Code), payment method selector (`CREDIT_CARD`, `STRIPE`), itemized order summary, inline error banner, submits `POST /api/v1/orders/checkout` and redirects to confirmation. |
| `/orders` | **Order History** (`OrderHistoryPage.tsx`) | List of customer orders sorted newest-first, status badges (`PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`), order totals, item previews, link to `/orders/:orderId/confirmation`. |
| `/orders/:orderId/confirmation` | **Order Confirmation & Live Tracking** (`OrderConfirmationPage.tsx`) | Live 4-step Saga progress tracker (`useOrderSaga` polling every 1.5s), order items & shipping summary, payment receipt status (`GET /api/v1/payments/order/{orderId}`), order notifications (`GET /api/v1/notifications/order/{orderId}`), **Cancel Order** action (`PENDING`/`CONFIRMED`) with reason input. |
| `/wishlist` | **Saved Wishlist** (`WishlistPage.tsx`) | Grid/list of saved products, **Move to Bag** (`move-to-cart`), remove from wishlist, empty state. |
| `/payments` | **Payments & Receipts** (`PaymentsPage.tsx`) | Table/cards of all customer payment transactions (`COMPLETED`, `PENDING`, `FAILED`, `REFUNDED`), transaction reference ID, payment method, amount, failure reason (if any), link to associated order. |
| `/notifications` | **Notifications Inbox** (`NotificationsPage.tsx`) | History of order confirmations, shipping updates, and account emails sent to the customer (`notificationType`, `subject`, `content`, `status`, `sentAt`). |

### Admin Screens (`RequireAdmin` guard — redirects non-admins)
| Route | Screen | Key UI Elements & States |
| :--- | :--- | :--- |
| `/admin/products` | **Catalog & Inventory Admin** (`AdminProductsPage.tsx`) | View all products (active + archived/soft-deleted), Create Product modal/form, Edit Product modal (`PUT`/`PATCH`), Archive/Delete product, live stock column per product, Initialize Inventory (`POST /api/v1/inventory`), Add Stock (`add-stock`), and Set Exact Stock (`PATCH`). |

---

## 7. Complete API Reference & TypeScript Data Models

All endpoints are accessed via `/api/v1/...` through the API Gateway (`:8080`).

### A. Auth Service (`/api/v1/auth` → `:8081`)
| Method | Endpoint | Purpose | Request / Query | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Register user | `{ email, password }` | `MessageResponse` |
| `POST` | `/api/v1/auth/login` | Sign in (sets HttpOnly cookies) | `{ email, password }` | `MessageResponse` |
| `POST` | `/api/v1/auth/logout` | Revoke session & clear cookies | — | `MessageResponse` |
| `POST` | `/api/v1/auth/refresh` | Rotate refresh token | HttpOnly cookie | `MessageResponse` |
| `GET` | `/api/v1/auth/me` | Get current user profile | — | `User` |
| `GET` | `/api/v1/auth/verify-email` | Verify email token | `?token=...` | `MessageResponse` |
| `POST` | `/api/v1/auth/resend-verification` | Resend verification email | `{ email }` | `MessageResponse` |
| `POST` | `/api/v1/auth/forgot-password` | Request password reset | `{ email }` | `MessageResponse` |
| `POST` | `/api/v1/auth/reset-password` | Complete password reset | `{ token, newPassword }` | `MessageResponse` |
| `GET` | `/api/v1/auth/test-user` | Probe `USER` role | — | `string` |
| `GET` | `/api/v1/auth/test-admin` | Probe `ADMIN` role | — | `string` |

```ts
export interface User {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
  emailVerified: boolean;
}
export interface MessageResponse {
  message: string;
}
```

### B. Product Service (`/api/v1/products` & `/api/v1/admin/products` → `:8082`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/products` | Public | List active products |
| `GET` | `/api/v1/products/{id}` | Public | Get single active product |
| `GET` | `/api/v1/admin/products` | Admin | List all products (active + archived) |
| `GET` | `/api/v1/admin/products/{id}` | Admin | Get any product by ID |
| `POST` | `/api/v1/admin/products` | Admin | Create product (`CreateProductRequest`) |
| `PUT` | `/api/v1/admin/products/{id}` | Admin | Full update (`UpdateProductRequest`) |
| `PATCH` | `/api/v1/admin/products/{id}` | Admin | Partial update |
| `DELETE` | `/api/v1/admin/products/{id}` | Admin | Soft-delete / archive product |

```ts
export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  imageUrl: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}
```

### C. Inventory Service (`/api/v1/inventory` → `:8085`)
| Method | Endpoint | Purpose | Request |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/inventory/products/{productId}` | Get product stock levels | — |
| `POST` | `/api/v1/inventory` | Initialize inventory for product | `{ productId, availableQuantity }` |
| `PATCH` | `/api/v1/inventory/products/{productId}` | Set exact available stock | `{ availableQuantity }` |
| `POST` | `/api/v1/inventory/products/{productId}/add-stock` | Increment stock | `{ quantity }` |

```ts
export interface Inventory {
  id: string;
  productId: string;
  availableQuantity: number;
  reservedQuantity: number;
  createdAt: string;
  updatedAt: string;
}
```

### D. Cart & Wishlist (`/api/v1/cart` & `/api/v1/wishlist` → `order-service :8083`)
| Method | Endpoint | Purpose | Request |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/cart` | Get guest or user cart | — |
| `POST` | `/api/v1/cart/items` | Add item to cart | `{ productId, quantity, unitPrice }` |
| `PATCH` | `/api/v1/cart/items/{productId}` | Update item quantity | `{ quantity }` |
| `DELETE` | `/api/v1/cart/items/{productId}` | Remove item from cart | — |
| `DELETE` | `/api/v1/cart` | Clear entire cart | — |
| `POST` | `/api/v1/cart/merge` | Merge guest cart into user cart | `{ guestCartId }` |
| `POST` | `/api/v1/cart/items/{productId}/move-to-wishlist` | Move cart item to wishlist | — |
| `GET` | `/api/v1/wishlist` | Get user wishlist | — |
| `POST` | `/api/v1/wishlist/items` | Add product to wishlist | `{ productId }` |
| `DELETE` | `/api/v1/wishlist/items/{productId}` | Remove product from wishlist | — |
| `POST` | `/api/v1/wishlist/items/{productId}/move-to-cart` | Move wishlist item to cart | `{ quantity }` |

```ts
export interface CartItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  product?: { name: string; imageUrl: string; price: number };
}

export interface Cart {
  cartId: string;
  customerId?: string | null;
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
  updatedAt: string;
}

export interface WishlistItem {
  productId: string;
  addedAt: string;
  product?: { name: string; description: string; price: number; imageUrl: string };
}

export interface Wishlist {
  customerId: string;
  items: WishlistItem[];
}
```

### E. Order Service (`/api/v1/orders` → `:8083`)
| Method | Endpoint | Purpose | Request |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/orders/checkout` | Place order & start Saga | `{ shippingAddress?, paymentMethod? }` |
| `GET` | `/api/v1/orders` | List authenticated user's orders | — |
| `GET` | `/api/v1/orders/{orderId}` | Get single order (polled during Saga) | — |
| `POST` | `/api/v1/orders/{orderId}/cancel` | Cancel `PENDING`/`CONFIRMED` order | `{ reason }` |

```ts
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

export interface OrderItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  productName?: string;
}

export interface Order {
  id: string;
  customerId: string;
  status: OrderStatus;
  totalAmount: number;
  currency: string;
  shippingAddress: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}
```

### F. Payment Service (`/api/v1/payments` → `:8084`)
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/v1/payments` | List customer payments |
| `GET` | `/api/v1/payments/{id}` | Get payment transaction by ID |
| `GET` | `/api/v1/payments/order/{orderId}` | Get payment for a specific order |
| `POST` | `/api/v1/payments/process` | Process/retry payment |

```ts
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

export interface Payment {
  id: string;
  orderId: string;
  customerId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: string;
  transactionReference?: string;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
}
```

### G. Notification Service (`/api/v1/notifications` → `:8086`)
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/v1/notifications/customer/{customerId}` | List all notifications for customer |
| `GET` | `/api/v1/notifications/order/{orderId}` | List notifications for specific order |

```ts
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
```

---

## 8. Design Handoff Checklist for Claude

When designing or refactoring the UI for this codebase, ensure:
1. **All 16 routes** in `App.tsx` are accounted for, including auth recovery (`/verify-email`, `/forgot-password`, `/reset-password`), account views (`/orders`, `/wishlist`, `/payments`, `/notifications`), and `/admin/products`.
2. **Real-time Saga feedback** on `/orders/:orderId/confirmation` clearly visualizes `PENDING` → `CONFIRMED` → `COMPLETED` (and `CANCELLED` compensation) without technical jargon.
3. **Cart & Wishlist parity** works seamlessly across the slide-over `CartDrawer`, `/cart`, and `/wishlist`, preserving guest cart continuity before login.
4. **Admin separation** keeps catalog/inventory management cleanly scoped to `/admin/products` behind `RequireAdmin`.
5. **Accessibility & Responsiveness:** Keyboard-navigable drawers/modals (`Escape`, focus rings, scroll lock), mobile-first navigation, skeleton loading states, and clear empty/error states across every page.
