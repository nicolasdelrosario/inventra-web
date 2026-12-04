# Proposal

## Why

El diagnóstico histórico desborda al sumar lotes por encima del rango de una posición y omite los saldos que perdieron su fila de stock. El controlador de diagnóstico estaba definido sin registrar su ruta y el Kardex solo enlaza al diagnóstico de valoración.

## What Changes

- Comparar los saldos registrados y las posiciones que aún tienen lotes o historial con secuencia, aunque falte su fila de stock.
- Devolver el total de lotes de forma exacta y distinguir una posición ausente de un saldo en cero.
- Añadir al Kardex una vista paginada y de solo lectura con enlaces a los registros que la persona puede consultar.
- Registrar la ruta paginada del diagnóstico con el permiso de lectura de Kardex.

## Capabilities

### Modified Capabilities

- `kardex-e-historial`: diagnóstico exacto, paginado y accesible desde la interfaz.

## Impact

Consulta histórica de la empresa activa, ruta `/api/v1/kardex/diagnostics` y nueva vista de saldos. Queda fuera de alcance aplicar ajustes, conciliar existencias o publicar otras consultas del controlador de Kardex.
