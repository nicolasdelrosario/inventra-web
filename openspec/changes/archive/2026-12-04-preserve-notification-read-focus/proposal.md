## Why

Al guardar la lectura, la acción se deshabilita y luego se reemplaza por «Leída» o desaparece del filtro «Sin leer». El teclado pierde su punto de navegación cuando desaparece el botón.

## What Changes

- Mantener el foco durante el guardado y prevenir solicitudes duplicadas.
- Tras leer una alerta que sigue visible, llevar el foco a su enlace para que se pueda abrir el producto o lote.
- Cuando se retira una alerta o termina la lectura colectiva, llevar el foco al filtro activo o a la sección que contiene las alertas.
- Confirmar la lectura y conservar el foco que la persona haya movido mientras esperaba.

## Capabilities

### New Capabilities

### Modified Capabilities

- `alertas-inventario` define el comportamiento del foco al actualizar la lectura.

## Impact

El cambio afecta la acción de lectura compartida por Resumen, Alertas y Notificaciones. Los permisos, la reconciliación y la persistencia de la lectura quedan fuera de alcance.
