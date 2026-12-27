interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  targetRole?: string;
  role?: "user" | "admin";
  onboardingCompleted?: boolean;
  preferences?: {
    theme: "light" | "dark" | "system";
    animations: boolean;
    autosave: boolean;
  };
}

interface LoginData {
  email: string;
  password: string;
}

interface RegisterData extends LoginData {
  name: string;
}

interface MessageResponse {
  success: boolean;
  message?: string;
}

interface UserResponse extends MessageResponse {
  user: Omit<User, "id"> & {
    id?: string;
    _id?: string;
  };
}

export type {
  User,
  LoginData,
  RegisterData,
  MessageResponse,
  UserResponse,
};