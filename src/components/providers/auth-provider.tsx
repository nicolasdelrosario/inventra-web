"use client";

import { ReactNode } from "react";
import { useAuth } from "@/models/auth/queries";
import {
  AuthContext,
  AuthContextType,
} from "@/models/auth/components/auth-context";

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isLoading, isError } = useAuth();

  const session: AuthContextType["session"] = isLoading
    ? { status: "loading" }
    : isError || !data
      ? { status: "unauthenticated" }
      : { status: "authenticated", data };

  return (
    <AuthContext.Provider value={{ session }}>{children}</AuthContext.Provider>
  );
}
