# Design

## Context

La página de proveedores ya exige permiso de lectura. El filtro Estado permite consultar proveedores inactivos. La sección de adjuntos aplica el permiso de lectura de la entidad y la empresa en el servidor.

## Decisions

- Abrir la ficha desde el nombre del proveedor con un enlace al identificador de la fila.
- Verificar el permiso en la nueva ruta y cargar la ficha por identificador y empresa. Resolver identificadores inválidos, ajenos o inexistentes con el estado de página no encontrada.
- Usar la cabecera y los componentes de lectura del dashboard. Mantener las acciones de edición en el listado.
