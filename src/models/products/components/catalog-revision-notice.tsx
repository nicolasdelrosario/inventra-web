"use client";

import Link from "next/link";
import { type RefObject, useCallback } from "react";

export function CatalogRevisionNotice({
  message,
  href,
  linkLabel,
  submitButton,
}: {
  message: string;
  href: string;
  linkLabel: string;
  submitButton: RefObject<HTMLButtonElement | null>;
}) {
  const focusLink = useCallback((link: HTMLAnchorElement | null) => {
    if (link && link.ownerDocument.activeElement === submitButton.current) link.focus();
  }, [submitButton]);

  return (
    <div role="alert" className="grid min-w-0 gap-2 border-t pt-4 text-sm">
      <p className="text-destructive">{message} Tus cambios siguen en el formulario.</p>
      <Link
        href={href}
        target="_blank"
        rel="noopener"
        prefetch={false}
        className="inline-flex min-h-6 w-fit max-w-full items-center wrap-anywhere text-action-text underline underline-offset-4"
        ref={focusLink}
      >
        {linkLabel}
      </Link>
    </div>
  );
}
