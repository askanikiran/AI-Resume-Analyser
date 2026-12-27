import api from "./api";

import type {
  User,
  LoginData,
  RegisterData,
  MessageResponse,
  UserResponse,
} from "../types/auth";

function normalizeUser(
  data: UserResponse["user"]
): User {
  const id = data.id ?? data._id;

  if (!id) {
    throw new Error("Invalid user response.");
  }

  return {
    id,
    name: data.name,
    email: data.email,
    emailVerified: data.emailVerified,
    targetRole: data.targetRole,
    role: data.role,
    preferences: data.preferences,
    onboardingCompleted: data.onboardingCompleted,
  };
}

async function register(
  data: RegisterData
): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>(
    "/auth/register",
    data
  );

  return response.data;
}

async function login(
  data: LoginData
): Promise<User> {
  const response = await api.post<UserResponse>(
    "/auth/login",
    data
  );

  return normalizeUser(response.data.user);
}

async function getCurrentUser(): Promise<User> {
  const response = await api.get<UserResponse>(
    "/auth/me"
  );

  return normalizeUser(response.data.user);
}

async function logout(): Promise<void> {
  await api.post("/auth/logout", {});
}

async function verifyEmail(
  token: string
): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>(
    "/auth/verify-email",
    { token }
  );

  return response.data;
}

async function resendVerification(
  email: string
): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>(
    "/auth/resend-verification",
    { email }
  );

  return response.data;
}

async function forgotPassword(
  email: string
): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>(
    "/auth/forgot-password",
    { email }
  );

  return response.data;
}

async function resetPassword(
  token: string,
  password: string
): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>(
    "/auth/reset-password",
    { token, password }
  );

  return response.data;
}

export {
  register,
  login,
  getCurrentUser,
  logout,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
};