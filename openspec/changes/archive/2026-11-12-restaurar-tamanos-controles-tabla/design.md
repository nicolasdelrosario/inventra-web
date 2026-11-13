## Context
El commit `58f142e` añadió responsive layout y reglas de altura/ancho que agrandan controles en móviles.

## Decision
Quitar solo las reglas de tamaño dependientes del viewport o `min-h-11`, restaurando `size="sm"` y las dimensiones previas de paginación donde aplique. Mantener wrappers, breakpoints, menú compacto de filtros y menú de exportación.

## Risks
Los targets táctiles vuelven a ser compactos. Se conserva el comportamiento accesible del navegador y los atributos/roles existentes; el cambio solicitado prioriza consistencia del tamaño.
