"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

import { useMediaQuery } from "@/hooks/use-media-query";

const mobileTopOffset = { top: "calc(5.5rem + env(safe-area-inset-top, 0px))" };

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();
  const isDesktop = useMediaQuery("(min-width: 640px)");
  const toasterRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const toaster = toasterRef.current;
    if (!toaster) return;

    const root = document.documentElement;
    let frontToast: HTMLElement | null = null;
    const resize = new ResizeObserver(updateHeight);

    function updateHeight() {
      if (frontToast) {
        root.style.setProperty("--modal-notice-height", `${frontToast.offsetHeight}px`);
      } else {
        root.style.removeProperty("--modal-notice-height");
      }
    }

    function observeFrontToast() {
      const next = toaster?.querySelector<HTMLElement>('[data-sonner-toast][data-front="true"]') ?? null;
      if (next === frontToast) return;

      resize.disconnect();
      frontToast = next;
      if (frontToast) resize.observe(frontToast);
      updateHeight();
    }

    const observer = new MutationObserver(observeFrontToast);
    observer.observe(toaster, { subtree: true, childList: true, attributeFilter: ["data-front"] });
    observeFrontToast();

    return () => {
      observer.disconnect();
      resize.disconnect();
      root.style.removeProperty("--modal-notice-height");
    };
  }, []);

  return (
    <Sonner
      ref={toasterRef}
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position={isDesktop ? "bottom-right" : "top-center"}
      offset={isDesktop ? undefined : mobileTopOffset}
      mobileOffset={mobileTopOffset}
      containerAriaLabel="Avisos"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
