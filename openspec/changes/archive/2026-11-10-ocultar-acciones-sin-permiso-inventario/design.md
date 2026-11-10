# Design

## Context

Las páginas SSR ya validan permiso de lectura y cargan el rol de la sesión. Los controladores del servidor ya exigen permiso separado para cada mutación.

## Goals / Non-Goals

**Goals:** Evitar ofrecer acciones de escritura a roles de solo lectura sin tratar la interfaz como frontera de seguridad.

**Non-Goals:** Cambiar validación servidor, permisos o comportamiento de los formularios para usuarios autorizados.

## Decisions

- Calcular permisos desde el rol obtenido por `verifySession` y serializar solo booleanos necesarios a los componentes cliente.
- Omitir la columna actions cuando no exista acción autorizada; filtrar opciones y toolbars de acuerdo a cada permiso.
- Conservar exportación y selección de filas de lectura.

## Risks / Trade-offs

- [Acciones parcialmente disponibles] → comprobar admin, clerk y viewer, incluida cada acción de stock y lote.
- [Seguridad] → los endpoints mantienen sus verificaciones existentes; las props del cliente son solo presentación.
