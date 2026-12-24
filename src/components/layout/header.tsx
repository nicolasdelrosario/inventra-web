"use client";

import { Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { ThemeToggle } from "@/components/providers/theme-toggle";
import { Button } from "@/components/ui/button";
import { navLinks } from "@/config/landing";
import { Routes } from "@/core/routes";

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [visible, setVisible] = useState(true);
  const headerRef = useRef<HTMLElement>(null);
  const lastScrollY = useRef(0);
  const directionStartY = useRef(0);
  const scrollDirection = useRef(0);

  useEffect(() => {
    function handleScroll() {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY.current;
      lastScrollY.current = currentY;

      if (currentY <= 80) {
        scrollDirection.current = 0;
        directionStartY.current = currentY;
        setVisible(true);
        return;
      }

      const activeElement = document.activeElement;
      const hasKeyboardFocus =
        activeElement instanceof HTMLElement &&
        headerRef.current?.contains(activeElement) &&
        activeElement.matches(":focus-visible");

      if (menuOpen || hasKeyboardFocus) {
        setVisible(true);
        return;
      }

      const direction = Math.sign(delta);
      if (!direction) return;

      if (direction !== scrollDirection.current) {
        scrollDirection.current = direction;
        directionStartY.current = currentY;
        return;
      }

      if (Math.abs(currentY - directionStartY.current) < 12) return;

      setVisible(direction < 0);
      directionStartY.current = currentY;
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [menuOpen]);

  return (
    <header
      ref={headerRef}
      aria-hidden={!visible}
      inert={!visible}
      className={`sticky top-0 z-50 border-b border-rule bg-background transition-transform duration-200 motion-reduce:transition-none ${visible ? "translate-y-0" : "-translate-y-[calc(100%+2px)]"}`}
    >
      <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between px-6 md:px-10">
        <Link
          href={Routes.home.path}
          className="flex items-center gap-3 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          aria-label="Inventra, inicio"
        >
          <Image
            src="/logo.png"
            alt=""
            width={40}
            height={40}
            className="h-9 w-9"
            priority
          />
          <span className="text-lg font-semibold tracking-tight">Inventra</span>
        </Link>
        <div className="flex items-center gap-2 md:gap-4">
          <nav
            className="hidden items-center gap-8 md:mr-2 md:flex"
            aria-label="Navegación principal"
          >
            {navLinks.map(({ label, href }) => (
              <Link
                key={label}
                href={href}
                className="rounded-sm text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {label}
              </Link>
            ))}
          </nav>
          <ThemeToggle />
          <Button
            asChild
            size="lg"
            className="hidden rounded-md px-4 md:inline-flex"
          >
            <Link href={Routes.login.path}>Iniciar sesión</Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            <span className="sr-only">
              {menuOpen ? "Cerrar menú" : "Abrir menú"}
            </span>
            {menuOpen ? (
              <X aria-hidden className="h-4 w-4" />
            ) : (
              <Menu aria-hidden className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
      {menuOpen && (
        <nav
          id="mobile-navigation"
          className="border-t border-rule px-6 py-4 md:hidden"
          aria-label="Navegación móvil"
        >
          <ul className="mx-auto flex max-w-7xl flex-col gap-1">
            {navLinks.map(({ label, href }) => (
              <li key={label}>
                <Link
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-md px-3 py-3 text-sm hover:bg-muted"
                >
                  {label}
                </Link>
              </li>
            ))}
            <li className="pt-2">
              <Button asChild className="h-11 w-full">
                <Link href={Routes.login.path}>Iniciar sesión</Link>
              </Button>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
