import { createContext, useContext } from "react";
import type { GlobalContextType } from "../types/global.type";
export const GlobalContext = createContext<GlobalContextType | undefined>(undefined);
export const useGlobalContext = () => {
  const context = useContext(GlobalContext);
  if (!context) {
    throw new Error("useGlobalContext must be used within a GlobalProvider");
  }
  return context;
};
