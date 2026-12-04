# Design

## Decisions

- Eliminar `AuthProvider` y `AuthContext` porque no tienen consumidores fuera de ese par. Conservar `useAuth` en el componente de aceptación de invitaciones y su invalidación tras iniciar sesión.
- Mantener las verificaciones existentes de layouts, páginas SSR y controladores.
