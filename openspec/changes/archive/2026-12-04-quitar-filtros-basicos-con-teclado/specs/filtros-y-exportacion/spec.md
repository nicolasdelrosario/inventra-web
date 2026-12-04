## MODIFIED Requirements

### Requirement: Botón de quitar filtro accesible

El botón X que retira un filtro SHALL exponer un nombre accesible específico para esa acción. En selección, rango y fecha básicos, el botón SHALL ser independiente del botón que abre sus opciones.

#### Scenario: Retirar filtro
- **WHEN** una tecnología de asistencia enfoca el botón X de un filtro
- **THEN** el botón anuncia que retira ese filtro y conserva la acción de quitarlo.

#### Scenario: Limpiar un filtro básico con teclado
- **WHEN** una persona activa con Enter o Espacio el botón que limpia un filtro básico de selección, rango o fecha
- **THEN** el sistema SHALL limpiar únicamente ese filtro, conservar los demás filtros y devolver el foco al activador de su panel cerrado.

#### Scenario: Rango numérico extenso en pantalla estrecha
- **WHEN** la vista previa de un rango numérico requiere más espacio que el disponible en la barra de filtros
- **THEN** el nombre y el botón de limpieza SHALL permanecer visibles, y el panel SHALL presentar ambos límites completos.
