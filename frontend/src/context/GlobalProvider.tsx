import { GlobalContext } from "./GlobalContext";
import { useState, type ReactNode, useEffect } from "react";
import type { User, UserLoginData, UserRegisterData } from "../types/user.type";
import { registerUser, logOutUser, loginUser } from "../api/auth.api";
import { getUserProfile } from "../api/user.api";

export const GlobalProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let live = true;
    const expired = () => setUser(null);
    window.addEventListener("session-ended", expired);
    const fetchUserProfile = async () => {
      try {
        setLoading(true);
        const userProfile = await getUserProfile();
        if (live) setUser(userProfile.data);
      } catch {
        if (live) setUser(null);
      } finally {
        if (live) setLoading(false);
      }
    };
    fetchUserProfile();
    return () => {
      live = false;
      window.removeEventListener("session-ended", expired);
    };
  }, []);

  const register = async (data: UserRegisterData) => {
    try {
      setLoading(true);
      const response = await registerUser(data);
      setUser(response.data);
      setUser(
        await getUserProfile()
          .then((r) => r.data)
          .catch(() => response.data),
      );
    } finally {
      setLoading(false);
    }
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
  };

  const login = async (data: UserLoginData) => {
    try {
      setLoading(true);
      const response = await loginUser(data);
      setUser(response.data);
      setUser(
        await getUserProfile()
          .then((r) => r.data)
          .catch(() => response.data),
      );
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      setLoading(true);
      await logOutUser();
      setUser(null);
    } catch {
      window.alert("Logout failed. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <GlobalContext.Provider
      value={{
        user,
        login,
        isAuthenticated: user !== null,
        register,
        logout,
        loading,
        updateUser,
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
};
