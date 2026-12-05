## Context

El servidor valida la sesión al solicitar los datos de exportación. El navegador puede conservar la pantalla de esa empresa mientras otra pestaña modifica la sesión y la solicitud original está pendiente.

## Goals / Non-Goals

- Entregar un archivo únicamente si la sesión confirmada y la vista conservan el contexto con el que se inició.
- Hacer visible la preparación y permitir reintentar después de un fallo.

## Decisions

- Volver a consultar la sesión autenticada sin caché justo antes de iniciar la descarga de los resultados asíncronos. Compartir esta consulta con el aviso de sesión.
- Mantener el botón del menú enfocable y mostrar «Preparando CSV…» mientras dure la operación. Bloquear la apertura del menú y las solicitudes duplicadas durante ese intervalo.
- Usar la comprobación del servidor al inicio y el aviso existente cuando se detecte un cambio. La exportación de página y selección continúa usando las filas que muestra la tabla.

## Risks / Trade-offs

- La verificación posterior añade una consulta breve. Un fallo de verificación conserva la página y permite volver a intentar la descarga.
