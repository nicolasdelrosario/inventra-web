## Why

La prueba HTTP de paginación cuenta únicamente las filas del primer cuerpo de tabla. React también envía filas en fragmentos posteriores de la misma respuesta y el navegador las integra en la tabla.

## What Changes

- Verificar las filas de datos de la respuesta completa y comprobar que el documento identifica la tabla de resultados.
- Mantener las verificaciones del tamaño de página, los límites entre páginas, el filtrado y la independencia del CSV.
- Comprobar el destino del rechazo de acceso al diagnóstico, tanto con encabezado HTTP como en una respuesta transmitida.

## Capabilities

### New Capabilities

### Modified Capabilities

Se conserva el requisito «Paginación de reportes de inventario» de `dashboard-y-reportes`. El alcance es la verificación y usa `skip_specs: true`.

## Impact

Prueba de integración HTTP de Reportes. El comportamiento de la aplicación queda fuera de alcance.
