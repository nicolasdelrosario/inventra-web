"use client";

import { createContext, useContext } from "react";

import type { BaseLoginUsuario } from "@/models/auth/schemas";

export type AuthContextType = {
  session:
    | {
        status: "loading";
      }
    | {
        status: "authenticated";
        data: BaseLoginUsuario;
      }
    | {
        status: "unauthenticated";
      };
};

export const AuthContext = createContext<AuthContextType>({
  session: {
    status: "loading",
  },
});

export function useAuthContext() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "[useAuthContext]: useAuthContext must be used within a AuthProvider"
    );
  }

  return context;
}
