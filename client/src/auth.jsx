import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, clearSession, getSavedUser, getToken, saveSession } from "./api";

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSavedUser);
  const [ready, setReady] = useState(!getToken());

  useEffect(() => {
    const out = () => { clearSession(); setUser(null); };
    window.addEventListener("vq-logout", out);
    return () => window.removeEventListener("vq-logout", out);
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    api("/me").then((u) => { saveSession(getToken(), u); setUser(u); }).catch(() => {}).finally(() => setReady(true));
  }, []);

  const login = useCallback((token, u) => { saveSession(token, u); setUser(u); }, []);
  const update = useCallback((u) => { saveSession(getToken(), u); setUser(u); }, []);
  const logout = useCallback(() => { clearSession(); setUser(null); }, []);

  return <Ctx.Provider value={{ user, ready, login, update, logout }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
