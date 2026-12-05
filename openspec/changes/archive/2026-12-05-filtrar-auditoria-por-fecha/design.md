## Context

La bitácora muestra las fechas en Lima y pagina por fecha exacta e identificador. Sus filtros se guardan en la URL.

## Goals / Non-Goals

- Consultar un día o intervalo por calendario de Lima desde el mismo formulario.
- Mantener la consulta histórica completa al activar el enlace de un registro.
- Acotar el trabajo a los parámetros, la presentación y la lectura de eventos.

## Decisions

- Usar campos de fecha opcionales con las etiquetas «Desde (Lima)» y «Hasta (Lima)» dentro del formulario existente.
- Validar el formato y el orden en el servidor. Conservar los campos válidos junto al mensaje de error al editar la consulta.
- Aplicar el intervalo en PostgreSQL antes del límite de página. La fecha inicial incluye la medianoche local y la final excluye la medianoche del día siguiente para conservar la precisión del evento.

## Risks / Trade-offs

- El cambio de día local puede ocurrir en una fecha UTC distinta. Las pruebas fijarán eventos inmediatamente antes y después de ambas medianoches.
