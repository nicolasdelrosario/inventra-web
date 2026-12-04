export const Routes = {
  // Public
  home: {
    path: "/",
  },

  login: {
    path: "/iniciar-sesion",
  },
  register: {
    path: "/crear-cuenta",
  },
  forgotPassword: {
    path: "/olvide-contrasena",
  },
  resetPassword: {
    path: "/restablecer-contrasena",
  },
  acceptInvitation: {
    path: "/aceptar-invitacion",
  },

  demo: {
    path: "/demo",
  },

  // Legal
  privacy: {
    path: "/privacidad",
  },
  terms: {
    path: "/terminos",
  },

  // Workspace
  selectWorkspace: {
    path: "/seleccionar-empresa",
  },
  createCompany: {
    path: "/crear-empresa",
  },

  // Dashboard
  dashboard: {
    path: "/dashboard",
  },
  accessDenied: {
    path: "/dashboard/acceso-restringido",
  },
  myAccount: {
    path: "/dashboard/mi-cuenta",
  },

  // Inventory
  inventory: {
    path: "/dashboard/inventario/productos",
  },
  products: {
    path: "/dashboard/inventario/productos",
  },
  variants: {
    path: "/dashboard/inventario/variantes",
  },
  categories: {
    path: "/dashboard/inventario/categorias",
  },
  units: {
    path: "/dashboard/inventario/unidades",
  },

  // Warehouses
  warehouses: {
    path: "/dashboard/almacenes/mis-almacenes",
  },
  myWarehouses: {
    path: "/dashboard/almacenes/mis-almacenes",
  },
  stock: {
    path: "/dashboard/almacenes/stock",
  },
  batches: {
    path: "/dashboard/almacenes/lotes",
  },

  // Operations
  operations: {
    path: "/dashboard/operaciones/movimientos",
  },
  movements: {
    path: "/dashboard/operaciones/movimientos",
  },
  purchaseOrders: {
    path: "/dashboard/operaciones/ordenes",
  },
  kardex: {
    path: "/dashboard/operaciones/kardex",
  },
  kardexDiagnostics: {
    path: "/dashboard/operaciones/kardex/saldos",
  },
  kardexValuation: {
    path: "/dashboard/operaciones/kardex/valoracion",
  },

  // Suppliers
  suppliers: {
    path: "/dashboard/proveedores",
  },

  // Reports
  reports: {
    path: "/dashboard/reportes",
  },

  // Alerts
  alerts: {
    path: "/dashboard/alertas",
  },

  // Audit
  audit: {
    path: "/dashboard/auditoria",
  },

  // Settings
  settings: {
    path: "/dashboard/configuracion/usuarios",
  },
  companySettings: {
    path: "/dashboard/configuracion/empresa",
  },
  users: {
    path: "/dashboard/configuracion/usuarios",
  },
  inventorySettings: {
    path: "/dashboard/configuracion/inventario",
  },
  tags: {
    path: "/dashboard/configuracion/etiquetas",
  },
  notifications: {
    path: "/dashboard/configuracion/notificaciones",
  },
} as const;

export type AppRoute = (typeof Routes)[keyof typeof Routes]["path"];
