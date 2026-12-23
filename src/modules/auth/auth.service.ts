import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import type { User } from "@prisma/client";
import prisma from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../../utils/jwt.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const publicUser = (user: User) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
  role: user.role,
});

async function createSession(user: User) {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user.id);

  const refreshTokenHash = await bcrypt.hash(refreshToken, 10);

  await prisma.user.update({
    where: { id: user.id },
    data: { refreshTokenHash },
  });

  return {
    user: publicUser(user),
    accessToken,
    refreshToken,
  };
}

export async function register(data: {
  name: string;
  email: string;
  password: string;
}) {
  const existingUser = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (existingUser) {
    throw new AppError(409, "Email is already registered.");
  }

  const hashedPassword = await bcrypt.hash(data.password, 12);

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      password: hashedPassword,
      role: "STUDENT",
    },
  });

  return createSession(user);
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !user.password) {
    throw new AppError(401, "Invalid email or password.");
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordValid) {
    throw new AppError(401, "Invalid email or password.");
  }

  if (user.isBlocked) {
    throw new AppError(403, "Your account has been blocked.");
  }

  return createSession(user);
}


export async function googleLogin(credential: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    throw new AppError(500, "Google OAuth is not configured.");
  }

  const ticket = await googleClient.verifyIdToken({
    idToken: credential,
    audience: clientId,
  });

  const payload = ticket.getPayload();

  if (
    !payload?.sub ||
    !payload.email ||
    payload.email_verified !== true
  ) {
    throw new AppError(401, "Invalid Google account.");
  }

  const email = payload.email.toLowerCase();

  let user = await prisma.user.findUnique({
    where: { email },
  });

  if (user) {
    if (user.googleId && user.googleId !== payload.sub) {
      throw new AppError(409, "Google account mismatch.");
    }

    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        googleId: payload.sub,
        ...(payload.picture ? { avatar: payload.picture } : {}),
      },
    });
  } else {
    user = await prisma.user.create({
      data: {
        name: payload.name || payload.given_name || email.split("@")[0] || "Student",
        email,
        googleId: payload.sub,
        avatar: payload.picture ?? null,
        role: "STUDENT",
      },
    });
  }

  if (user.isBlocked) {
    throw new AppError(403, "Your account has been blocked.");
  }

  return createSession(user);
}


export async function refreshSession(refreshToken: string) {
  let decoded;

  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError(401, "Invalid or expired refresh token.");
  }

  if (
    decoded.type !== "refresh" ||
    typeof decoded.sub !== "string"
  ) {
    throw new AppError(401, "Invalid refresh token.");
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
  });

  if (
    !user ||
    user.isBlocked ||
    !user.refreshTokenHash
  ) {
    throw new AppError(401, "Session expired. Please login again.");
  }

  const isValid = await bcrypt.compare(
    refreshToken,
    user.refreshTokenHash
  );

  if (!isValid) {
    throw new AppError(401, "Invalid refresh token.");
  }

  return createSession(user);
}

export async function logout(userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { refreshTokenHash: null },
  });
}
