"use client";

import { useEffect, useRef, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Routes } from "@/core/routes";
import { sessionSchema } from "@/core/session";
import {
  SESSION_CHANGE_EVENT,
  workspaceSessionKey,
} from "@/lib/workspace-session";

export function WorkspaceSessionNotice({ expected }: { expected: string }) {
  const [destination, setDestination] = useState<string>();
  const actionRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let request: AbortController | undefined;
    async function checkSession() {
      request?.abort();
      const controller = new AbortController();
      request = controller;

      try {
        const response = await fetch("/api/v1/auth/me", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (response.status === 401) {
          setDestination(Routes.login.path);
          return;
        }
        if (!response.ok) return;
        const current = sessionSchema.safeParse(await response.json());
        if (
          !controller.signal.aborted &&
          current.success &&
          workspaceSessionKey(current.data) !== expected
        ) {
          setDestination(
            current.data.companyId
              ? Routes.dashboard.path
              : Routes.selectWorkspace.path
          );
        }
      } catch {
        // An interrupted check leaves the last confirmed context in place.
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === "visible") void checkSession();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void checkSession();
    };
    const channel =
      typeof BroadcastChannel === "undefined"
        ? undefined
        : new BroadcastChannel(SESSION_CHANGE_EVENT);
    channel?.addEventListener("message", checkSession);
    window.addEventListener(SESSION_CHANGE_EVENT, checkSession);
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisibility);
    void checkSession();

    return () => {
      request?.abort();
      channel?.close();
      window.removeEventListener(SESSION_CHANGE_EVENT, checkSession);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [expected]);

  if (!destination) return null;

  return (
    <AlertDialog open>
      <AlertDialogContent
        className="w-[calc(100%-2rem)]"
        onEscapeKeyDown={(event) => event.preventDefault()}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          actionRef.current?.focus();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>La sesión cambió</AlertDialogTitle>
          <AlertDialogDescription>
            Esta pestaña conserva la vista anterior. Al continuar con la sesión
            actual se perderán los cambios que hayas dejado sin guardar aquí.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction
            ref={actionRef}
            onClick={() => window.location.replace(destination)}
          >
            {destination === Routes.login.path
              ? "Iniciar sesión"
              : "Continuar con la sesión actual"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
