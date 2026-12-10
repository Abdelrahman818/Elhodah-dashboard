"use client";

import { endPoints } from "@/config";
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { clearAccessToken, getAccessToken, saveAccessToken } from "@/lib/authToken";

const UserContext = createContext(undefined);

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [accessToken, setAccessToken] = useState(null);

  const getUserData = useCallback(async (token) => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(endPoints.getCurrentUser, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const json = await res.json();
      if (res.status === 401) {
        clearAccessToken();
        setUser(null);
        setAccessToken(null);
        return null;
      }
      if (!res.ok || !json.successful) {
        throw new Error(json.msg || "Unable to verify the signed-in account");
      }
      setUser(json.data);
      return json.data;
    } catch (err) {
      setError(err.message);
      setUser(null);
      console.error("Fetch user error:", err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const handleSessionExpired = () => {
      setUser(null);
      setAccessToken(null);
      setLoading(false);
    };
    window.addEventListener("elhoda:session-expired", handleSessionExpired);
    Promise.resolve().then(() => {
      if (!active) return;
      const token = getAccessToken();
      if (token) {
        setAccessToken(token);
        return getUserData(token);
      }
      setLoading(false);
    }).catch((err) => {
      if (!active) return;
      setError(err.message);
      setLoading(false);
    });
    return () => {
      active = false;
      window.removeEventListener("elhoda:session-expired", handleSessionExpired);
    };
  }, [getUserData]);

  const establishSession = useCallback(async (token) => {
    saveAccessToken(token);
    setAccessToken(token);
    const profile = await getUserData(token);
    if (!profile) {
      clearAccessToken();
      setAccessToken(null);
    }
    return profile;
  }, [getUserData]);

  const logout = useCallback(async () => {
    try {
      if (accessToken) {
        const response = await fetch(endPoints.logout, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!response.ok) throw new Error("Unable to invalidate the API session");
      }
    } catch (error) {
      console.error("Logout error:", error);
      setError(error.message);
    } finally {
      clearAccessToken();
      setUser(null);
      setAccessToken(null);
    }
  }, [accessToken]);

  const value = {
    user,
    loading,
    error,
    isLoggedIn: !!user,
    accessToken,
    establishSession,
    refreshUser: async (token = accessToken) => {
      return token && getUserData(token);
    },
    logout,
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);

  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }

  return context;
};
