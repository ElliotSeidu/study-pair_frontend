import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { syncAll, resetStore } from "../lib/store";

const AuthContext = createContext(null);

/** Form-friendly error: `field` says which input to attach the message to. */
export class AuthError extends Error {
  constructor(field, message) {
    super(message);
    this.field = field;
  }
}

const toAuthError = (err) => (err instanceof ApiError ? new AuthError(err.field, err.message) : err);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Restore the session from the HttpOnly cookie (the browser never sees the session id).
  useEffect(() => {
    let alive = true;
    api
      .get("/auth/me/")
      .then((me) => {
        if (!alive) return;
        setUser(me);
        syncAll();
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  // Session expired / revoked on the server: drop local state and go to sign-in.
  useEffect(() => {
    const onUnauthorized = () => {
      resetStore();
      setUser((u) => {
        if (u) navigate("/sign-in", { replace: true });
        return null;
      });
    };
    window.addEventListener("studypair_unauthorized", onUnauthorized);
    return () => window.removeEventListener("studypair_unauthorized", onUnauthorized);
  }, [navigate]);

  const login = async ({ email, password }) => {
    try {
      const me = await api.post("/auth/login/", { email, password });
      resetStore(); // never show a previous account's cached data
      setUser(me);
      syncAll();
      return me;
    } catch (err) {
      throw toAuthError(err);
    }
  };

  const signup = async ({ fullName, email, referenceId, password }) => {
    try {
      const me = await api.post("/auth/signup/", { fullName, email, referenceId, password });
      resetStore();
      setUser(me);
      syncAll();
      return me;
    } catch (err) {
      throw toAuthError(err);
    }
  };

  const updateProfile = async (updates) => {
    const allowed = {};
    for (const k of ["fullName", "phone", "course", "level"]) if (updates[k] !== undefined) allowed[k] = updates[k];
    try {
      const me = await api.patch("/auth/me/", allowed);
      setUser(me);
      return me;
    } catch (err) {
      throw toAuthError(err);
    }
  };

  const logout = useCallback(() => {
    api.post("/auth/logout/").catch(() => {});
    resetStore();
    setUser(null);
    navigate("/sign-in", { replace: true });
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, loading, login, signup, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside an AuthProvider");
  return ctx;
}
