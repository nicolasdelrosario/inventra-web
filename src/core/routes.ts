export const Routes = {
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

  selectWorkspace: {
    path: "/seleccionar-empresa",
  },
  createCompany: {
    path: "/crear-empresa",
  },

  dashboard: {
    path: "/dashboard",
  },
} as const;
