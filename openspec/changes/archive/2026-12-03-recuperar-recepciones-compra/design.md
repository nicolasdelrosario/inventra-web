## Decisions

- Guardar la solicitud exacta antes de enviarla en la sesión de la pestaña, con una clave de almacenamiento por usuario, empresa y orden. Validar el contenido recuperado con el esquema de recepción. Si el almacenamiento falla, conservar la solicitud en memoria durante la vista actual.
- Distinguir el rechazo de validación confirmado de una primera solicitud de los errores de red o una respuesta indeterminada. En el primer caso mantener cantidades y lotes editables. Después de un resultado indeterminado, mantener el contenido inmutable y permitir el reintento idempotente hasta recibir confirmación.
- Buscar los lotes por empresa, almacén de la orden y variante con saldo pendiente. Usar las validaciones de inventario dentro de la transacción existente.
- Generar el identificador de la recepción dentro de la transacción y usarlo como sufijo de la referencia de su movimiento. El número de orden permanece como prefijo para búsquedas y las referencias históricas se conservan.
- Conservar los controles compartidos del diseño de Inventra y anunciar los errores en el formulario. Abrir el detalle de la orden cuando se crea un borrador.
