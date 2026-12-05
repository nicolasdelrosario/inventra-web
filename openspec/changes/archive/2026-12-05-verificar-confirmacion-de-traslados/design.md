## Decisions

- La ruta incluye la clave recibida en una cabecera solo después de autorizar y validar la solicitud. La consulta del resultado sigue usando la comprobación transaccional existente.
- Para confirmar, la hoja exige la misma clave, el estado `204` y una ubicación del movimiento válida. Un rechazo correlacionado permite editar los datos y usar una clave nueva. Las demás respuestas mantienen la solicitud para reintento.
- Tras un rechazo, la consulta de saldo se actualiza antes de habilitar el envío. Mostrar el conflicto de cantidad junto al campo y mantener los valores del borrador.
- Dejar que la hoja controle la modalidad al abrir desde el menú de una posición y devolver el foco al control que inició el ajuste o traslado.
