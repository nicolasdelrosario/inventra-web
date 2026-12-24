import { Github, Linkedin, type LucideIcon } from "lucide-react";

import { Routes } from "@/core/routes";

import { siteConfig } from "./site";

export type NavLink = {
  label: string;
  href: string;
};

export type FeatureId =
  | "products"
  | "warehouses"
  | "purchases"
  | "lots"
  | "kardex"
  | "reports";

export type Feature = {
  id: FeatureId;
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

// En el orden en que se usan: catálogo, compra, recepción, movimiento y reporte.
export const features: Feature[] = [
  {
    id: "products",
    title: "Productos y variantes",
    description:
      "Cada combinación, como molienda y presentación, tiene su propio SKU, precio y existencias.",
  },
  {
    id: "warehouses",
    title: "Varios almacenes",
    description:
      "Cada ubicación lleva su responsable, su dirección y un saldo independiente.",
  },
  {
    id: "purchases",
    title: "Órdenes de compra",
    description:
      "Prepara la orden, envíala al proveedor y recibe las partidas completas o por partes.",
  },
  {
    id: "lots",
    title: "Lotes y vencimientos",
    description:
      "Registra fechas de fabricación y vencimiento por lote y recibe una alerta cuando se acerca la fecha.",
  },
  {
    id: "kardex",
    title: "Movimientos y kardex",
    description:
      "Entradas, salidas y transferencias dejan un asiento con cantidad, costo y saldo.",
  },
  {
    id: "reports",
    title: "Reportes en CSV",
    description:
      "Consulta stock, movimientos, categorías y stock bajo, y descarga el resultado.",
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
      "Un administrador invita a cada persona por correo y le asigna un rol: Administrador, Encargado, Empleado o Solo lectura. El rol define qué puede ver y modificar dentro de la empresa.",
  },
  {
    question: "¿Cómo se manejan las órdenes de compra?",
    answer:
      "Puedes crear órdenes de compra por proveedor, asignarles un almacén de destino y registrar recepciones parciales o totales. Cada recepción actualiza el estado de la orden y genera un movimiento de entrada en el inventario.",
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
      { label: "Funcionalidades", href: "/#features" },
      { label: "Preguntas frecuentes", href: "/#faq" },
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
