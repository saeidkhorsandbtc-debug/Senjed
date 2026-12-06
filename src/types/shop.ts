export interface ProductUnitOption {
  label: string;
  amount: number;
  unit: string;
  weightGrams: number;
  price: number;
}

export interface ProductBrewingGuide {
  waterTempC: number;
  steepMinutes: string;
  dosage: string;
  bestTime: string;
  pairingTip: string;
}

export interface ProductScientificProfile {
  botanicalName: string;
  origin: string;
  activeCompounds: string[];
  precautions: string;
}

export type TherapeuticCollection =
  | 'آرامش و خواب'
  | 'تنفس و ایمنی'
  | 'پاکسازی و کبد'
  | 'نشاط و انرژی';

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  botanicalKey?: string;
  category: string;
  temperament: string;
  benefits: string[];
  stock: number;
  unitType?: string;
  unitOptions?: ProductUnitOption[];
  therapeuticCollection?: TherapeuticCollection;
  brewingGuide?: ProductBrewingGuide;
  scientificProfile?: ProductScientificProfile;
  averageRating?: number;
  reviewCount?: number;
}

export interface ProductReview {
  _id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface CustomBlendMeta {
  componentIds: string[];
  componentNames: string[];
  totalWeightGrams: number;
  dominantTemperament: string;
  originalPrice: number;
  discountAmount: number;
}

export interface CartItem {
  key: string;
  product: Product;
  selectedOption: ProductUnitOption;
  quantity: number;
  isCustomBlend?: boolean;
  customBlend?: CustomBlendMeta;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  recommendedProductIds?: string[];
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
  isCustomBlend?: boolean;
  blendComponentIds?: string[];
  blendComponents?: string[];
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
  source: 'postex-live' | 'postex-tariff';
  originCity: IranCity;
  destinationCity: IranCity;
  weightGrams: number;
  chargeableWeightGrams: number;
  quotes: ShippingQuoteOption[];
}

export type AppView = 'store' | 'orders' | 'admin';
