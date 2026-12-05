## Context

La ficha muestra errores de lectura y permite reintentar. Deshabilitar el botón nativo durante una descarga quita el foco. La comprobación al iniciar una solicitud cubre el contexto inicial, y una descarga puede tardar en completarse.

## Decisions

- Conservar el botón enfocable con estado de espera y omitir activaciones repetidas. Si quien reintenta el listado mantiene el foco en ese botón, moverlo al encabezado al recuperar el resultado.
- Asociar el error con el botón de descarga del archivo por su identificador.
- Alinear la acción a la derecha y colocar el tamaño debajo del nombre para que las filas mantengan la misma estructura al envolver texto en móvil.
- Reutilizar la comprobación de sesión de las exportaciones justo antes de iniciar la descarga en el navegador.
