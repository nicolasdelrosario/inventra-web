## Why

Siete listados aplican un filtro implícito de activos cuando el control Estado está vacío. Los registros desactivados desaparecen del listado y del CSV al limpiar filtros, lo que dificulta localizarlos para revisión o reactivación.

## What Changes

- Mostrar activos e inactivos cuando no se elige un estado en productos, variantes, categorías, unidades de medida, etiquetas, proveedores y miembros.
- Mantener las selecciones explícitas Activo e Inactivo, y usar un selector de elección única para Estado en miembros.
- Verificar que limpiar Estado restaura ambos estados y que el CSV refleja el mismo alcance que el listado.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` establece el significado de un Estado sin selección en los listados administrativos y su CSV.

## Impact

El alcance cubre los parámetros de consulta de las siete tablas. Los selectores para operaciones, los requisitos de sesión y los permisos de lectura quedan fuera del cambio.
