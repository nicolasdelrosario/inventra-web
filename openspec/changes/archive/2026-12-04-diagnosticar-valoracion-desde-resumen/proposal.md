## Why

El resumen informa que la valoración está incompleta, pero la persona debe buscar por su cuenta la variante y el almacén responsables. El total también puede usar un asiento anterior cuando el correlativo guardado en stock quedó desactualizado y ese asiento anterior tiene la misma cantidad.

## What Changes

- Verificar la valoración contra el último asiento con secuencia de cada posición con saldo positivo.
- Abrir desde el resumen un diagnóstico paginado que identifique las posiciones y la causa que impide valorarlas.
- Permitir consultar el stock de la posición y el Kardex del producto de acuerdo con los permisos de destino.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes` exige que cantidad, secuencia y valor respalden el total de valoración.
- `kardex-e-historial` presenta el diagnóstico de valoración como consulta de solo lectura.

## Impact

El resumen y el diagnóstico comparten una consulta de posiciones valuadas. Los saldos históricos se muestran tal como están registrados para revisión operativa.
