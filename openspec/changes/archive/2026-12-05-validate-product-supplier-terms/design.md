## Context

La columna de precio persistida contiene céntimos enteros o `null`. El formulario anterior guardaba soles en un campo llamado `lastPriceCents` y convertía después de validarlo.

## Goals / Non-Goals

- Hacer explícitos los soles en la interfaz y los céntimos en la API.
- Distinguir los campos vacíos, los términos con valor cero y los términos inválidos.

## Decisions

- Compartir un esquema de escritura para alta y edición. Acotar precio y plazo a enteros no negativos representables por sus columnas de PostgreSQL.
- Usar los controles de precio del catálogo y validar el texto antes de convertirlo. Admitir punto o coma decimal y hasta dos decimales en soles.
- Representar un campo opcional vaciado con `null`. Si la API de edición recibe una solicitud que omite un campo opcional, conservar el valor guardado.
- Mostrar «Último precio (S/)» en la hoja y formatear el cero en la tabla con el mismo formato que los otros importes.

## Risks / Trade-offs

- Los consumidores de la API que envíen fracciones de céntimo o valores fuera del rango de su columna recibirán un error de validación.
