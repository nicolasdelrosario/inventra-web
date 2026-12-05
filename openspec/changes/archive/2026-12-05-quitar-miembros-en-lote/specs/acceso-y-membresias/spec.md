## ADDED Requirements

### Requirement: Baja atómica de membresías

La API MUST validar el permiso, la empresa y todas las membresías de la selección antes de quitar el lote. SHALL comprobar la cantidad de administradores activos restantes bajo el bloqueo de la empresa y registrar una baja de auditoría por membresía en la misma transacción.

#### Scenario: Quitar la última administración activa

- **WHEN** la selección quitaría a todos los administradores activos de cuentas activas de la empresa
- **THEN** el servidor MUST conservar todas las membresías de la selección y el diálogo SHALL anunciar el impedimento.

#### Scenario: Una membresía de la selección ya no está disponible

- **WHEN** una persona confirma una selección que contiene una membresía ausente de la empresa activa
- **THEN** el servidor SHALL devolver `409` sin aplicar ninguna baja. El diálogo SHALL ofrecer actualizar la lista y conservar las marcas que sigan visibles.

#### Scenario: Bajas concurrentes o fallo de auditoría

- **WHEN** dos bajas de la misma empresa compiten o falla la auditoría de una baja
- **THEN** cada transacción SHALL volver a validar al actor y la selección bajo el bloqueo de empresa. Un rechazo o un fallo de auditoría SHALL revertir la operación completa.

#### Scenario: Acción visible según permiso

- **WHEN** se muestra la lista de miembros
- **THEN** solo un rol con permiso de baja SHALL tener acceso a la acción. La confirmación SHALL explicar que se retira la membresía de esta empresa y se conservan la cuenta y las demás membresías.
