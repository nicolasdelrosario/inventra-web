# Proposal

## Why

Los roles con permiso para consultar la empresa pierden el enlace en Configuración y, si abren la URL, ven controles que el servidor no les permite usar. El grupo también oculta Notificaciones a Empleado. Las etiquetas de rol de Usuarios y Reportes describen un acceso más limitado que el vigente.

## What Changes

- Mostrar los destinos de Configuración según el permiso de cada opción. Usar el destino específico al resolver la ruta de navegación.
- Mostrar los datos de empresa en una ficha de consulta para los roles que pueden leerlos. Mantener el formulario para quienes pueden editar.
- Quitar las etiquetas de rol que contradicen el acceso vigente y ajustar la grilla móvil del formulario.

## Capabilities

### Modified Capabilities

- `experiencia-global`: navegación y acciones de configuración coherentes con el permiso efectivo.

## Impact

Menú lateral, ruta visible y página de empresa. Los permisos de servidor y el alcance de los datos de empresa conservan su contrato.
