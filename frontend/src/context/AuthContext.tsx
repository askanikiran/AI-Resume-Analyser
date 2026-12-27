import {
    useEffect,
    useState
} from "react";
import type { AuthContextValue } from "./authContextValue";

import axios from "axios";
import type { ReactNode } from "react";

import { getApiError } from "../services/api";
import * as authService from "../services/authService";

import type {
    LoginData,
    MessageResponse,
    RegisterData,
    User,
} from "../types/auth";

import { AuthContext } from "./authContextValue";

interface AuthProviderProps {
    children: ReactNode;
}

function AuthProvider({
    children,
}: AuthProviderProps) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    const [sessionError, setSessionError] =
        useState<string | null>(null);

    async function refreshSession(): Promise<void> {
        setLoading(true);
        setSessionError(null);

        try {
            const currentUser =
                await authService.getCurrentUser();

            setUser(currentUser);
        } catch (error) {
            setUser(null);

            if (
                !axios.isAxiosError(error) ||
                error.response?.status !== 401
            ) {
                setSessionError(getApiError(error));
            }
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        let active = true;
        void authService.getCurrentUser()
            .then((currentUser) => { if (active) setUser(currentUser); })
            .catch((error: unknown) => {
                if (active && (!axios.isAxiosError(error) || error.response?.status !== 401)) setSessionError(getApiError(error));
            }).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, []);
    async function login(
        data: LoginData
    ): Promise<void> {
        const currentUser = await authService.login(data);

        setUser(currentUser);
        setSessionError(null);
    }

    async function register(
        data: RegisterData
    ): Promise<MessageResponse> {
        return authService.register(data);
    }

    async function logout(): Promise<void> {
        await authService.logout();

        setUser(null);
        setSessionError(null);
    }

    const value: AuthContextValue = {
        user,
        loading,
        sessionError,
        isAuthenticated: user !== null,
        login,
        register,
        logout,
        refreshSession,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export { AuthProvider };
