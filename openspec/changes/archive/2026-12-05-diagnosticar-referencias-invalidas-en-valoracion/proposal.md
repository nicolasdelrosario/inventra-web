# Proposal

## Why

Una posición con referencias inconsistentes puede aportar valor cuando su asiento coincide en cantidad y secuencia. El Resumen presenta ese importe como completo y el diagnóstico omite la posición aunque su producto, variante o almacén no se puedan validar.

## What Changes

- Utilizar las referencias verificadas de inventario junto con las comprobaciones monetarias y de Kardex.
- Mostrar la causa en el Resumen y en el diagnóstico con los nombres y destinos que se puedan validar en la empresa.
- Verificar en PostgreSQL una posición incompatible con un asiento coincidente y comprobar en navegador el diagnóstico y sus acciones.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes` incorpora la comprobación de las referencias a la valoración interna.
- `kardex-e-historial` identifica las referencias inconsistentes en el diagnóstico.

## Impact

El cambio alcanza la valoración del Resumen y el diagnóstico asociado. Se mantienen el criterio de costo promedio, los importes exactos, los permisos y las operaciones de inventario.
