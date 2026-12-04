## Why

El dashboard descarga una fila por posición de stock para calcular la valoración. También puede sumar importes residuales de posiciones agotadas aunque ya no representen existencias actuales.

## What Changes

- Agregar en PostgreSQL la valoración y el estado de completitud de los saldos positivos de la empresa activa.
- Verificar el saldo contra la secuencia actual de Kardex y conservar exactitud en céntimos al mostrar el total.
- Explicar en el dashboard cuándo una existencia positiva impide mostrar el total.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes`: alcance, exactitud y estado incompleto de la valoración interna.

## Impact

El cambio es de lectura y presentación. Conserva la política de costo promedio registrada por los movimientos y el permiso de reportes. Se acepta cuando la precisión se mantiene con sumas grandes, los saldos agotados aportan cero y las posiciones positivas con historial insuficiente muestran el estado incompleto.
