import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { api } from "../utils/api";

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem("userInfo");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredUser());
  const [targetLanguage, setTargetLanguageState] = useState(() => {
    const storedUser = readStoredUser();
    return storedUser?.targetLanguage || localStorage.getItem("targetLanguage") || "Spanish";
  });

  const persistUser = useCallback((userData) => {
    if (userData) {
      localStorage.setItem("userInfo", JSON.stringify(userData));
      if (userData.targetLanguage) {
        localStorage.setItem("targetLanguage", userData.targetLanguage);
        setTargetLanguageState(userData.targetLanguage);
      }
      setUser(userData);
    } else {
      localStorage.removeItem("userInfo");
      setUser(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const current = readStoredUser();
    if (!current?.token) return null;
    try {
      const res = await api.get("/api/auth/profile");
      if (res.data?.success && res.data.data) {
        const merged = { ...current, ...res.data.data };
        persistUser(merged);
        return merged;
      }
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        persistUser(null);
      }
    }
    return null;
  }, [persistUser]);

  useEffect(() => {
    if (user?.token) {
      refreshProfile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(
    async (email, password) => {
      const res = await api.post("/api/auth/login", { email, password });
      if (res.data?.success && res.data.data) {
        persistUser(res.data.data);
        return res.data.data;
      }
      throw new Error(res.data?.message || "Log in failed.");
    },
    [persistUser]
  );

  const register = useCallback(
    async (payload) => {
      const res = await api.post("/api/auth/register", payload);
      if (res.data?.success && res.data.data) {
        persistUser(res.data.data);
        return res.data.data;
      }
      throw new Error(res.data?.message || "Sign up failed.");
    },
    [persistUser]
  );

  const updateProfile = useCallback(
    async (updates) => {
      const current = readStoredUser();
      const res = await api.put("/api/auth/profile", updates);
      if (res.data?.success && res.data.data) {
        const merged = { ...current, ...res.data.data };
        persistUser(merged);
        return merged;
      }
      throw new Error(res.data?.message || "Profile update failed.");
    },
    [persistUser]
  );

  const setTargetLanguage = useCallback(
    async (nextLang) => {
      setTargetLanguageState(nextLang);
      localStorage.setItem("targetLanguage", nextLang);
      const current = readStoredUser();
      if (current?.token) {
        const optimistic = { ...current, targetLanguage: nextLang };
        localStorage.setItem("userInfo", JSON.stringify(optimistic));
        setUser(optimistic);
        try {
          await api.put("/api/auth/profile", { targetLanguage: nextLang });
        } catch {
          // Non-fatal: local choice stays active until next profile sync
        }
      }
    },
    []
  );

  const syncStats = useCallback((partial) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...partial };
      localStorage.setItem("userInfo", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const logout = useCallback(() => {
    persistUser(null);
  }, [persistUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token: user?.token || null,
        isAuthenticated: Boolean(user?.token),
        targetLanguage,
        setTargetLanguage,
        login,
        register,
        updateProfile,
        refreshProfile,
        syncStats,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
