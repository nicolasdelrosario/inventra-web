## Why

Las pantallas de Alertas y Notificaciones leen y renderizan todas las alertas activas. En una empresa con muchas condiciones, el operador debe recorrer toda la lista para encontrar las notificaciones que aún no leyó.

## What Changes

- Mostrar hasta 20 alertas por página en las dos pantallas, ordenadas desde la activación más reciente.
- Permitir alternar entre todas las notificaciones y las que el usuario tiene sin leer.
- Mostrar el número personal de notificaciones sin leer y mantener la confirmación colectiva para todas las alertas activas de la empresa.
- Volver a la última página disponible cuando una página solicitada quede fuera del conjunto actual.

## Capabilities

### Modified Capabilities

- `alertas-inventario` incorpora navegación por páginas y consulta personal de notificaciones sin leer.

## Impact

El límite se aplica a las pantallas de Alertas y Notificaciones. El resumen conserva la vista de cinco alertas y los consumidores de la consulta API existente conservan su respuesta actual.
