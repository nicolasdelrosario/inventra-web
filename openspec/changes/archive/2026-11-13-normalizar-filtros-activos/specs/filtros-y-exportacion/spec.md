# Spec Delta

## ADDED Requirements

### Requirement: Controles activos de filtro uniformes
Los controles de campo, operador, valor, quitar filtro, reinicio y trigger SHALL mantener el alto estándar de 28 px y mostrar su contenido sin clipping ni pérdida de funcionalidad.

#### Scenario: Filtro activo
- **WHEN** se muestra un filtro activo en una tabla
- **THEN** cada control de su grupo y el trigger usan el alto estándar de 28 px, el contenido es visible y las acciones existentes siguen disponibles.

### Requirement: Botón de quitar filtro accesible
El botón X que retira un filtro SHALL exponer un nombre accesible específico para esa acción.

#### Scenario: Retirar filtro
- **WHEN** una tecnología de asistencia enfoca el botón X de un filtro
- **THEN** el botón anuncia que retira ese filtro y conserva la acción de quitarlo.
