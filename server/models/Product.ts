import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'نام محصول الزامی است.'],
      trim: true,
      maxlength: [120, 'نام محصول نباید بیشتر از ۱۲۰ کاراکتر باشد.'],
    },
    description: {
      type: String,
      required: [true, 'توضیحات محصول الزامی است.'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'قیمت محصول الزامی است.'],
      min: [0, 'قیمت نمی‌تواند منفی باشد.'],
    },
    image: {
      type: String,
      trim: true,
      default: '',
    },
    botanicalKey: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      required: [true, 'دسته‌بندی محصول الزامی است.'],
      trim: true,
      enum: {
        values: [
          'گیاهان دارویی',
          'دمنوش‌ها',
          'عرقیات گیاهی',
          'ادویه‌جات',
          'روغن‌های گیاهی',
          'سایر',
        ],
        message: 'دسته‌بندی انتخاب‌شده معتبر نیست.',
      },
    },
    temperament: {
      type: String,
      required: [true, 'تعیین طبع گیاه الزامی است.'],
      trim: true,
      enum: {
        values: [
          'گرم',
          'سرد',
          'گرم و خشک',
          'گرم و تر',
          'سرد و خشک',
          'سرد و تر',
          'معتدل',
        ],
        message: 'طبع واردشده معتبر نیست.',
      },
    },
    benefits: {
      type: [String],
      default: [],
      validate: {
        validator: (arr: string[]) => Array.isArray(arr) && arr.length > 0,
        message: 'حداقل یک خاصیت درمانی برای محصول وارد کنید.',
      },
    },
    stock: {
      type: Number,
      required: [true, 'تعداد موجودی الزامی است.'],
      min: [0, 'موجودی نمی‌تواند کمتر از صفر باشد.'],
      default: 0,
    },
    unitType: {
      type: String,
      trim: true,
      default: 'گرم',
    },
    unitOptions: {
      type: [
        {
          label: { type: String, required: true, trim: true },
          amount: { type: Number, required: true, min: 0.01 },
          unit: { type: String, required: true, trim: true },
          weightGrams: { type: Number, required: true, min: 1 },
          price: { type: Number, required: true, min: 0 },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ category: 1, temperament: 1 });

const Product = mongoose.model('Product', productSchema);

export default Product;
