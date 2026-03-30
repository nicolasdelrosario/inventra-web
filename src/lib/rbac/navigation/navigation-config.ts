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

import { AppRoute, Routes } from "@/core/routes";
import { Permission } from "@/lib/rbac/permissions";

export interface NavigationItem {
  id: string;
  label: string;
  href: AppRoute;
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
    href: Routes.dashboard.path,
    icon: HomeIcon,
  },

  // Inventory
  {
    id: "inventory",
    label: "Inventario",
    href: Routes.inventory.path,
    icon: Package,
    permission: Permission.READ_PRODUCT,
    children: [
      {
        id: "products",
        label: "Productos",
        href: Routes.products.path,
        icon: ShoppingBag,
        permission: Permission.READ_PRODUCT,
      },
      {
        id: "variants",
        label: "Variantes",
        href: Routes.variants.path,
        icon: Layers,
        permission: Permission.READ_VARIANT,
      },
      {
        id: "categories",
        label: "Categorías",
        href: Routes.categories.path,
        icon: Tag,
        permission: Permission.READ_CATEGORY,
      },
      {
        id: "units",
        label: "Unidades de medida",
        href: Routes.units.path,
        icon: Ruler,
        permission: Permission.READ_UNIT,
      },
    ],
  },

  // Warehouses
  {
    id: "warehouses",
    label: "Almacenes",
    href: Routes.warehouses.path,
    icon: Warehouse,
    permission: Permission.READ_WAREHOUSE,
    children: [
      {
        id: "my-warehouses",
        label: "Mis almacenes",
        href: Routes.myWarehouses.path,
        icon: Building2,
        permission: Permission.READ_WAREHOUSE,
      },
      {
        id: "stock",
        label: "Control de stock",
        href: Routes.stock.path,
        icon: BarChart3,
        permission: Permission.READ_STOCK,
      },
      {
        id: "batches",
        label: "Lotes",
        href: Routes.batches.path,
        icon: Boxes,
        permission: Permission.READ_BATCH,
      },
    ],
  },

  // Operations
  {
    id: "operations",
    label: "Operaciones",
    href: Routes.operations.path,
    icon: ArrowLeftRight,
    permission: Permission.READ_MOVEMENT,
    children: [
      {
        id: "movements",
        label: "Movimientos",
        href: Routes.movements.path,
        icon: ArrowLeftRight,
        permission: Permission.READ_MOVEMENT,
      },
      {
        id: "purchase-orders",
        label: "Órdenes de compra",
        href: Routes.purchaseOrders.path,
        icon: ClipboardList,
        permission: Permission.READ_ORDER,
      },
      {
        id: "kardex",
        label: "Kardex",
        href: Routes.kardex.path,
        icon: BarChart3,
        permission: Permission.READ_KARDEX,
      },
    ],
  },

  // Suppliers
  {
    id: "suppliers",
    label: "Proveedores",
    href: Routes.suppliers.path,
    icon: Truck,
    permission: Permission.READ_SUPPLIER,
  },

  // Reports
  {
    id: "reports",
    label: "Reportes",
    href: Routes.reports.path,
    icon: FileBarChart,
    permission: Permission.VIEW_REPORTS,
    badge: "Encargado+",
    dividerAfter: true,
  },

  // Alerts
  {
    id: "alerts",
    label: "Alertas",
    href: Routes.alerts.path,
    icon: Bell,
    permission: Permission.READ_ALERT,
  },

  // Audit
  {
    id: "audit",
    label: "Auditoría",
    href: Routes.audit.path,
    icon: ClipboardCheck,
    permission: Permission.READ_AUDIT,
    badge: "Encargado+",
  },

  // Configuration
  {
    id: "settings",
    label: "Configuración",
    href: Routes.settings.path,
    icon: Settings,
    permission: Permission.READ_COMPANY_SETTINGS,
    children: [
      {
        id: "company-settings",
        label: "Empresa",
        href: Routes.companySettings.path,
        icon: Building,
        permission: Permission.MANAGE_COMPANY_SETTINGS,
        badge: "Administrador",
      },

      {
        id: "users",
        label: "Usuarios",
        href: Routes.users.path,
        icon: Users,
        permission: Permission.READ_USER,
        badge: "Administrador",
      },

      {
        id: "inventory-settings",
        label: "Inventario",
        href: Routes.inventorySettings.path,
        icon: Boxes,
        permission: Permission.MANAGE_COMPANY_SETTINGS,
      },

      {
        id: "tags",
        label: "Etiquetas",
        href: Routes.tags.path,
        icon: Tag,
        permission: Permission.MANAGE_TAGS,
      },

      {
        id: "notifications",
        label: "Notificaciones",
        href: Routes.notifications.path,
        icon: Bell,
        permission: Permission.READ_NOTIFICATIONS,
      },
    ],
  },
];
