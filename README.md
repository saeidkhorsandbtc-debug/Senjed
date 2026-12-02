# 🌿 عطاری حکیم | فروشگاه آنلاین گیاهان دارویی و مشاور هوشمند

پروژه فول‌استک فروشگاه عطاری آنلاین با **Node.js / Express** و **MongoDB (Mongoose)** در سمت سرور و **React + Vite + Tailwind CSS** در سمت کلاینت، همراه با دستیار هوشمند طب سنتی (**Gemini API**).

---

## 📁 معماری پروژه (یک مخزن واحد یا دو مخزن جدا؟)

این پروژه به شکل **یک مخزن یکپارچه (Single Full-Stack Repository)** طراحی شده است:
- سرور Express (`server.ts`) هم APIهای `/api/products` و `/api/ai/chat` را ارائه می‌دهد و هم فایل‌های بیلدشده فرانت‌اند (`dist/`) را سرو می‌کند.
- **مزایا برای دیپلوی رایگان روی Render:** فقط به **یک سرویس رایگان Web Service** نیاز دارید، هیچ خطای CORS بین دامنه‌های مختلف رخ نمی‌دهد و با یک `git push` کل فرانت‌اند و بک‌اند هم‌زمان آپدیت می‌شوند.

---

## 💻 اجرای پروژه به صورت لوکال

```bash
npm install
```

یک فایل `.env` در ریشه پروژه بسازید (بر اساس `.env.example`):
```env
GEMINI_API_KEY=your_gemini_api_key_here
MONGO_URI=mongodb://127.0.0.1:27017/attari_shop
CLIENT_URL=http://localhost:3000
```

سپس پروژه را اجرا کنید:
```bash
npm run dev
```
سایت و APIها روی آدرس `http://localhost:3000` در دسترس خواهند بود.

---

## 🚀 راهنمای دیپلوی رایگان روی پلتفرم Render

### گام ۱: ساخت دیتابیس رایگان در MongoDB Atlas
1. در سایت [mongodb.com/atlas](https://www.mongodb.com/atlas) یک Cluster رایگان (**M0**) بسازید.
2. در بخش **Database Access** یک کاربر دیتابیس با نام کاربری و رمز عبور ایجاد کنید.
3. در بخش **Network Access** آدرس `0.0.0.0/0` (**Allow Access from Anywhere**) را اضافه کنید تا سرورهای Render بتوانند به دیتابیس وصل شوند.
4. لینک اتصال (`MONGO_URI`) را کپی کرده و نام دیتابیس (مثلاً `attari_shop`) را در آن قرار دهید:
   ```text
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/attari_shop?retryWrites=true&w=majority
   ```
   *(هنگام اولین اتصال موفق، در صورت خالی بودن کالکشن `products`، محصولات اولیه عطاری به‌صورت خودکار در MongoDB ثبت می‌شوند.)*

### گام ۲: دریافت کلید Gemini API
از [Google AI Studio](https://aistudio.google.com/) کلید `GEMINI_API_KEY` خود را دریافت کنید.

### گام ۳: تنظیم سرویس رایگان در Render
1. وارد [render.com](https://render.com) شوید، روی **New + > Web Service** کلیک کنید و مخزن گیت‌هاب پروژه را متصل کنید.
2. مقادیر زیر را وارد کنید:
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`

### گام ۴: تنظیم Environment Variables در Render
در بخش **Environment** متغیرهای زیر را ثبت کنید:

| کلید (Key) | مقدار (Value) | توضیح |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | اجرای Express در حالت پروداکشن و سرو کردن پوشه `dist/` |
| `MONGO_URI` | لینک اتصال MongoDB Atlas | اتصال Mongoose به دیتابیس ابری |
| `GEMINI_API_KEY` | کلید API گوگل | دسترسی سرور به مدل هوش مصنوعی Gemini |
| `CLIENT_URL` | `https://your-app.onrender.com` | آدرس نهایی سایت شما روی Render |
| `SESSION_SECRET` | *(توصیه‌شده)* یک رشته تصادفی طولانی | کلید امضای توکن‌های نشست اعضا |
| `ADMIN_USERNAME` | *(توصیه‌شده)* نام کاربری، ایمیل یا شماره مدیر | حساب مدیر از پیش تعریف‌شده (فقط با ورود همین حساب، پنل مدیریت باز می‌شود) |
| `ADMIN_PASSWORD` | *(توصیه‌شده)* رمز عبور قوی مدیر | رمز عبور جفت‌شده با `ADMIN_USERNAME` |
| `POSTEX_API_KEY` | *(اختیاری)* کلید API پستکس | استعلام زنده هزینه ارسال از `api.postex.ir` (در صورت خالی بودن، تعرفه استاندارد پستکس محاسبه می‌شود) |
| `POSTEX_ORIGIN_CITY_CODE` | `1` *(پیش‌فرض: تهران)* | کد شهر مبدأ انبار فروشگاه در پستکس |
| `PORT` | *(اختیاری)* | Render به‌صورت خودکار پورت را تنظیم می‌کند |

---

## 🔌 مسیرهای API بک‌اند
- `GET /api/health` — بررسی وضعیت سرور و اتصال MongoDB
- `GET /api/products` — دریافت لیست محصولات همراه با گزینه‌های وزنی/واحدی (`unitOptions`)
- `GET /api/products/:id` — دریافت جزئیات یک محصول خاص
- `GET /api/shipping/cities` / `POST /api/shipping/quote` — فهرست شهرهای ایران و محاسبه هزینه ارسال پستکس بر اساس شهر مقصد و وزن مرسوله
- `POST /api/auth/register` / `POST /api/auth/login` / `GET /api/auth/me` — عضویت و ورود اعضا و مدیر
- `POST /api/orders` / `GET /api/orders/my` — ثبت سفارش نیازمند ورود با محاسبه ارسال پستکس و پیگیری وضعیت سفارش‌های کاربر
- `GET/POST/PATCH/DELETE /api/admin/*` — مدیریت محصولات، اوزان و قیمت‌ها، کاربران و وضعیت سفارش‌ها (فقط برای مدیر)
- `POST /api/ai/chat` — ارسال پیام به مشاور هوشمند عطاری (`{"message": "..."}`)
