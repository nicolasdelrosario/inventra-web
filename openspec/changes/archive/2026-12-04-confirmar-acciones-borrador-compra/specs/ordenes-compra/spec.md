## ADDED Requirements

### Requirement: Confirmación de cambios de estado del borrador

El detalle de un borrador SHALL pedir confirmación antes de registrar su envío o cancelarlo. SHALL presentar el registro del envío como constancia de un envío ya realizado y explicar que ambas acciones cierran la edición del borrador.

#### Scenario: Volver al borrador
- **WHEN** una persona vuelve al borrador desde la confirmación o cierra el diálogo con Escape
- **THEN** el detalle SHALL devolver el foco a la acción que abrió el diálogo y conservar el borrador sin solicitar un cambio de estado

#### Scenario: Confirmar una transición autorizada
- **WHEN** una persona con el permiso correspondiente confirma la acción
- **THEN** el detalle SHALL solicitar el cambio una vez, bloquear las demás transiciones mientras se actualiza y mostrar el estado que devuelve el servidor

#### Scenario: Revisar la confirmación en móvil
- **WHEN** una persona abre cualquiera de las confirmaciones con una pantalla de 320 px
- **THEN** SHALL poder leer la acción y usar ambos botones sin desplazamiento horizontal
