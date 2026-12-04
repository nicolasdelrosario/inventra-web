# Design

## Decisiones

- Leer las cantidades desde el control numérico. Mantener vacío el campo sin valor y reutilizar el esquema de ajuste para anunciar el error.
- Comparar cantidad y reserva con la referencia consultada. Mostrar el saldo sin reservar cuando el ajuste es válido y conservar la recuperación existente cuando cambia el saldo en el servidor.
- Comprobar el ajuste sin cambios bajo el bloqueo de la posición, después de validar la referencia y antes de actualizar la fila. Conservar el contrato de inicialización de posiciones nuevas.
- Usar el ancho completo de la hoja en móvil para que las cantidades y sus errores se lean sin desplazamiento horizontal.
