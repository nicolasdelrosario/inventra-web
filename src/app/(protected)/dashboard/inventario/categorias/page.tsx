import { AppHeader } from "@/app/(protected)/dashboard/components/layout/app-header";

export default function Page() {
  return (
    <>
      <AppHeader />

      <div className="px-4 py-6">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold"> Configuración de Usuarios</h2>

          <p className="text-sm text-muted-foreground">
            Administra la información de tus usuarios
          </p>
        </div>
      </div>
    </>
  );
}
