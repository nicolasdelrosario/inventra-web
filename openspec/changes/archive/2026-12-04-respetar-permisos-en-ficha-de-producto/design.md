# Design

## Context

La ficha reúne datos del producto y tres tablas relacionadas. Cada mutación de la API ya comprueba su permiso de escritura.

## Decisions

- Comprobar en servidor la lectura del producto y de cada sección antes de cargarla. Las secciones de opciones y variantes requieren lectura de variantes y la sección de proveedores requiere lectura de proveedores.
- Usar el contexto de permisos de la sesión validada en los controles. Editar el producto y gestionar sus asociaciones con proveedores requieren actualización del producto. Opciones y variantes usan los permisos respectivos de creación, actualización y eliminación de variantes.
- Omitir la columna de acciones cuando ninguna de sus operaciones esté disponible. Las casillas siguen permitiendo seleccionar filas visibles y exportarlas. La barra distribuye sus acciones en varias líneas cuando hace falta y da un nombre accesible al control para limpiar la selección.
