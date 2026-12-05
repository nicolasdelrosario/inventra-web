## Context

La exportación completa ya valida la empresa y el rol antes de descargar. El menú y la barra de selección también pueden exportar filas que están cargadas en la pestaña.

## Decisions

- Compartir el estado de preparación dentro de la tabla y conservar el foco en la acción que inició el CSV.
- Capturar las filas y la página seleccionadas al iniciar. Comprobar la sesión antes de descargar y reutilizar la comprobación existente de usuario, empresa y rol.
- Mantener los avisos de truncamiento de las descargas completas y permitir reintentar si la comprobación falla.

## Risks / Trade-offs

- Incluso las filas ya cargadas requieren una comprobación de sesión antes de descargarse.
