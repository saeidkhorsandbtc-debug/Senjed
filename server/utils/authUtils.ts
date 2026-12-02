import crypto from 'node:crypto';

const IN_MEMORY_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || IN_MEMORY_SESSION_SECRET;
}

export function normalizeDigits(value: string): string {
  const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  return value
    .replace(/[۰-۹]/g, (d) => String(persianDigits.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)));
}

export function parseIdentifier(
  raw: unknown
):
  | { valid: true; type: 'email'; email: string }
  | { valid: true; type: 'phone'; phone: string }
  | { valid: false; error: string } {
  if (typeof raw !== 'string' || !raw.trim()) {
    return {
      valid: false,
      error: 'لطفاً ایمیل یا شماره تلفن معتبر وارد کنید.',
    };
  }

  const trimmed = normalizeDigits(raw.trim());

  if (trimmed.includes('@')) {
    const email = trimmed.toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(email) || email.length > 160) {
      return { valid: false, error: 'فرمت ایمیل واردشده معتبر نیست.' };
    }
    return { valid: true, type: 'email', email };
  }

  const compactPhone = trimmed.replace(/[\s\-()]/g, '');
  let normalizedPhone = compactPhone;
  if (normalizedPhone.startsWith('+98')) {
    normalizedPhone = `0${normalizedPhone.slice(3)}`;
  } else if (normalizedPhone.startsWith('0098')) {
    normalizedPhone = `0${normalizedPhone.slice(4)}`;
  }

  if (!/^(09\d{9}|\+?\d{10,15})$/.test(normalizedPhone)) {
    return {
      valid: false,
      error: 'شماره تلفن معتبر نیست (مثال: 09123456789) یا ایمیل وارد کنید.',
    };
  }

  return { valid: true, type: 'phone', phone: normalizedPhone };
}

export function parseLoginIdentifier(
  raw: unknown
):
  | { valid: true; type: 'email'; value: string }
  | { valid: true; type: 'phone'; value: string }
  | { valid: true; type: 'username'; value: string }
  | { valid: false; error: string } {
  if (typeof raw !== 'string' || !raw.trim()) {
    return {
      valid: false,
      error: 'لطفاً نام کاربری، ایمیل یا شماره تلفن معتبر وارد کنید.',
    };
  }

  const parsed = parseIdentifier(raw);
  if (parsed.valid) {
    return parsed.type === 'email'
      ? { valid: true, type: 'email', value: parsed.email }
      : { valid: true, type: 'phone', value: parsed.phone };
  }

  const username = normalizeDigits(raw.trim()).toLowerCase();
  if (/^[a-z0-9._-]{3,50}$/.test(username)) {
    return { valid: true, type: 'username', value: username };
  }

  return {
    valid: false,
    error: 'نام کاربری، ایمیل یا شماره تلفن واردشده معتبر نیست.',
  };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  const actualBuffer = crypto.scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expectedHex, 'hex');

  if (actualBuffer.length !== expectedBuffer.length) return false;
  return crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

export function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export interface AuthTokenPayload {
  userId: string;
  role: 'user' | 'admin';
  exp: number;
}

export function signAuthToken(payload: {
  userId: string;
  role: 'user' | 'admin';
}): string {
  const header = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' })
  ).toString('base64url');

  const body: AuthTokenPayload = {
    userId: payload.userId,
    role: payload.role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };

  const encodedBody = Buffer.from(JSON.stringify(body)).toString('base64url');
  const data = `${header}.${encodedBody}`;
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');

  return `${data}.${sig}`;
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, encodedBody, sig] = parts;
  if (!header || !encodedBody || !sig) return null;

  const data = `${header}.${encodedBody}`;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');

  if (!safeCompareStrings(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedBody, 'base64url').toString('utf8')
    ) as AuthTokenPayload;

    if (
      !parsed ||
      typeof parsed.userId !== 'string' ||
      (parsed.role !== 'user' && parsed.role !== 'admin') ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Date.now()
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function calculateOrderAmounts(
  lineItems: Array<{ price: number; quantity: number }>
): { subtotal: number; shippingFee: number; totalAmount: number } {
  const subtotal = lineItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const shippingFee = subtotal === 0 || subtotal >= 350000 ? 0 : 45000;
  return {
    subtotal,
    shippingFee,
    totalAmount: subtotal + shippingFee,
  };
}
