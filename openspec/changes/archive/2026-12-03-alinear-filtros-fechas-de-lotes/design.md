## Context

Los lotes registran un día de calendario y la tabla muestra su día UTC. Un filtro que envía la hora local compara instantes con ese día registrado.

## Decisions

- Codificar los nuevos días como medianoche UTC con el formato de milisegundos existente. Mostrar ese día en el calendario de cada navegador.
- Normalizar las marcas anteriores al día UTC. El formato anterior carecía de zona horaria y una marca enviada cerca de un cambio de día puede corresponder a un día local distinto.
- Usar el comienzo del día siguiente como límite exclusivo. Para expresiones relativas existentes, tomar como referencia el día actual de Lima.
- Reutilizar las mismas condiciones para la tabla y la exportación.
- Mostrar el día de creación en Lima. Esto permite hidratar la tabla cuando el navegador y el servidor tienen días locales distintos.
