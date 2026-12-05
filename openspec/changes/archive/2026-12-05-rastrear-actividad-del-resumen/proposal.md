## Why

El resumen muestra unidades de entrada y salida por día, pero para investigarlas es necesario abrir Reportes y buscar las filas manualmente. El reporte tampoco permite filtrar por tipo de movimiento, de modo que un mismo día puede mezclar entradas, salidas y transferencias.

## What Changes

- Abrir el reporte de movimientos al activar una cifra positiva del resumen, con el día UTC y el tipo correspondientes.
- Permitir filtrar el reporte por Entradas, Salidas o Transferencias y conservar el filtro al paginar y exportar.
- Calcular la comparación con las unidades registradas que aparecen en el reporte, incluidos los asientos de cada lote. La actividad del resumen sigue excluyendo transferencias.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes` incorpora la navegación y el filtro de tipo.

## Impact

Resumen, consulta y formulario del reporte de movimientos y descarga CSV. El cambio se limita a lectura y navegación.
