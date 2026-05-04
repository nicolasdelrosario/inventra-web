import { GalleryVerticalEnd } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { TypographyMuted } from "@/components/typography";
import { Routes } from "@/core/routes";
import { LoginForm } from "@/models/auth/components/login-form";

export default function DemoPage() {
  const demoCredentials = {
    email: "inventra@admin.com",
    password: "KCKpbZtL5x",
  };

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-center gap-2 md:justify-start">
          <Link
            href={Routes.home.path}
            className="flex items-center gap-2 font-medium"
          >
            <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <GalleryVerticalEnd className="size-4" />
            </div>
            Inventra.
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-xs space-y-6">
            <div className="space-y-2 text-center">
              <LoginForm />
              <div className="mt-4 rounded-lg bg-muted p-4 text-left">
                <TypographyMuted className="text-xs font-semibold uppercase">
                  Credenciales:
                </TypographyMuted>
                <div className="mt-2 space-y-1 text-sm">
                  <p>
                    <span className="font-medium text-foreground">Correo:</span>{" "}
                    {demoCredentials.email}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">
                      Contraseña:
                    </span>{" "}
                    {demoCredentials.password}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="relative hidden bg-muted lg:block">
        <Image
          src="https://placeholdpicsum.dev/photo/900/1600.webp?blur=3"
          alt="Image"
          fill
          sizes="50vw"
          priority
          className="object-cover object-center dark:brightness-[0.2] dark:grayscale"
        />
      </div>
    </div>
  );
}
