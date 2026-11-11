import {
  ArrowLeftRight,
  BarChart3,
  Github,
  Linkedin,
  type LucideIcon,
  PackageSearch,
  ShoppingCart,
  Tag,
  Warehouse,
} from "lucide-react";

import { Routes } from "@/core/routes";

import { siteConfig } from "./site";

export type NavLink = {
  label: string;
  href: string;
};

export type HighlightPill = string;

export type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
};

export type Faq = {
  question: string;
  answer: string;
};

export type FooterSection = {
  title: string;
  links: NavLink[];
};

export type SocialLink = {
  icon: LucideIcon;
  label: string;
  href: string;
};

export const highlightPills: HighlightPill[] = [
  "Control de stock",
  "Historial de movimientos",
  "Multi-almacén",
  "Lotes y vencimientos",
];

export const features: Feature[] = [
  {
    icon: PackageSearch,
    title: "Productos y variantes",
    description:
      "Registra productos con SKU, código de barras, variantes por talla o color, unidades de medida y precios de costo y venta.",
  },
  {
    icon: Warehouse,
    title: "Multi-almacén",
    description:
      "Gestiona el stock por ubicación. Cada almacén tiene su propio responsable, dirección y saldo de inventario independiente.",
  },
  {
    icon: ArrowLeftRight,
    title: "Movimientos y kardex",
    description:
      "Registra entradas, salidas y transferencias. El kardex se actualiza automáticamente con saldo, costo unitario y valor total.",
  },
  {
    icon: Tag,
    title: "Lotes y vencimientos",
    description:
      "Controla lotes por producto y almacén con fecha de fabricación, vencimiento y cantidad actual en tiempo real.",
  },
  {
    icon: ShoppingCart,
    title: "Órdenes de compra",
    description:
      "Crea y aprueba órdenes de compra por proveedor, realiza seguimiento de recepciones parciales y consulta el historial completo.",
  },
  {
    icon: BarChart3,
    title: "Reportes y trazabilidad",
    description:
      "Consulta el stock mínimo, máximo y reservado. Filtra por categoría, etiqueta o proveedor y exporta para auditoría.",
  },
];

export const faqs: Faq[] = [
  {
    question: "¿Cómo funciona el control de stock por almacén?",
    answer:
      "Cada producto y variante tiene un saldo independiente por almacén. Al registrar un movimiento de entrada, salida o transferencia, el stock se actualiza automáticamente y el kardex refleja el nuevo balance con costo unitario y valor total.",
  },
  {
    question: "¿Puedo gestionar productos con variantes como talla o color?",
    answer:
      "Sí. Puedes crear opciones y valores para cada producto (por ejemplo, Talla: S, M, L o Color: Rojo, Azul). Cada combinación genera una variante con su propio SKU, precio y control de stock.",
  },
  {
    question: "¿Qué es el kardex y cómo se genera?",
    answer:
      "El kardex es el registro cronológico de todos los movimientos de un producto en un almacén. Se genera automáticamente con cada entrada o salida, mostrando la cantidad, el costo unitario, el costo total y el saldo acumulado.",
  },
  {
    question: "¿Cómo funcionan los lotes y fechas de vencimiento?",
    answer:
      "Al activar el control por lotes en un producto, cada movimiento puede asociarse a un número de lote con fecha de fabricación y vencimiento. Puedes consultar el saldo actual por lote y recibir alertas de productos próximos a vencer.",
  },
  {
    question: "¿Cómo se gestionan los accesos de un equipo?",
    answer:
      "Inventra permite trabajar con roles diferenciados (Viewer, Editor o Admin), que controlan qué puede ver o modificar cada usuario dentro de la plataforma. El acceso se realiza mediante el inicio de sesión habilitado para tu empresa.",
  },
  {
    question: "¿Cómo se manejan las órdenes de compra?",
    answer:
      "Puedes crear órdenes de compra por proveedor, asignarles un almacén de destino y registrar recepciones parciales o totales. El estado de la orden avanza automáticamente y los items recibidos generan movimientos de entrada en el inventario.",
  },
];

export const navLinks: NavLink[] = [
  { label: "Funcionalidades", href: "#features" },
  { label: "FAQ", href: "#faq" },
];

export const footerSections: FooterSection[] = [
  {
    title: "Plataforma",
    links: [
      { label: "Funcionalidades", href: "#features" },
      // { label: "Precios", href: "#" },
      // { label: "Documentación", href: "#" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacidad", href: Routes.privacy.path },
      { label: "Términos", href: Routes.terms.path },
    ],
  },
];

export const footerSocialLinks: SocialLink[] = [
  { icon: Linkedin, label: "LinkedIn", href: siteConfig.social.linkedin },
  { icon: Github, label: "GitHub", href: siteConfig.social.github },
];
