## Decisions

- Exportar el esquema local existente con Drizzle cuando la base está vacía. Si ya hay tablas, verificar que correspondan a la prueba antes de crear datos.
- Usar identificadores propios para los datos de cada caso y cerrar los clientes en un bloque de limpieza final. El caso de campos personalizados usa la conexión PostgreSQL que mantiene el bloqueo y la conexión del servicio.
- Leer en PostgreSQL si la transacción concurrente espera el bloqueo del caso, dentro de un plazo acotado.
