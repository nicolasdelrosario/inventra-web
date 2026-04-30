import {
  ArrowLeftRight,
  BarChart3,
  Building2,
  Github,
  Linkedin,
  type LucideIcon,
  PackageSearch,
  ShieldCheck,
  ShoppingCart,
  Tag,
  TrendingUp,
  Users,
  Warehouse,
} from "lucide-react";

import { Routes } from "@/core/routes";

import { siteConfig } from "./site";

export type NavLink = {
  label: string;
  href: string;
};

export type HeroStat = {
  label: string;
  value: string;
};

export type HighlightPill = string;

export type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
  badge?: string;
};

export type Value = {
  icon: LucideIcon;
  title: string;
  description: string;
};

export type Testimonial = {
  name: string;
  role: string;
  content: string;
  rating: number;
  avatar: string;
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

export const heroStats: HeroStat[] = [
  { label: "Productos registrados", value: "1,240+" },
  { label: "Movimientos hoy", value: "38" },
  { label: "Almacenes activos", value: "5" },
];

export const highlightPills: HighlightPill[] = [
  "Control de stock",
  "Trazabilidad total",
  "Multi-almacén",
  "Lotes y vencimientos",
];

export const features: Feature[] = [
  {
    icon: PackageSearch,
    title: "Productos y variantes",
    description:
      "Registra productos con SKU, código de barras, variantes por talla o color, unidades de medida y precios de costo y venta.",
    badge: "Popular",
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
    badge: "Nuevo",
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
    badge: "Destacado",
  },
];

export const values: Value[] = [
  {
    icon: TrendingUp,
    title: "Nuestra misión",
    description:
      "Darle a cada empresa, sin importar su tamaño, la visibilidad y el control que necesita para operar su inventario con confianza y sin fricciones.",
  },
  {
    icon: Users,
    title: "Nuestro equipo",
    description:
      "Profesionales con experiencia en logística, operaciones y tecnología, unidos por el propósito de simplificar la gestión de inventarios.",
  },
  {
    icon: ShieldCheck,
    title: "Nuestra calidad",
    description:
      "Cada funcionalidad está diseñada para ser confiable, precisa y auditable. Del kardex a las órdenes de compra, sin margen de error.",
  },
  {
    icon: Building2,
    title: "Nuestros valores",
    description:
      "Transparencia en cada movimiento, integridad en cada dato y compromiso real con el crecimiento de las empresas que confían en nosotros.",
  },
];

export const testimonials: Testimonial[] = [
  {
    name: "Carla Alama",
    role: "Gerente de Operaciones",
    content:
      "El control de stock en tiempo real nos permitió reducir quiebres de inventario en un 40%. Ahora sabemos exactamente qué hay en cada almacén.",
    rating: 4,
    avatar: "CA",
  },
  {
    name: "Ana Torres",
    role: "Jefa de Compras",
    content:
      "Las órdenes de compra y el seguimiento de proveedores simplificaron todo nuestro proceso de abastecimiento. Un cambio enorme para el equipo.",
    rating: 5,
    avatar: "AT",
  },
  {
    name: "Luis Paredes",
    role: "Director de Logística",
    content:
      "El manejo de lotes y fechas de vencimiento es impecable. El kardex automático nos ahorra horas de trabajo manual cada semana.",
    rating: 5,
    avatar: "LP",
  },
  {
    name: "Jorge Valdez",
    role: "Fundador",
    content:
      "Pasamos de hojas de cálculo a una plataforma real. La trazabilidad por variante y almacén nos da la visibilidad que necesitábamos para crecer.",
    rating: 4,
    avatar: "JV",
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
    question: "¿Puedo tener varios usuarios con distintos roles?",
    answer:
      "Sí. Cada empresa puede agregar miembros con roles diferenciados: Viewer, Editor o Admin. Las membresías controlan qué puede ver o modificar cada usuario dentro de la plataforma.",
  },
  {
    question: "¿Cómo se manejan las órdenes de compra?",
    answer:
      "Puedes crear órdenes de compra por proveedor, asignarles un almacén de destino y registrar recepciones parciales o totales. El estado de la orden avanza automáticamente y los items recibidos generan movimientos de entrada en el inventario.",
  },
];

export const navLinks: NavLink[] = [
  { label: "Funcionalidades", href: "#features" },
  { label: "Nosotros", href: "#about" },
  { label: "Testimonios", href: "#testimonials" },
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
    title: "Empresa",
    links: [
      { label: "Sobre nosotros", href: "#about" },
      // { label: "Blog", href: "#" },
      // { label: "Contacto", href: "#" },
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
