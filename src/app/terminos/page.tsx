import type { Metadata } from "next";

import { LegalDocument } from "@/components/layout/legal-document";

export const metadata: Metadata = {
  title: "Términos de uso",
  description: "Condiciones generales de uso de Inventra.",
};

const sections = [
  {
    title: "1. Sobre Inventra",
    paragraphs: [
      "Inventra es una aplicación en línea para que pequeñas y medianas empresas organicen productos, almacenes, existencias, proveedores, compras y movimientos de inventario en espacios de trabajo separados por empresa.",
      "Al acceder o utilizar el servicio, aceptas estos términos en nombre propio o de la empresa que representas. Si no estás de acuerdo, no utilices Inventra.",
    ],
  },
  {
    title: "2. Cuentas y acceso",
    paragraphs: [
      "El acceso requiere una cuenta autorizada. La empresa administra a las personas que invita y los roles que les asigna. Cada persona debe proteger sus credenciales y avisar a su empresa y a Inventra si sospecha que alguien accedió sin autorización.",
      "Los permisos se aplican dentro del espacio de trabajo correspondiente. No intentes acceder a información o espacios para los que no tienes autorización.",
    ],
  },
  {
    title: "3. Información de la empresa",
    paragraphs: [
      "La empresa y sus usuarios son responsables de contar con autorización para ingresar información y archivos, mantenerlos correctos y revisar que sus registros reflejen la operación real. La empresa también administra sus usuarios y debe retirar los accesos que ya no correspondan.",
      "Los reportes CSV reflejan la información disponible y los filtros seleccionados al momento de generarlos. La empresa debe revisar los datos antes de utilizarlos fuera de Inventra.",
    ],
  },
  {
    title: "4. Inventario y valoración",
    paragraphs: [
      "Inventra facilita el registro y seguimiento de inventario, lotes, movimientos, órdenes de compra y actividad. La empresa es responsable de verificar sus existencias y corregir cualquier dato que no coincida con sus registros físicos o comerciales.",
      "Los cálculos de costo o valor disponibles son herramientas de control interno. No son asesoría ni valorización contable o tributaria y no sustituyen el criterio de un profesional.",
    ],
  },
  {
    title: "5. Uso adecuado del servicio",
    paragraphs: [
      "No utilices Inventra para vulnerar la seguridad, interferir con el servicio, acceder a información ajena, cargar contenido ilícito o realizar acciones que no estén autorizadas. Podemos limitar el acceso cuando sea necesario para proteger el servicio o a sus usuarios.",
      "Las funciones pueden cambiar con el tiempo. Estos términos no establecen un nivel específico de disponibilidad, soporte, respaldo o recuperación del servicio.",
    ],
  },
  {
    title: "6. Información y cierre de cuenta",
    paragraphs: [
      "La empresa debe conservar las copias o exportaciones que necesite para sus propios fines. Si desea dejar de utilizar Inventra, puede contactar al equipo para recibir orientación sobre su cuenta y la información asociada.",
      "El tratamiento de la información después del cierre dependerá de las obligaciones aplicables y de las condiciones operativas del servicio.",
    ],
  },
  {
    title: "7. Cambios y consultas",
    paragraphs: [
      "Podemos actualizar estos términos cuando cambien el servicio o sus condiciones. Publicaremos la versión vigente en esta página. Para consultas, utiliza los datos de contacto indicados al final.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalDocument
      title="Términos de uso"
      description="Estas condiciones explican las reglas generales para utilizar Inventra, una herramienta de gestión de inventario para empresas y sus equipos."
      updatedAt="2026-11-12"
      sections={sections}
    />
  );
}
