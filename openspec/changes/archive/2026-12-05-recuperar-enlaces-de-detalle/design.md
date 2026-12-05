## Context

Cada ficha usa un identificador UUID. Las de Productos y Movimientos pueden iniciar la respuesta antes de que una consulta confirme si existe el registro. El panel ya cuenta con un estado de fallo inesperado y un estilo de recuperación con el margen y los controles de la aplicación.

## Decisions

- Usar el esquema de identificadores existente en las cuatro fichas después de la comprobación de sesión y permiso.
- Validar la existencia por empresa antes de mostrar secciones asíncronas. Productos reutiliza la consulta breve del nombre y conserva la carga progresiva de sus secciones. Movimientos reutiliza el resumen autorizado para su cabecera, datos adjuntos y consulta de partidas.
- Usar una pantalla compartida con encabezado y enlace al listado elegidos por la ruta. La navegación del panel sigue accesible. El aviso usa el mismo texto para registros inexistentes y de otra empresa.

## Trade-offs

El detalle de Productos ejecuta una consulta breve adicional por identificador y empresa para resolver el estado HTTP antes de cargar los datos completos. Movimientos consulta el resumen una vez antes de mostrar las partidas.
