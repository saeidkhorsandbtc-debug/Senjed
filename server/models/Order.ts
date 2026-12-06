import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitLabel: {
      type: String,
      trim: true,
      default: 'بسته استاندارد',
    },
    weightGrams: {
      type: Number,
      min: 1,
      default: 150,
    },
    isCustomBlend: {
      type: Boolean,
      default: false,
    },
    blendComponentIds: {
      type: [String],
      default: [],
    },
    blendComponents: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerContact: {
      type: String,
      required: true,
      trim: true,
    },
    destinationProvince: {
      type: String,
      trim: true,
      default: 'تهران',
    },
    destinationCity: {
      type: String,
      trim: true,
      default: 'تهران',
    },
    destinationCityCode: {
      type: Number,
      default: 1,
    },
    shippingAddress: {
      type: String,
      required: true,
      trim: true,
    },
    shippingMethod: {
      type: String,
      trim: true,
      default: 'PISHTAZ',
    },
    shippingCarrier: {
      type: String,
      trim: true,
      default: 'پست پیشتاز (پستکس)',
    },
    totalWeightGrams: {
      type: Number,
      min: 0,
      default: 0,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (arr: unknown[]) => Array.isArray(arr) && arr.length > 0,
        message: 'سفارش باید حداقل یک کالا داشته باشد.',
      },
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    shippingFee: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

const Order = mongoose.model('Order', orderSchema);

export default Order;
