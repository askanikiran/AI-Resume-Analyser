import { createContext, useContext } from "react";
import type { User, LoginData, RegisterData, MessageResponse } from "../types/auth";
interface AuthContextValue { user: User | null; loading: boolean; sessionError: string | null; isAuthenticated: boolean; login: (data: LoginData) => Promise<void>; register: (data: RegisterData) => Promise<MessageResponse>; logout: () => Promise<void>; refreshSession: () => Promise<void>; }
const AuthContext = createContext<AuthContextValue | null>(null);
function useAuth(): AuthContextValue { const context = useContext(AuthContext); if (!context) throw new Error("useAuth must be used inside AuthProvider."); return context; }
export { AuthContext, useAuth };
export type { AuthContextValue };