import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { isDatabaseConnected } from '../config/database.ts';
import { runtimeStore } from '../data/runtimeStore.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import AdminConfig from '../models/AdminConfig.ts';
import User from '../models/User.ts';
import {
  hashPassword,
  normalizeDigits,
  parseIdentifier,
  parseLoginIdentifier,
  safeCompareStrings,
  signAuthToken,
  verifyPassword,
} from '../utils/authUtils.ts';

function sanitizeUserResponse(user: {
  _id: unknown;
  name: string;
  username?: string | null;
  email?: string | null;
  phone?: string | null;
  role: 'user' | 'admin';
  isActive: boolean;
}) {
  return {
    id: String(user._id),
    name: user.name,
    username: user.username || undefined,
    email: user.email || undefined,
    phone: user.phone || undefined,
    role: user.role,
    isActive: user.isActive,
  };
}

function getConfiguredAdminCredentials(): {
  username: string;
  password: string;
} | null {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!username || !password) return null;
  return {
    username: normalizeDigits(username).toLowerCase(),
    password,
  };
}

function normalizeIdentifierForCompare(raw: string): string {
  const parsed = parseLoginIdentifier(raw);
  if (parsed.valid) return parsed.value;
  return normalizeDigits(raw.trim()).toLowerCase();
}

export async function registerUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawName = req.body?.name;
    const rawIdentifier = req.body?.identifier;
    const rawPassword = req.body?.password;

    if (typeof rawName !== 'string' || rawName.trim().length < 2) {
      res.status(400).json({
        success: false,
        message: 'لطفاً نام و نام خانوادگی معتبر (حداقل ۲ حرف) وارد کنید.',
      });
      return;
    }

    const parsed = parseIdentifier(rawIdentifier);
    if (!parsed.valid) {
      res.status(400).json({ success: false, message: parsed.error });
      return;
    }

    if (typeof rawPassword !== 'string' || rawPassword.length < 6) {
      res.status(400).json({
        success: false,
        message: 'رمز عبور باید حداقل ۶ کاراکتر باشد.',
      });
      return;
    }

    const configuredAdmin = getConfiguredAdminCredentials();
    const submittedValue =
      parsed.type === 'email' ? parsed.email : parsed.phone;
    if (
      configuredAdmin &&
      normalizeIdentifierForCompare(configuredAdmin.username) === submittedValue
    ) {
      res.status(409).json({
        success: false,
        message: 'این شناسه قبلاً ثبت شده است. لطفاً از بخش ورود اقدام کنید.',
      });
      return;
    }

    const name = rawName.trim();
    const passwordHash = hashPassword(rawPassword);

    if (isDatabaseConnected()) {
      const duplicateQuery =
        parsed.type === 'email'
          ? { email: parsed.email }
          : { phone: parsed.phone };

      const existing = await User.findOne(duplicateQuery).lean();
      if (existing) {
        res.status(409).json({
          success: false,
          message: 'حساب کاربری با این ایمیل یا شماره تلفن قبلاً ثبت شده است.',
        });
        return;
      }

      const created = await User.create({
        name,
        email: parsed.type === 'email' ? parsed.email : undefined,
        phone: parsed.type === 'phone' ? parsed.phone : undefined,
        passwordHash,
        role: 'user',
        isActive: true,
      });

      const user = sanitizeUserResponse(created);
      const token = signAuthToken({ userId: user.id, role: user.role });

      res.status(201).json({
        success: true,
        token,
        user,
      });
      return;
    }

    const duplicate = runtimeStore.users.find((u) =>
      parsed.type === 'email'
        ? u.email === parsed.email
        : u.phone === parsed.phone
    );
    if (duplicate) {
      res.status(409).json({
        success: false,
        message: 'حساب کاربری با این ایمیل یا شماره تلفن قبلاً ثبت شده است.',
      });
      return;
    }

    const newUser = {
      _id: `usr-${crypto.randomUUID()}`,
      name,
      email: parsed.type === 'email' ? parsed.email : undefined,
      phone: parsed.type === 'phone' ? parsed.phone : undefined,
      passwordHash,
      role: 'user' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    runtimeStore.users.push(newUser);

    const user = sanitizeUserResponse(newUser);
    const token = signAuthToken({ userId: user.id, role: user.role });

    res.status(201).json({
      success: true,
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
}

export async function loginUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = parseLoginIdentifier(req.body?.identifier);
    const rawPassword = req.body?.password;

    if (!parsed.valid) {
      res.status(400).json({ success: false, message: parsed.error });
      return;
    }

    if (typeof rawPassword !== 'string' || !rawPassword) {
      res.status(400).json({
        success: false,
        message: 'لطفاً رمز عبور خود را وارد کنید.',
      });
      return;
    }

    // ۱. بررسی ورود مدیر با نام کاربری و رمز عبور از پیش ذخیره‌شده در متغیرهای محیطی سرور
    const configuredAdmin = getConfiguredAdminCredentials();
    if (configuredAdmin) {
      const configuredNorm = normalizeIdentifierForCompare(
        configuredAdmin.username
      );
      if (safeCompareStrings(parsed.value, configuredNorm)) {
        if (!safeCompareStrings(rawPassword, configuredAdmin.password)) {
          res.status(401).json({
            success: false,
            message: 'نام کاربری/ایمیل/شماره تلفن یا رمز عبور اشتباه است.',
          });
          return;
        }

        const adminLookup =
          parsed.type === 'email'
            ? { email: parsed.value }
            : parsed.type === 'phone'
              ? { phone: parsed.value }
              : { username: parsed.value };

        if (isDatabaseConnected()) {
          let dbAdmin = await User.findOne(adminLookup);
          if (!dbAdmin) {
            dbAdmin = await User.create({
              name: 'مدیر عطاری حکیم',
              username: parsed.type === 'username' ? parsed.value : undefined,
              email: parsed.type === 'email' ? parsed.value : undefined,
              phone: parsed.type === 'phone' ? parsed.value : undefined,
              passwordHash: hashPassword(configuredAdmin.password),
              role: 'admin',
              isActive: true,
            });
          } else if (dbAdmin.role !== 'admin' || !dbAdmin.isActive) {
            dbAdmin.role = 'admin';
            dbAdmin.isActive = true;
            await dbAdmin.save();
          }

          const user = sanitizeUserResponse(dbAdmin);
          const token = signAuthToken({ userId: user.id, role: 'admin' });
          res.status(200).json({ success: true, token, user });
          return;
        }

        let memAdmin = runtimeStore.users.find((u) =>
          parsed.type === 'email'
            ? u.email === parsed.value
            : parsed.type === 'phone'
              ? u.phone === parsed.value
              : u.username === parsed.value
        );

        if (!memAdmin) {
          memAdmin = {
            _id: `usr-admin-${crypto.randomUUID().slice(0, 8)}`,
            name: 'مدیر عطاری حکیم',
            username: parsed.type === 'username' ? parsed.value : undefined,
            email: parsed.type === 'email' ? parsed.value : undefined,
            phone: parsed.type === 'phone' ? parsed.value : undefined,
            passwordHash: hashPassword(configuredAdmin.password),
            role: 'admin',
            isActive: true,
            createdAt: new Date().toISOString(),
          };
          runtimeStore.users.push(memAdmin);
        } else {
          memAdmin.role = 'admin';
          memAdmin.isActive = true;
        }

        const user = sanitizeUserResponse(memAdmin);
        const token = signAuthToken({ userId: user.id, role: 'admin' });
        res.status(200).json({ success: true, token, user });
        return;
      }
    }

    // ۲. ورود کاربران ثبت‌نام‌شده (یا مدیر اولیه ثبت‌شده در دیتابیس)
    if (isDatabaseConnected()) {
      const lookup =
        parsed.type === 'email'
          ? { email: parsed.value }
          : parsed.type === 'phone'
            ? { phone: parsed.value }
            : { username: parsed.value };

      const dbUser = await User.findOne(lookup).lean();
      if (!dbUser || !verifyPassword(rawPassword, dbUser.passwordHash)) {
        res.status(401).json({
          success: false,
          message: 'نام کاربری/ایمیل/شماره تلفن یا رمز عبور اشتباه است.',
        });
        return;
      }

      if (!dbUser.isActive) {
        res.status(403).json({
          success: false,
          message: 'حساب کاربری شما مسدود یا غیرفعال شده است.',
        });
        return;
      }

      const user = sanitizeUserResponse(dbUser);
      const token = signAuthToken({ userId: user.id, role: user.role });

      res.status(200).json({
        success: true,
        token,
        user,
      });
      return;
    }

    const memUser = runtimeStore.users.find((u) =>
      parsed.type === 'email'
        ? u.email === parsed.value
        : parsed.type === 'phone'
          ? u.phone === parsed.value
          : u.username === parsed.value
    );

    if (!memUser || !verifyPassword(rawPassword, memUser.passwordHash)) {
      res.status(401).json({
        success: false,
        message: 'نام کاربری/ایمیل/شماره تلفن یا رمز عبور اشتباه است.',
      });
      return;
    }

    if (!memUser.isActive) {
      res.status(403).json({
        success: false,
        message: 'حساب کاربری شما مسدود یا غیرفعال شده است.',
      });
      return;
    }

    const user = sanitizeUserResponse(memUser);
    const token = signAuthToken({ userId: user.id, role: user.role });

    res.status(200).json({
      success: true,
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
}

export function getMe(req: AuthenticatedRequest, res: Response): void {
  if (!req.authUser) {
    res.status(401).json({ success: false, message: 'احراز هویت نامعتبر است.' });
    return;
  }
  res.status(200).json({
    success: true,
    user: req.authUser,
  });
}

async function hasExistingAdmin(): Promise<{
  envConfigured: boolean;
  adminClaimed: boolean;
}> {
  const envConfigured = Boolean(getConfiguredAdminCredentials());

  if (isDatabaseConnected()) {
    const [configDoc, adminUserCount] = await Promise.all([
      AdminConfig.findOne({ key: 'bootstrap' }).lean(),
      User.countDocuments({ role: 'admin' }),
    ]);
    return {
      envConfigured,
      adminClaimed: Boolean(configDoc) || adminUserCount > 0,
    };
  }

  const adminUserExists = runtimeStore.users.some((u) => u.role === 'admin');
  return {
    envConfigured,
    adminClaimed: runtimeStore.adminBootstrap.claimed || adminUserExists,
  };
}

export async function getAdminStatus(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const status = await hasExistingAdmin();
    res.status(200).json({
      success: true,
      ...status,
    });
  } catch (error) {
    next(error);
  }
}

// راه‌اندازی یک‌باره حساب مدیر صرفاً زمانی که ADMIN_USERNAME/ADMIN_PASSWORD هنوز در محیط تنظیم نشده و هیچ مدیری ثبت نشده باشد
export async function setupInitialAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const status = await hasExistingAdmin();
    if (status.envConfigured || status.adminClaimed) {
      res.status(403).json({
        success: false,
        message: 'حساب مدیر قبلاً تنظیم شده است. لطفاً با نام کاربری و رمز مدیر وارد شوید.',
      });
      return;
    }

    const rawName = req.body?.name;
    const rawIdentifier = req.body?.identifier;
    const rawPassword = req.body?.password;

    const parsed = parseLoginIdentifier(rawIdentifier);
    if (!parsed.valid) {
      res.status(400).json({ success: false, message: parsed.error });
      return;
    }

    if (typeof rawPassword !== 'string' || rawPassword.length < 6) {
      res.status(400).json({
        success: false,
        message: 'رمز عبور مدیر باید حداقل ۶ کاراکتر باشد.',
      });
      return;
    }

    const adminName =
      typeof rawName === 'string' && rawName.trim().length >= 2
        ? rawName.trim()
        : 'مدیر عطاری حکیم';
    const passwordHash = hashPassword(rawPassword);

    if (isDatabaseConnected()) {
      const existingConfig = await AdminConfig.findOne({ key: 'bootstrap' }).lean();
      if (existingConfig) {
        res.status(403).json({
          success: false,
          message: 'حساب مدیر قبلاً ثبت شده است.',
        });
        return;
      }

      const lookup =
        parsed.type === 'email'
          ? { email: parsed.value }
          : parsed.type === 'phone'
            ? { phone: parsed.value }
            : { username: parsed.value };
      const duplicate = await User.findOne(lookup).lean();
      if (duplicate) {
        res.status(409).json({
          success: false,
          message: 'این شناسه قبلاً توسط کاربری ثبت شده است.',
        });
        return;
      }

      await AdminConfig.create({ key: 'bootstrap', passcodeHash: passwordHash });

      const created = await User.create({
        name: adminName,
        username: parsed.type === 'username' ? parsed.value : undefined,
        email: parsed.type === 'email' ? parsed.value : undefined,
        phone: parsed.type === 'phone' ? parsed.value : undefined,
        passwordHash,
        role: 'admin',
        isActive: true,
      });

      const user = sanitizeUserResponse(created);
      const token = signAuthToken({ userId: user.id, role: 'admin' });
      res.status(201).json({ success: true, token, user });
      return;
    }

    const duplicate = runtimeStore.users.find((u) =>
      parsed.type === 'email'
        ? u.email === parsed.value
        : parsed.type === 'phone'
          ? u.phone === parsed.value
          : u.username === parsed.value
    );
    if (duplicate) {
      res.status(409).json({
        success: false,
        message: 'این شناسه قبلاً ثبت شده است.',
      });
      return;
    }

    runtimeStore.adminBootstrap.claimed = true;
    runtimeStore.adminBootstrap.passcodeHash = passwordHash;

    const newAdmin = {
      _id: `usr-admin-${crypto.randomUUID().slice(0, 8)}`,
      name: adminName,
      username: parsed.type === 'username' ? parsed.value : undefined,
      email: parsed.type === 'email' ? parsed.value : undefined,
      phone: parsed.type === 'phone' ? parsed.value : undefined,
      passwordHash,
      role: 'admin' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    runtimeStore.users.push(newAdmin);

    const user = sanitizeUserResponse(newAdmin);
    const token = signAuthToken({ userId: user.id, role: 'admin' });
    res.status(201).json({ success: true, token, user });
  } catch (error) {
    next(error);
  }
}
