# Design

## Context

Ver `proposal.md` para la motivación y `specs/experiencia-global/spec.md` para el contrato observable. El toolbar de productos incluye creación, eliminación de elementos seleccionados y exportación; otros toolbars de inventario ya reciben permisos efectivos como propiedades para condicionar acciones.

## Goals / Non-Goals

**Goals:**
- Aplicar el patrón de permisos efectivos ya existente a las acciones de escritura de productos y toolbars relacionados que presenten el mismo problema.
- Conservar controles de solo lectura y la distribución responsive existente.

**Non-Goals:**
- Cambiar la política de roles/permisos o mecanismos de autorización del servidor.
- Ocultar controles de lectura/exportación que el usuario ya pueda utilizar.

## Decisions

- Revisar los toolbars/acciones de listados relacionados y reutilizar las comprobaciones de permisos y el patrón de props existentes, en vez de introducir un mecanismo nuevo.
- Probar los estados admin y viewer con los permisos efectivos disponibles en la aplicación. La visibilidad del cliente es una affordance; no sustituye la autorización de servidor.
- Mantener el contenedor flexible actual y verificar que la eliminación de acciones no autorizadas no altere la adaptación a pantallas estrechas.

## Risks / Trade-offs

- [Un toolbar relacionado podría no recibir todavía permisos efectivos] → inspeccionar sus callers y propagar únicamente los permisos ya establecidos, sin modificar roles ni política.
- [Una prueba visual puede depender del entorno de autenticación] → preferir pruebas focalizadas del componente o una verificación observable con sesiones admin/viewer según las herramientas existentes.
