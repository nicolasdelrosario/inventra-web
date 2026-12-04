## Why

La validación estricta de OpenSpec falla porque varias especificaciones concentran demasiadas reglas en el enunciado principal y la navegación lateral aún tiene un propósito provisional. Los escenarios permiten documentar cada condición con más precisión.

## What Changes

- Trasladar los detalles de acceso, auditoría, lotes, kardex, compras y recuperación a escenarios verificables.
- Describir el propósito de la navegación lateral en su especificación principal.
- Aplicar el mismo formato al requisito de cuotas del cambio activo de acceso. Su verificación de despliegue sigue pendiente.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `acceso-y-membresias`: autorización de sesiones y cambios de privilegios.
- `auditoria-cambios`: protección y minimización de la bitácora.
- `ciclo-lotes`: selección, creación y conservación de lotes.
- `kardex-e-historial`: secuencia y saldos del kardex.
- `navegacion-sidebar`: propósito de la navegación del espacio de trabajo.
- `ordenes-compra`: gestión de borradores y órdenes enviadas.
- `recuperacion-contrasena`: páginas, cuotas y procedencia de IP.

## Impact

El alcance es documental. Los límites, permisos, condiciones de inventario y tareas de despliegue se conservan. La aceptación exige completar `openspec validate --all --strict` y revisar la equivalencia de los requisitos editados.
