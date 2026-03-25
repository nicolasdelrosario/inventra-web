import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Boxes,
  Building,
  Building2,
  ClipboardCheck,
  ClipboardList,
  FileBarChart,
  HomeIcon,
  Layers,
  type LucideIcon,
  Package,
  Ruler,
  Settings,
  ShoppingBag,
  Tag,
  Truck,
  Users,
  Warehouse,
} from "lucide-react";

import { Permission } from "@/lib/rbac/permissions";

export interface NavigationItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  permission?: Permission;
  children?: NavigationItem[];
  badge?: string;
  dividerAfter?: boolean;
}

export const NAVIGATION_CONFIG: NavigationItem[] = [
  // Dashboard
  {
    id: "dashboard",
    label: "Dashboard",
    href: "/dashboard",
    icon: HomeIcon,
  },

  // Inventory
  {
    id: "inventory",
    label: "Inventario",
    href: "/dashboard/inventario",
    icon: Package,
    permission: Permission.READ_PRODUCT,
    children: [
      {
        id: "products",
        label: "Productos",
        href: "/dashboard/inventario/productos",
        icon: ShoppingBag,
        permission: Permission.READ_PRODUCT,
      },
      {
        id: "variants",
        label: "Variantes",
        href: "/dashboard/inventario/variantes",
        icon: Layers,
        permission: Permission.READ_VARIANT,
      },
      {
        id: "categories",
        label: "Categorías",
        href: "/dashboard/inventario/categorias",
        icon: Tag,
        permission: Permission.READ_CATEGORY,
      },
      {
        id: "units",
        label: "Unidades de medida",
        href: "/dashboard/inventario/unidades",
        icon: Ruler,
        permission: Permission.READ_UNIT,
      },
    ],
  },

  // Warehouses
  {
    id: "warehouses",
    label: "Almacenes",
    href: "/dashboard/almacenes",
    icon: Warehouse,
    permission: Permission.READ_WAREHOUSE,
    children: [
      {
        id: "warehouses-list",
        label: "Mis almacenes",
        href: "/dashboard/almacenes/lista",
        icon: Building2,
        permission: Permission.READ_WAREHOUSE,
      },
      {
        id: "stock",
        label: "Control de stock",
        href: "/dashboard/almacenes/stock",
        icon: BarChart3,
        permission: Permission.READ_STOCK,
      },
      {
        id: "batches",
        label: "Lotes",
        href: "/dashboard/almacenes/lotes",
        icon: Boxes,
        permission: Permission.READ_BATCH,
      },
    ],
  },

  // Operations
  {
    id: "operations",
    label: "Operaciones",
    href: "/dashboard/operaciones",
    icon: ArrowLeftRight,
    permission: Permission.READ_MOVEMENT,
    children: [
      {
        id: "movements",
        label: "Movimientos",
        href: "/dashboard/operaciones/movimientos",
        icon: ArrowLeftRight,
        permission: Permission.READ_MOVEMENT,
      },
      {
        id: "purchase-orders",
        label: "Órdenes de compra",
        href: "/dashboard/operaciones/ordenes",
        icon: ClipboardList,
        permission: Permission.READ_ORDER,
      },
      {
        id: "kardex",
        label: "Kardex",
        href: "/dashboard/operaciones/kardex",
        icon: BarChart3,
        permission: Permission.READ_KARDEX,
      },
    ],
  },

  // Suppliers
  {
    id: "suppliers",
    label: "Proveedores",
    href: "/dashboard/proveedores",
    icon: Truck,
    permission: Permission.READ_SUPPLIER,
  },

  // Reports
  {
    id: "reports",
    label: "Reportes",
    href: "/dashboard/reportes",
    icon: FileBarChart,
    permission: Permission.VIEW_REPORTS,
    badge: "Encargado+",
    dividerAfter: true,
  },

  // Alerts
  {
    id: "alerts",
    label: "Alertas",
    href: "/dashboard/alertas",
    icon: Bell,
    permission: Permission.READ_ALERT,
  },

  // Audit
  {
    id: "audit",
    label: "Auditoría",
    href: "/dashboard/auditoria",
    icon: ClipboardCheck,
    permission: Permission.READ_AUDIT,
    badge: "Encargado+",
  },

  // Configuration
  {
    id: "settings",
    label: "Configuración",
    href: "/dashboard/configuracion",
    icon: Settings,
    permission: Permission.READ_COMPANY_SETTINGS,
    children: [
      {
        id: "company-settings",
        label: "Empresa",
        href: "/dashboard/configuracion/empresa",
        icon: Building,
        permission: Permission.MANAGE_COMPANY_SETTINGS,
        badge: "Administrador",
      },

      {
        id: "users",
        label: "Usuarios",
        href: "/dashboard/configuracion/usuarios",
        icon: Users,
        permission: Permission.READ_USER,
        badge: "Administrador",
      },

      {
        id: "inventory-settings",
        label: "Inventario",
        href: "/dashboard/configuracion/inventario",
        icon: Boxes,
        permission: Permission.MANAGE_COMPANY_SETTINGS,
      },

      {
        id: "tags",
        label: "Etiquetas",
        href: "/dashboard/configuracion/etiquetas",
        icon: Tag,
        permission: Permission.MANAGE_TAGS,
      },

      {
        id: "notifications",
        label: "Notificaciones",
        href: "/dashboard/configuracion/notificaciones",
        icon: Bell,
        permission: Permission.READ_NOTIFICATIONS,
      },
    ],
  },
];
