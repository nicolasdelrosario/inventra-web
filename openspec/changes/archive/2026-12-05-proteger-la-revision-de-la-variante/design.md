## Context

La hoja de edición envía todos los datos de una variante y sus opciones. El bloqueo del producto serializa las escrituras de variantes y la sincronización de datos compartidos, pero la hoja no identifica qué revisión mostró al abrirse.

## Decisions

- Usar la fecha de actualización de la variante como revisión. Verificarla con la fila bloqueada después del bloqueo del producto y antes de cambiar la variante o sus opciones.
- Avanzar la revisión al menos un milisegundo cuando se guarda una edición directa o cambia un dato de Estándar por sincronización. Aceptar solicitudes anteriores que omiten la revisión y exigir formato ISO con milisegundos si se envía.
- Usar la misma presentación que la hoja de producto para conservar el borrador y abrir los datos guardados. El enlace de la variante abre la sección «Variantes» de la ficha.

## Trade-offs

Un guardado directo invalida formularios anteriores aunque se hayan reenviado los mismos valores. La revisión se aplica al conjunto de campos y opciones que la hoja envía.
