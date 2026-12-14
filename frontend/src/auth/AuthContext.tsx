import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ApiErrorPayload, TokenPair } from "../types";

const API_URL = import.meta.env.VITE_API_URL ?? "";
const REFRESH_KEY = "ritmo.refreshToken";
const EMAIL_KEY = "ritmo.email";

interface AuthContextValue {
  email: string | null;
  ready: boolean;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  request<T>(path: string, init?: RequestInit): Promise<T>;
}

class RequestError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const body = (await response.json().catch(() => ({}))) as ApiErrorPayload;
  if (!response.ok) {
    throw new RequestError(
      body.error?.message ?? "Não foi possível concluir a solicitação.",
      response.status,
      body.error?.code,
    );
  }
  return body as T;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null>(() =>
    sessionStorage.getItem(EMAIL_KEY),
  );
  const [ready, setReady] = useState(false);
  const accessToken = useRef<string | null>(null);
  const refreshToken = useRef<string | null>(
    sessionStorage.getItem(REFRESH_KEY),
  );
  const refreshPromise = useRef<Promise<void> | null>(null);

  const saveTokens = useCallback((tokens: TokenPair, userEmail?: string) => {
    accessToken.current = tokens.accessToken;
    refreshToken.current = tokens.refreshToken;
    sessionStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    if (userEmail) {
      sessionStorage.setItem(EMAIL_KEY, userEmail);
      setEmail(userEmail);
    }
  }, []);

  const clearSession = useCallback(() => {
    accessToken.current = null;
    refreshToken.current = null;
    sessionStorage.removeItem(REFRESH_KEY);
    sessionStorage.removeItem(EMAIL_KEY);
    setEmail(null);
  }, []);

  const renewSession = useCallback(() => {
    if (refreshPromise.current) return refreshPromise.current;
    const token = refreshToken.current;
    if (!token)
      return Promise.reject(new Error("Sessão expirada. Entre novamente."));
    refreshPromise.current = (async () => {
      try {
        const response = await fetch(`${API_URL}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: token }),
        });
        const tokens = await parseResponse<TokenPair>(response);
        saveTokens(tokens);
      } catch (error) {
        clearSession();
        throw error;
      } finally {
        refreshPromise.current = null;
      }
    })();
    return refreshPromise.current;
  }, [clearSession, saveTokens]);

  useEffect(() => {
    let active = true;
    if (refreshToken.current) {
      renewSession()
        .catch(() => undefined)
        .finally(() => {
          if (active) setReady(true);
        });
    } else {
      setReady(true);
    }
    return () => {
      active = false;
    };
  }, [renewSession]);

  const signIn = useCallback(
    async (userEmail: string, password: string) => {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, password }),
      });
      const tokens = await parseResponse<TokenPair>(response);
      saveTokens(tokens, userEmail);
    },
    [saveTokens],
  );

  const signUp = useCallback(
    async (userEmail: string, password: string) => {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, password }),
      });
      await parseResponse(response);
      await signIn(userEmail, password);
    },
    [signIn],
  );

  const signOut = useCallback(async () => {
    try {
      if (accessToken.current) {
        await fetch(`${API_URL}/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken.current}` },
        });
      }
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const request = useCallback(
    async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
      const send = () =>
        fetch(`${API_URL}${path}`, {
          ...init,
          headers: {
            "Content-Type": "application/json",
            ...(accessToken.current
              ? { Authorization: `Bearer ${accessToken.current}` }
              : {}),
            ...init.headers,
          },
        });
      let response = await send();
      if (response.status === 401 && refreshToken.current) {
        await renewSession();
        response = await send();
      }
      return parseResponse<T>(response);
    },
    [renewSession],
  );

  const value = useMemo(
    () => ({ email, ready, signIn, signUp, signOut, request }),
    [email, ready, signIn, signUp, signOut, request],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
