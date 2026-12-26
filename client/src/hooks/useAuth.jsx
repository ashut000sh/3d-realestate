// Who is logged in, for every page. Owner: M2.
//
//   const { user, ready, login, logout, finishSignup, finishReset, updateUser } = useAuth();
//
// user  = the User object (docs/API.md) or null when logged out
// ready = false only while we check a saved token on first load (show a loader then)
//
// The token itself lives in services/api.js (tokenStore). This file only keeps the user.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { tokenStore } from "../services/api.js";
import * as authService from "../services/auth.service.js";
import { forgetHomes } from "../utils/recentHomes.js";

const AuthContext = createContext(null);

const ASK_AGAIN_MS = 5000;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // With no saved token there is nothing to check, so we are ready straight away
  const [ready, setReady] = useState(() => !tokenStore.get());
  // Logged in as it seems, but Aawas did not answer yet: nobody is sent to the log in page meanwhile
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    if (!tokenStore.get()) return undefined;
    let cancelled = false;
    let timer;
    const check = () =>
      authService
        .getMe()
        .then((me) => {
          if (cancelled) return;
          setUser(me);
          setWaiting(false);
        })
        .catch((err) => {
          if (cancelled) return;
          setWaiting(!err.status);
          // Expired or invalid token: forget it. Without any answer it may still be good: ask later.
          if (err.status) tokenStore.clear();
          else timer = setTimeout(check, ASK_AGAIN_MS);
        })
        .finally(() => !cancelled && setReady(true));
    check();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const me = await authService.login(email, password);
    setUser(me);
    return me;
  }, []);

  // Demo server only (pages/Login/DemoLogin.jsx)
  const loginDemo = useCallback(async (role) => {
    const me = await authService.demoLogin(role);
    setUser(me);
    return me;
  }, []);

  // After signup the OTP screen verifies the code; that also logs the user in
  const finishSignup = useCallback(async (userId, otp) => {
    const me = await authService.verifyOtp(userId, otp);
    setUser(me);
    return me;
  }, []);

  // Forgot password: the code and the new password log the user in
  const finishReset = useCallback(async (email, otp, password) => {
    const me = await authService.resetPassword(email, otp, password);
    setUser(me);
    return me;
  }, []);

  // After the profile or password changes on the Account page
  const updateUser = useCallback((me) => setUser(me), []);

  const logout = useCallback(() => {
    authService.logout();
    forgetHomes(); // somebody else may use this computer next
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      waiting,
      login,
      loginDemo,
      logout,
      finishSignup,
      finishReset,
      updateUser,
    }),
    [user, ready, waiting, login, loginDemo, logout, finishSignup, finishReset, updateUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}
