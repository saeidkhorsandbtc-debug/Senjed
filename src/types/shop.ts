export interface ProductUnitOption {
  label: string;
  amount: number;
  unit: string;
  weightGrams: number;
  price: number;
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  temperament: string;
  benefits: string[];
  stock: number;
  unitType?: string;
  unitOptions?: ProductUnitOption[];
  botanicalKey?: string;
}

export interface CartItem {
  key: string;
  product: Product;
  selectedOption: ProductUnitOption;
  quantity: number;
}

export interface IranCity {
  code: number;
  name: string;
  province: string;
}

export interface ShippingQuoteOption {
  serviceCode: string;
  serviceName: string;
  courierName: string;
  priceToman: number;
  deliverySla: string;
}

export interface ShippingQuoteResponse {
  originCity: IranCity;
  destinationCity: IranCity;
  weightGrams: number;
  chargeableWeightGrams: number;
  source: 'postex-live' | 'postex-tariff';
  quotes: ShippingQuoteOption[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  isError?: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  username?: string;
  email?: string;
  phone?: string;
  role: 'user' | 'admin';
  isActive?: boolean;
  createdAt?: string;
}

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  unitLabel?: string;
  weightGrams?: number;
}

export interface OrderRecord {
  _id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerContact: string;
  destinationProvince?: string;
  destinationCity?: string;
  destinationCityCode?: number;
  shippingAddress: string;
  shippingMethod?: string;
  shippingCarrier?: string;
  totalWeightGrams?: number;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
}

export type AppView = 'store' | 'orders' | 'admin';
