import type { Request, Response } from "express";
import {
  registerSchema,
  loginSchema,
  googleSchema,
} from "./auth.validation.js";
import * as authService from "./auth.service.js";
import { AppError } from "../../utils/appError.js";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/v1/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function sendSession(
  res: Response,
  session: Awaited<ReturnType<typeof authService.login>>
) {
  const { refreshToken, ...data } = session;

  res.cookie("refreshToken", refreshToken, cookieOptions);

  return res.status(200).json({
    success: true,
    message: "Authentication successful.",
    data,
  });
}

export async function register(req: Request, res: Response) {
  const parsed = registerSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(400, "Invalid registration data.");
  }

  const session = await authService.register(parsed.data);
  return sendSession(res, session);
}

export async function login(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(400, "Invalid login data.");
  }

  const session = await authService.login(
    parsed.data.email,
    parsed.data.password
  );

  return sendSession(res, session);
}

export async function googleLogin(req: Request, res: Response) {
  const parsed = googleSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(400, "Google credential is required.");
  }

  const session = await authService.googleLogin(
    parsed.data.credential
  );

  return sendSession(res, session);
}

export async function refresh(req: Request, res: Response) {
  const refreshToken = req.cookies?.refreshToken;

  if (!refreshToken) {
    throw new AppError(401, "Refresh token is required.");
  }

  const session = await authService.refreshSession(refreshToken);

  return sendSession(res, session);
}

export async function logout(req: Request, res: Response) {
  if (req.user) {
    await authService.logout(req.user.id);
  }

  res.clearCookie("refreshToken", cookieOptions);

  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
}

export async function me(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError(401, "Authentication required.");
  }

  return res.status(200).json({
    success: true,
    message: "User profile fetched successfully.",
    data: req.user,
  });
}
