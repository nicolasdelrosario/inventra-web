# Design

La ruta conserva `204` y añade `Location` con la ruta API del movimiento devuelto por el servicio tras confirmar la transacción. La hoja valida el identificador recibido y construye el enlace a la vista de movimiento cuando la sesión permite leerlo. El resultado sustituye al formulario hasta cerrar la hoja.

Un error de conexión o una respuesta de servidor sin confirmación conserva los campos de la solicitud. El enlace de consulta abre las transferencias entre los dos almacenes en otra pestaña para conservar el borrador. Un rechazo de validación conserva su mensaje de corrección.
