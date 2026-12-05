## Why

Los enlaces a listados pueden conservar valores de filtros que PostgreSQL no puede interpretar como identificadores. El fallo de consulta impide abrir la tabla y retirar el filtro. La opción «Está vacío» produce el mismo fallo en columnas de tipo UUID.

## What Changes

- Validar los filtros de identificadores al construir las consultas compartidas por tablas y exportaciones.
- Consultar valores vacíos sin pedir a PostgreSQL que convierta una cadena vacía al tipo de la columna.
- Identificar las selecciones guardadas que ya no se ofrecen en el selector para que puedan retirarse.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion`: recuperación de filtros por referencia y paridad entre vistas y exportaciones.

## Impact

Consultas de listados, filtros compartidos, selección por etiquetas y verificación en PostgreSQL y navegador.
