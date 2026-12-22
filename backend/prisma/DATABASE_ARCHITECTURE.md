# Database Architecture & Design Decisions

This document outlines the MySQL + Prisma schema design in `schema.prisma`.

## Core Design Decisions

1. **Integer Cents for Monetary Values (`*Cents: Int`)**
   - All prices, discounts, shipping costs, payments, and expenses are stored in integer minor units (e.g., `$450.00` → `45000`) alongside an ISO-4217 `currency` code (`USD`).
   - Prevents floating-point rounding drift in financial reporting and analytics.

2. **Single Super Admin Access Model**
   - `AdminUser` + `AdminSession` model a single business-owner account without RBAC, staff roles, or multi-tenant permission tables.
   - `AdminSession` stores hashed session/refresh tokens (`tokenHash`) so sessions can be audited or revoked immediately.

3. **Order Immutability via Snapshots**
   - `OrderItem` stores `productNameSnapshot`, `skuSnapshot`, `sizeSnapshot`, and `colorSnapshot` plus `unitPriceCents`.
   - `Order` stores `shippingAddressJson` and `billingAddressJson` at purchase time so future catalog edits or customer address updates never alter historical invoices.

4. **Variant-Level Inventory & Audit Trail**
   - Stock lives on `InventoryItem` (1:1 with `ProductVariant`) separating `quantityOnHand` and `quantityReserved`.
   - Every stock change is recorded in `InventoryMovement` with `type`, `quantityDelta`, and optional `referenceType` / `referenceId` for full traceability.

5. **Soft Deletion Where History Matters**
   - `Product` and `Customer` include `deletedAt` so historical orders and analytics remain intact if a record is archived.

6. **Future Background Jobs Without Redis**
   - `Notification` includes `status` (`PENDING`, `SENT`, `FAILED`) and `createdAt` index so an in-process job runner or cron task can process outbound emails/SMS cleanly without requiring Redis in Phase 1.

## Domain Relationship Summary

- **Catalog**: `Category` (self-referencing hierarchy) → `Product` → `ProductImage` & `ProductVariant`; `Product` ↔ `Collection` via `ProductCollection`.
- **Commerce**: `Customer` → `CustomerAddress`, `WishlistItem`, `Review`, `Order`; `Order` → `OrderItem`, `Payment`, `Shipment`, `ShippingMethod`, `Coupon`.
- **Marketing**: `Campaign` → `PromotionalBanner` and optional `Coupon`.
- **Operations**: `AdminUser` → `AdminSession`, `Expense`, `AuditLog`.
