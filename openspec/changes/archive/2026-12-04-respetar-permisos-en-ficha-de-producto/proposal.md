# Proposal

## Why

La ficha muestra controles de edición, creación y eliminación a personas autorizadas solo para consultar el catálogo. Esos controles abren recorridos que terminan con un rechazo del servidor.

## What Changes

- Vincular el encabezado, los menús, las hojas y las acciones de selección a los permisos efectivos para sus operaciones.
- Presentar las secciones relacionadas según sus permisos de lectura. Mantener la selección y descarga CSV de las filas autorizadas.
- Verificar la ficha con roles de lectura y de escritura. Quedan fuera del alcance los cambios de roles o permisos de la API.

## Capabilities

### Modified Capabilities

- `experiencia-global` incluye la separación de consulta y escritura en la ficha de producto.

## Impact

Ficha protegida y las tablas de proveedores vinculados, opciones y variantes.
