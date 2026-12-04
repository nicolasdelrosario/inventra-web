# Design

## Decisiones

- Compartir el esquema de creación entre el formulario, la API y el punto de entrada del servicio transaccional. Cada incumplimiento de almacén tendrá su propio campo y se detectará antes de escribir.
- Usar los selectores existentes para deshabilitar el almacén opuesto durante una transferencia. Asociar los mensajes con sus campos y enfocar el primer almacén inválido al intentar guardar, incluso si quedó fuera del área visible de la hoja.
- Limpiar los costos del borrador junto con los lotes cuando se pasa entre entrada y los demás tipos. Las partidas nuevas empiezan con el costo vacío y mantienen su producto, variante y cantidad al cambiar de tipo.
