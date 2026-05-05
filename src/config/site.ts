export type SiteConfig = typeof siteConfig;

export const siteConfig = {
  name: "Inventra",
  description:
    "Plataforma integral de gestión de inventarios y almacenes diseñada para optimizar las operaciones de tu empresa. Controla stock, lotes, movimientos y proveedores de forma eficiente.",
  url: "https://www.inventra.nicolasdelrosario.com",
  keywords: [
    "gestión de inventario",
    "control de stock",
    "administración de almacenes",
    "ERP",
    "software de inventario",
    "Inventra",
    "gestión empresarial",
    "control de lotes",
    "logística",
    "proveedores",
  ],
  email: "delrosariolozanonicolas@gmail.com",
  phone: "+51 913 621 524",
  address: "Lima, Perú",
  version: "1.0.0",
  social: {
    linkedin: "https://www.linkedin.com/in/nicolasdelrosario",
    github: "https://github.com/nicolasdelrosario",
  },
} as const;
