## Why

Alertas y Notificaciones mezclan stock bajo, lotes vencidos y lotes próximos a vencer. En un listado largo, encontrar todas las alertas de un tipo requiere recorrer páginas de resultados ajenos.

## What Changes

- Añadir un filtro por tipo a ambas pantallas y combinarlo con «Sin leer» en Notificaciones.
- Aplicar el filtro en la consulta antes de paginar, conservarlo en los enlaces y usar el conteo de pendientes del tipo seleccionado.
- Mantener el conteo de la campana y la lectura colectiva para todos los tipos de la empresa activa.

## Capabilities

### Modified Capabilities

- `alertas-inventario` incorpora el filtro de tipo y su interacción con los estados de lectura.

## Impact

Servicio de consulta, listado de alertas y filtros de notificaciones. Las reglas de detección, la forma de marcar lecturas y el esquema de persistencia quedan fuera del alcance.
