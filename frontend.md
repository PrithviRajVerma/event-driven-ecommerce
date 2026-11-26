# Frontend Screen Specification

This document maps every backend microservice capability exposed through the **API Gateway (`/api/v1`)** to the complete set of customer-facing and administrative screens required in the frontend application.

---

## 1. API Gateway & Session Mechanics

All frontend requests target `/api/v1` (proxied to API Gateway `:8080` in development) with `withCredentials: true`:

| Mechanism | Details |
| :--- | :--- |
| **Authentication** | HttpOnly cookies (`accessToken`, `refreshToken`) set by `auth-service`. Expired `401` responses automatically trigger `POST /api/v1/auth/refresh` and retry queued requests. |
| **Guest Cart Session** | `X-Guest-Cart-Id` header generated and persisted in `localStorage` (`guestCartId`). Merged into the user's PostgreSQL cart on login via `POST /api/v1/cart/merge`. |
| **Request Tracing** | `X-Correlation-ID` UUID header attached to every outgoing API request. |
| **Gateway Route Prefixes** | `/api/v1/auth` (8081), `/api/v1/products` & `/api/v1/admin/products` (8082), `/api/v1/orders`, `/api/v1/cart`, `/api/v1/wishlist` (8083), `/api/v1/payments` (8084), `/api/v1/inventory` (8085), `/api/v1/notifications` (8086). |

---

## 2. Screen-by-Screen Specification

### A. Storefront & Product Discovery

#### 1. Storefront Home (`/`)
- **Access:** Public (Guest & Authenticated)
- **Status:** Implemented ([HomePage.tsx](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/pages/HomePage.tsx))
- **Purpose:** Focused e-commerce storefront putting the live shoppable catalog immediately above the fold.
- **Backend Endpoints:**
  - `GET /api/v1/products` — Fetch active catalog products.
  - `POST /api/v1/cart/items` — Quick add-to-bag from product cards.
  - `POST /api/v1/wishlist/items` / `DELETE /api/v1/wishlist/items/{productId}` — Toggle saved state.
- **Key UI Elements & States:**
  - Inline keyword search, price-range pills (`All Prices`, `Under $50`, `$50 – $150`, `$150+`), sort dropdown (`Featured`, `Price: Low to High`, `Price: High to Low`), and live item count.
  - Responsive 1–4 column product grid with loading skeletons and empty-filter reset state.

#### 2. Full Product Catalog (`/products`)
- **Access:** Public
- **Status:** Implemented ([ProductsPage.tsx](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/pages/ProductsPage.tsx))
- **Purpose:** Dedicated catalog browsing view synced with URL query parameters (`?q=`, `?sort=`, `?maxPrice=`) from header search and footer links.
- **Backend Endpoints:**
  - `GET /api/v1/products`
- **Key UI Elements & States:**
  - URL-synced search input, price filter pills, sort selector, and active filter clear button.

#### 3. Product Detail Page (`/products/:id`)
- **Access:** Public
- **Status:** Implemented ([ProductDetailPage.tsx](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/pages/ProductDetailPage.tsx))
- **Purpose:** Full product presentation with live warehouse stock availability, quantity selection, and bag/wishlist actions.
- **Backend Endpoints:**
  - `GET /api/v1/products/{id}` — Product metadata (name, description, price, currency, image).
  - `GET /api/v1/inventory/products/{productId}` — Real-time `availableQuantity` and stock status.
  - `POST /api/v1/cart/items` — Add selected quantity (`1` to `min(10, availableQuantity)`).
  - `POST /api/v1/wishlist/items` / `DELETE /api/v1/wishlist/items/{productId}` — Save/remove favorite.
- **Key UI Elements & States:**
  - Breadcrumb navigation, high-res product image with fallback, stock status badge (`In Stock`, `Only X left`, `Out of Stock`), `- / +` quantity stepper, **Add to Bag** CTA, Wishlist toggle, and 404 Not Found state.

---

### B. Shopping Bag & Wishlist

#### 4. Slide-Over Shopping Bag Drawer (Global Overlay)
- **Access:** Public (Guest via `X-Guest-Cart-Id` & Authenticated)
- **Status:** Implemented ([CartDrawer.tsx](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/components/cart/CartDrawer.tsx))
- **Purpose:** Persistent quick-access bag drawer triggered from the header or after adding any item.
- **Backend Endpoints:**
  - `GET /api/v1/cart`
  - `PATCH /api/v1/cart/items/{productId}` (`{ quantity }`)
  - `DELETE /api/v1/cart/items/{productId}`
  - `DELETE /api/v1/cart`
- **Key UI Elements & States:**
  - `$75` complimentary express shipping progress bar, item thumbnails, `- / +` quantity steppers, item removal, subtotal, **Proceed to Checkout**, **View Full Bag**, **Clear Bag**, and `Escape` / backdrop dismissal.

#### 5. Full Shopping Bag (`/cart`)
- **Access:** Public (Guest & Authenticated)
- **Status:** Implemented (with missing optional action: Move to Wishlist) ([CartPage.tsx](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/pages/CartPage.tsx))
- **Purpose:** Full-page bag review with itemized pricing and order summary before checkout.
- **Backend Endpoints:**
  - `GET /api/v1/cart`, `PATCH /api/v1/cart/items/{productId}`, `DELETE /api/v1/cart/items/{productId}`, `DELETE /api/v1/cart`
  - *Available in backend, not yet wired in UI:* `POST /api/v1/cart/items/{productId}/move-to-wishlist` — "Save for later" button on each bag item (for authenticated users).

#### 6. Saved Wishlist (`/wishlist`)
- **Access:** Authenticated (`USER` / `ADMIN`)
- **Status:** Implemented ([WishlistPage.tsx](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/pages/WishlistPage.tsx))
- **Purpose:** Manage saved products and move items directly into the active shopping bag.
- **Backend Endpoints:**
  - `GET /api/v1/wishlist`
  - `DELETE /api/v1/wishlist/items/{productId}`
  - `POST /api/v1/wishlist/items/{productId}/move-to-cart` (`{ quantity: 1 }`)

---

### C. Checkout & Order Lifecycle

#### 7. Checkout (`/checkout`)
- **Access:** Authenticated (redirects guests to `/login?redirect=/checkout`)
- **Status:** Implemented ([CheckoutPage.tsx](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/pages/CheckoutPage.tsx))
- **Purpose:** Collect shipping address and payment method, submit order, and clear the active cart.
- **Backend Endpoints:**
  - `POST /api/v1/orders/checkout` (`{ shippingAddress, paymentMethod }`)
  - `GET /api/v1/cart` (refresh to empty state after checkout)
- **Key UI Elements & States:**
  - Structured shipping fields (Full Name, Street Address, City & State, Postal Code), payment method selector (`CREDIT_CARD`, `STRIPE`), itemized summary, sign-in prompt if unauthenticated, and inline error banner.

#### 8. Order Confirmation & Live Tracking (`/orders/:orderId/confirmation`)
- **Access:** Authenticated (Order Owner)
- **Status:** Partial — Missing Cancel Order, Payment Receipt, and Notification History integration ([OrderConfirmationPage.tsx](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/pages/OrderConfirmationPage.tsx))
- **Purpose:** Real-time fulfillment progress tracking, order details, payment status, and order cancellation.
- **Backend Endpoints:**
  - `GET /api/v1/orders/{orderId}` — Polled every `1500ms` while status is `PENDING` until `CONFIRMED` / `COMPLETED` / `CANCELLED`.
  - *Available in backend, not yet wired in UI:*
    - `POST /api/v1/orders/{orderId}/cancel` (`{ reason }`) — Allow customer to cancel while order is `PENDING` or `CONFIRMED`.
    - `GET /api/v1/payments/order/{orderId}` — Display payment transaction status, amount, and reference ID.
    - `GET /api/v1/notifications/order/{orderId}` — Show confirmation/status emails dispatched for this order.

#### 9. Order History (`/orders`)
- **Access:** Authenticated
- **Status:** Implemented ([OrderHistoryPage.tsx](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/pages/OrderHistoryPage.tsx))
- **Purpose:** List all customer orders sorted newest-first with status badges and links to live tracking.
- **Backend Endpoints:**
  - `GET /api/v1/orders`

---

### D. Authentication & Account Recovery

#### 10. Sign In (`/login`)
- **Access:** Public
- **Status:** Implemented (missing "Forgot Password?" link) ([LoginPage.tsx](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/pages/LoginPage.tsx))
- **Purpose:** Authenticate via email and password, set HttpOnly cookies, probe role (`USER` / `ADMIN`), and merge guest cart.
- **Backend Endpoints:**
  - `POST /api/v1/auth/login` (`{ email, password }`) — Rate-limited (5/min).
  - `GET /api/v1/auth/test-admin` & `GET /api/v1/auth/test-user` — Role resolution.
  - `POST /api/v1/cart/merge` (`{ guestCartId }`) — Merge guest cart items.
- **Gap:** Add a **"Forgot password?"** link to `/forgot-password` and an inline **"Resend verification email"** prompt when login fails due to unverified email.

#### 11. Create Account (`/register`)
- **Access:** Public
- **Status:** Implemented ([RegisterPage.tsx](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/pages/RegisterPage.tsx))
- **Purpose:** Register a new shopper account and trigger verification email dispatch.
- **Backend Endpoints:**
  - `POST /api/v1/auth/register` (`{ email, password }`)
  - *Optional enhancement:* Wire a **"Resend Verification Email"** button on the success state via `POST /api/v1/auth/resend-verification`.

#### 12. Email Verification (`/verify-email`)
- **Access:** Public (via email link `?token=...`)
- **Status:** **Missing** (API helper exists in [authApi.ts](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/api/authApi.ts), no route/page)
- **Purpose:** Automatically validate the `?token=` query parameter on load, confirm account activation, and allow resending if expired.
- **Backend Endpoints:**
  - `GET /api/v1/auth/verify-email?token=<token>`
  - `POST /api/v1/auth/resend-verification` (`{ email }`) — Rate-limited (3 per 15 min).

#### 13. Forgot Password (`/forgot-password`)
- **Access:** Public
- **Status:** **Missing** (API helper exists in [authApi.ts](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/api/authApi.ts), no route/page)
- **Purpose:** Allow users to request a password reset email.
- **Backend Endpoints:**
  - `POST /api/v1/auth/forgot-password` (`{ email }`) — Rate-limited (5/min).

#### 14. Reset Password (`/reset-password`)
- **Access:** Public (via email link `?token=...`)
- **Status:** **Missing** (API helper exists in [authApi.ts](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/api/authApi.ts), no route/page)
- **Purpose:** Allow users to set a new password using the reset token and redirect to `/login`.
- **Backend Endpoints:**
  - `POST /api/v1/auth/reset-password` (`{ token, newPassword }`)

---

### E. Customer Account: Payments & Notifications

#### 15. Payment History & Receipts (`/payments`)
- **Access:** Authenticated
- **Status:** **Missing** (backend `PaymentController` ready, no frontend API client or page)
- **Purpose:** Display customer payment transactions, statuses (`COMPLETED`, `FAILED`, `REFUNDED`), timestamps, and per-transaction receipt details.
- **Backend Endpoints:**
  - `GET /api/v1/payments` — List all customer payments.
  - `GET /api/v1/payments/{id}` — Single payment transaction detail.
  - `GET /api/v1/payments/order/{orderId}` — Payment lookup by order.
  - `POST /api/v1/payments/process` — Retry/process payment if needed.

#### 16. Notifications / Message Center (`/notifications`)
- **Access:** Authenticated
- **Status:** **Missing** (backend `NotificationController` ready, no frontend API client or page)
- **Purpose:** Show order confirmations, shipping updates, and account emails sent to the customer.
- **Backend Endpoints:**
  - `GET /api/v1/notifications/customer/{customerId}` — Customer communication history.
  - `GET /api/v1/notifications/order/{orderId}` — Order-specific notifications.

---

### F. Store Administration

#### 17. Catalog & Inventory Admin (`/admin/products`)
- **Access:** Authenticated (`ADMIN` role only)
- **Status:** Partial ([AdminProductsPage.tsx](file:///home/assassin/MY_WORK/Code/resume-projects/event-driven-eccomerce/frontend/src/pages/admin/AdminProductsPage.tsx))
- **Purpose:** Full product lifecycle management (create, edit, archive) and warehouse inventory management.
- **Backend Endpoints:**
  - **Implemented:**
    - `GET /api/v1/admin/products` — List all products (active + archived).
    - `POST /api/v1/admin/products` — Create new product.
    - `DELETE /api/v1/admin/products/{id}` — Soft-delete / archive product.
    - `POST /api/v1/inventory/products/{productId}/add-stock` — Replenish stock units.
  - **Missing in UI:**
    - `PUT /api/v1/admin/products/{id}` / `PATCH /api/v1/admin/products/{id}` — **Edit Product** modal (name, description, price, imageUrl, active toggle).
    - `POST /api/v1/inventory` — **Initialize Inventory** for products without an inventory record.
    - `PATCH /api/v1/inventory/products/{productId}` — **Set Exact Stock** quantity (in addition to `add-stock`).
    - `GET /api/v1/inventory/products/{productId}` — Display current stock column in the admin product table.

---

## 3. Summary of Missing Screens & Actions

| Priority | Screen / Feature | Route / Location | Backend Endpoint(s) |
| :--- | :--- | :--- | :--- |
| **High** | Email Verification | `/verify-email` | `GET /api/v1/auth/verify-email`, `POST /api/v1/auth/resend-verification` |
| **High** | Forgot & Reset Password | `/forgot-password`, `/reset-password` | `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password` |
| **High** | Cancel Order Action | `/orders/:orderId/confirmation` | `POST /api/v1/orders/{orderId}/cancel` |
| **Medium** | Admin Edit Product & Stock Column | `/admin/products` | `PUT/PATCH /api/v1/admin/products/{id}`, `PATCH /api/v1/inventory/products/{productId}`, `POST /api/v1/inventory` |
| **Medium** | Payment History & Order Payment Status | `/payments` & `/orders/:orderId/confirmation` | `GET /api/v1/payments`, `GET /api/v1/payments/order/{orderId}`, `GET /api/v1/payments/{id}` |
| **Low** | Move Bag Item to Wishlist | `/cart` & Cart Drawer | `POST /api/v1/cart/items/{productId}/move-to-wishlist` |
| **Low** | Customer Notifications Inbox | `/notifications` | `GET /api/v1/notifications/customer/{customerId}`, `GET /api/v1/notifications/order/{orderId}` |
