import type { Metadata } from "next";

import { LegalDocument } from "@/components/layout/legal-document";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Información general sobre privacidad y datos en Inventra.",
};

const sections = [
  {
    title: "1. Alcance",
    paragraphs: [
      "Esta página explica de forma general qué información puede tratarse al utilizar Inventra, una aplicación de inventario para empresas y las personas que estas autorizan.",
      "La empresa que utiliza Inventra administra la información de su espacio de trabajo y de las personas que incorpora. Según el tipo de información y el uso del servicio, la empresa y el proveedor de Inventra pueden tener responsabilidades distintas sobre esos datos.",
    ],
  },
  {
    title: "2. Información que puede recopilarse",
    paragraphs: [
      "Datos de cuenta y acceso, como nombre, apellidos, correo electrónico, credenciales protegidas, información de sesión, invitaciones y recuperación de cuenta.",
      "Datos que la empresa registra para operar: información de empresa, productos, categorías, almacenes, existencias, lotes, proveedores, órdenes de compra, movimientos y registros de actividad.",
      "Metadatos y contenido de adjuntos históricos conservados en los espacios de trabajo, además de información técnica de uso y rendimiento necesaria para mantener y mejorar la aplicación.",
    ],
  },
  {
    title: "3. Cómo se utiliza",
    paragraphs: [
      "La información se utiliza para autenticar cuentas, administrar espacios de trabajo y permisos, ofrecer las funciones de inventario y reportes, conservar y permitir consultar adjuntos históricos, enviar comunicaciones operativas, proteger el servicio y diagnosticar su funcionamiento.",
    ],
  },
  {
    title: "4. Acceso y proveedores de servicios",
    paragraphs: [
      "La información operativa se organiza por empresa. Las personas invitadas a un espacio pueden acceder a la información de ese espacio según los permisos asignados por la empresa.",
      "Para prestar el servicio se utilizan herramientas de correo electrónico, almacenamiento que conserva adjuntos históricos, analítica y medición de rendimiento. Los proveedores y la ubicación de procesamiento pueden depender de la configuración del servicio; no se debe asumir una ubicación o lista exhaustiva de destinatarios a partir de esta descripción general.",
    ],
  },
  {
    title: "5. Cookies y tecnologías similares",
    paragraphs: [
      "Inventra utiliza cookies necesarias para mantener la sesión y recordar preferencias de interfaz. También integra herramientas de analítica y rendimiento que pueden recopilar información técnica de uso.",
    ],
  },
  {
    title: "6. Conservación y seguridad",
    paragraphs: [
      "La información se conserva mientras sea necesaria para ofrecer las funciones del servicio y atender obligaciones aplicables. El tiempo concreto puede variar según el tipo de dato y la relación con la empresa que utiliza Inventra.",
      "Se aplican controles de acceso y separación de espacios de trabajo. Ningún servicio en línea puede garantizar seguridad absoluta; las empresas también deben proteger sus cuentas y administrar adecuadamente los accesos de sus equipos.",
    ],
  },
  {
    title: "7. Consultas y solicitudes",
    paragraphs: [
      "Para realizar una consulta sobre privacidad o datos personales, puedes comunicarte utilizando el correo o teléfono indicado al final de esta página. Si la solicitud se refiere a información que una empresa incorporó a su espacio, también puedes contactar a esa empresa para que pueda atenderla.",
    ],
  },
  {
    title: "8. Actualizaciones",
    paragraphs: [
      "Esta política puede actualizarse cuando cambien las funciones de Inventra o la forma en que se presta el servicio. La versión vigente estará disponible en esta página.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalDocument
      title="Política de privacidad"
      description="Te contamos qué información puede tratar Inventra y cómo se utiliza para ofrecer las funciones de gestión de inventario."
      updatedAt="2026-11-12"
      sections={sections}
    />
  );
}
