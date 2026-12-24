import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("homepage keeps its primary navigation and hero actions usable", async () => {
  const [page, header, hero, cta, landing, appHeader, themeToggle, notificationLink] =
    await Promise.all([
      readFile("src/app/page.tsx", "utf8"),
      readFile("src/components/layout/header.tsx", "utf8"),
      readFile("src/components/layout/hero.tsx", "utf8"),
      readFile("src/components/layout/cta.tsx", "utf8"),
      readFile("src/config/landing.ts", "utf8"),
      readFile(
        "src/app/(protected)/dashboard/components/layout/app-header.tsx",
        "utf8"
      ),
      readFile("src/components/providers/theme-toggle.tsx", "utf8"),
      readFile("src/models/inventory-alerts/components/notification-link.tsx", "utf8"),
    ]);

  assert.match(page, /<Header\s*\/>[\s\S]*<main[\s\S]*<Hero\s*\/>[\s\S]*<\/main>\s*<Footer\s*\/>/);
  assert.match(landing, /href:\s*["']#features["']/);
  assert.match(landing, /href:\s*["']#faq["']/);
  assert.match(hero, /href=\{Routes\.login\.path\}/);
  assert.match(hero, /href=\{Routes\.demo\.path\}/);
  assert.match(
    hero,
    /env\.TRUSTED_PROXY_IP_HEADER\s*&&\s*\([\s\S]*?href=\{Routes\.demo\.path\}/
  );
  assert.match(hero, /Probar demo/);
  assert.doesNotMatch(hero, /<canvas\b/i);
  assert.match(hero, /getWhatsAppUrl\s*\(\s*WA_MSG_COMENZAR\s*\)/);
  assert.match(cta, /getWhatsAppUrl\s*\(\s*WA_MSG_COMENZAR\s*\)/);
  assert.match(header, /<header\b[^>]*className={`sticky/);
  assert.match(header, /Math\.sign\(delta\)/);
  assert.match(header, /aria-hidden={!visible}/);
  assert.match(header, /inert={!visible}/);
  assert.doesNotMatch(
    header,
    /<header\b[^>]*className="[^"]*\b(?:hidden|invisible|opacity-0)\b/
  );
  assert.match(header, /<ThemeToggle\s*\/>/);
  assert.match(
    appHeader,
    /<ThemeToggle\s*\/>[\s\S]*<NotificationLink\s*\/>/
  );
  assert.match(notificationLink, /href=\{Routes\.notifications\.path\} aria-label=\{label\}/);
  assert.match(themeToggle, /aria-label="Cambiar tema claro u oscuro"/);
  assert.match(themeToggle, /className="block dark:hidden"/);
  assert.match(themeToggle, /className="hidden dark:block"/);
  assert.match(themeToggle, /setTheme\(isDark \? "light" : "dark"\)/);
});

test("la portada nombra los roles de la aplicación y cada capacidad tiene su miniatura", async () => {
  const [{ faqs, features }, { USER_ROLE_LABEL, UserRole }, visuals] =
    await Promise.all([
      import("../src/config/landing"),
      import("../src/core/constants"),
      readFile("src/components/layout/feature-visuals.tsx", "utf8"),
    ]);
  const access = faqs.find(({ question }) => question.includes("accesos"));

  for (const role of [UserRole.ADMIN, UserRole.MANAGER, UserRole.CLERK, UserRole.VIEWER])
    assert.ok(access?.answer.includes(USER_ROLE_LABEL[role]), role);
  for (const { id } of features)
    assert.match(visuals, new RegExp(`\\b${id}: \\w+,`));
});
