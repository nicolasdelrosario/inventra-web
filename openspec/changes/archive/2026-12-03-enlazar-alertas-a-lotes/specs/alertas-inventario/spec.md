## ADDED Requirements

### Requirement: Acceso al lote desde la alerta

El sistema SHALL ofrecer un enlace visible al lote exacto en todas las superficies que muestran alertas de vencimiento. El destino SHALL mantener el permiso de lectura de lotes y el alcance por empresa. La vista filtrada SHALL ofrecer una acción para volver al listado general.

#### Scenario: Número de lote repetido

- **WHEN** una persona autorizada sigue el enlace de una alerta y otra ubicación tiene un lote con el mismo número
- **THEN** la tabla muestra únicamente el lote asociado con la alerta

#### Scenario: Identificador inválido, ausente o ajeno

- **WHEN** se abre un enlace a un lote inexistente, con un identificador inválido o de otra empresa
- **THEN** el listado muestra un estado vacío, omite los datos del lote y ofrece acceso al listado de la empresa activa

#### Scenario: Usuario sin permiso para leer lotes

- **WHEN** un usuario sin permiso de lectura de lotes abre el enlace
- **THEN** el servidor deniega el acceso al listado filtrado
