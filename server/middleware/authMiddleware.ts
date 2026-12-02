import type { NextFunction, Request, Response } from 'express';
import { isDatabaseConnected } from '../config/database.ts';
import { runtimeStore } from '../data/runtimeStore.ts';
import User from '../models/User.ts';
import { verifyAuthToken } from '../utils/authUtils.ts';

export interface AuthenticatedUser {
  id: string;
  name: string;
  username?: string;
  email?: string;
  phone?: string;
  role: 'user' | 'admin';
  isActive: boolean;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'برای دسترسی به این بخش ابتدا وارد حساب کاربری شوید.',
      });
      return;
    }

    const token = authHeader.slice(7).trim();
    const payload = verifyAuthToken(token);
    if (!payload) {
      res.status(401).json({
        success: false,
        message: 'نشست کاربری معتبر نیست یا منقضی شده است. لطفاً دوباره وارد شوید.',
      });
      return;
    }

    if (isDatabaseConnected()) {
      const dbUser = await User.findById(payload.userId)
        .select('name username email phone role isActive')
        .lean();

      if (!dbUser) {
        res.status(401).json({
          success: false,
          message: 'حساب کاربری یافت نشد.',
        });
        return;
      }

      if (!dbUser.isActive) {
        res.status(403).json({
          success: false,
          message: 'حساب کاربری شما غیرفعال شده است.',
        });
        return;
      }

      req.authUser = {
        id: String(dbUser._id),
        name: dbUser.name,
        username: dbUser.username || undefined,
        email: dbUser.email || undefined,
        phone: dbUser.phone || undefined,
        role: dbUser.role,
        isActive: dbUser.isActive,
      };
      next();
      return;
    }

    const memUser = runtimeStore.users.find((u) => u._id === payload.userId);
    if (!memUser) {
      res.status(401).json({
        success: false,
        message: 'حساب کاربری یافت نشد.',
      });
      return;
    }

    if (!memUser.isActive) {
      res.status(403).json({
        success: false,
        message: 'حساب کاربری شما غیرفعال شده است.',
      });
      return;
    }

    req.authUser = {
      id: memUser._id,
      name: memUser.name,
      username: memUser.username,
      email: memUser.email,
      phone: memUser.phone,
      role: memUser.role,
      isActive: memUser.isActive,
    };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.authUser) {
    res.status(401).json({
      success: false,
      message: 'احراز هویت الزامی است.',
    });
    return;
  }

  if (req.authUser.role !== 'admin') {
    res.status(403).json({
      success: false,
      message: 'دسترسی به این بخش فقط برای مدیر فروشگاه مجاز است.',
    });
    return;
  }

  next();
}
