## Context

El costo unitario y la cantidad se almacenan como enteros de 32 bits. El producto de dos valores no negativos en ese rango cabe en 64 bits. La valoración interna suma saldos de varios productos y almacenes.

## Decisions

- Ampliar las dos columnas monetarias del kardex a `bigint` y calcular importes y saldos con `BigInt`. Mantener el redondeo actual al distribuir costos en salidas, transferencias y costos unitarios.
- Reutilizar la representación de totales enteros de la API. Las consultas del historial convierten los importes seguros a números y devuelven el resto como cadenas. El resumen suma en `BigInt` y la interfaz formatea soles sin convertir el importe completo a punto flotante.
- Validar contra el máximo del costo unitario en céntimos después de la conversión vigente de soles. El formulario muestra el error de guardado junto al botón de registro y conserva los datos.

## Migration Plan

Suspender el acceso de la aplicación durante el cambio de tipo, aplicar la migración y arrancar la versión compatible. La migración conserva valores, predeterminados y restricciones de nulidad. El cambio de tipo puede reescribir la tabla y necesita un bloqueo exclusivo con tiempo de espera limitado. Mantener las columnas ampliadas y una versión compatible si se requiere revertir otros cambios de aplicación.
