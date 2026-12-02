import { INITIAL_PRODUCTS } from './seedProducts.ts';
import type { ProductRecord } from './seedProducts.ts';

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface StoreUserRecord {
  _id: string;
  name: string;
  username?: string;
  email?: string;
  phone?: string;
  passwordHash: string;
  role: 'user' | 'admin';
  isActive: boolean;
  createdAt: string;
}

export interface StoreOrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  unitLabel: string;
  weightGrams: number;
}

export interface StoreOrderRecord {
  _id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerContact: string;
  destinationProvince: string;
  destinationCity: string;
  destinationCityCode: number;
  shippingAddress: string;
  shippingMethod: string;
  shippingCarrier: string;
  totalWeightGrams: number;
  items: StoreOrderItem[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
}

export const runtimeStore = {
  products: INITIAL_PRODUCTS.map((item) => ({
    ...item,
    benefits: [...item.benefits],
    unitOptions: item.unitOptions.map((opt) => ({ ...opt })),
  })) as ProductRecord[],
  users: [] as StoreUserRecord[],
  orders: [] as StoreOrderRecord[],
  adminBootstrap: {
    claimed: false,
    passcodeHash: null as string | null,
  },
};
