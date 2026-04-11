import { GalleryVerticalEnd } from "lucide-react";
import Link from "next/link";

import { TypographyList, TypographyP } from "@/components/typography";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Routes } from "@/core/routes";

export function InfoPanel() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-center gap-2 md:justify-start">
            <Link
              href={Routes.home.path}
              className="flex items-center gap-2 font-medium"
            >
              <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <GalleryVerticalEnd className="size-4" />
              </div>

              <div className="flex flex-col justify-center">
                <CardTitle>Inventra</CardTitle>
                <CardDescription>
                  Plataforma de gestión de inventarios
                </CardDescription>
              </div>
            </Link>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <TypographyP>
            Inventra es una plataforma de gestión de inventarios diseñada para
            administrar empresas, productos, almacenes y movimientos desde un
            entorno seguro, centralizado y escalable.
          </TypographyP>

          <TypographyP>
            Desde este panel puedes actualizar la información corporativa de tu
            empresa, incluyendo logo, datos legales y descripción, los cuales
            serán utilizados dentro del sistema.
          </TypographyP>

          <TypographyP>
            El sistema está preparado para funcionalidades como control de
            stock, gestión de almacenes, órdenes de compra, reportes y
            configuraciones avanzadas por empresa.
          </TypographyP>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recomendaciones</CardTitle>
        </CardHeader>

        <CardContent className="text-sm text-muted-foreground">
          <TypographyList>
            <li>Usa un logo cuadrado para mejores resultados</li>
            <li>Mantén la descripción clara y breve</li>
            <li>Utiliza un correo corporativo válido</li>
            <li>Verifica el RUC antes de guardar los cambios</li>
            <li>Asegúrate de que el nombre de la empresa sea correcto</li>
          </TypographyList>
        </CardContent>
      </Card>
    </div>
  );
}
