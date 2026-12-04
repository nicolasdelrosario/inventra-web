## Context

Las siete consultas básicas ya aceptan el estado opcional. El modo avanzado aplica las reglas explícitas. La exportación completa usa los mismos analizadores de URL y servicios que cada listado.

## Decisions

- Conservar un Estado ausente como valor sin filtro en la URL, la consulta, el conteo y la exportación. Así el estado que muestra el control coincide con el conjunto consultado.
- Configurar Estado de miembros como selección única, coherente con las dos opciones mutuamente excluyentes y con su parámetro escalar.
- Conservar los métodos de consulta para selectores operativos y validaciones de acceso, que usan sus propios criterios de actividad.
