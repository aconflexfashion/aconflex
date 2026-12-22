export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED';

export type PaymentStatus =
  | 'PENDING'
  | 'AUTHORIZED'
  | 'CAPTURED'
  | 'FAILED'
  | 'REFUNDED';

export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';

export type ProductGender = 'MEN' | 'WOMEN' | 'UNISEX';

export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  subtitle?: string | null;
  priceCents: number;
  compareAtPriceCents?: number | null;
  currency: string;
  gender: ProductGender;
  categoryName: string;
  primaryImageUrl: string | null;
  status: ProductStatus;
}
