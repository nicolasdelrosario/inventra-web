# Design

## Decisions

- Reutilizar la conversión al día UTC del lote para validar el orden en formularios, API y servicio. Las representaciones ISO existentes siguen aceptándose y se conservan las horas guardadas.
- Usar la misma fecha civil de Lima para calcular el estado de vencimiento de las opciones de movimientos y compras. Mostrar las fechas en UTC como en la tabla de lotes.
- Conservar en el selector el número legible y presentar el vencimiento de la selección junto al campo. Las opciones con fecha larga deben poder leerse en una pantalla estrecha.

## Migration Plan

Publicar juntos API e interfaz. El cambio usa los valores de fecha existentes.
