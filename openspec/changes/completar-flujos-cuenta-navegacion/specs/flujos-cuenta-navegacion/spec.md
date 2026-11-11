## Purpose

Establece cómo presentar navegación y flujos de cuenta/reportes de forma coherente, sin exponer rutas inoperantes, contenido legal no aprobado ni capacidades de autorización todavía no definidas.

## ADDED Requirements

### Requirement: La navegación solo ofrece destinos funcionales aprobados
La aplicación SHALL ocultar o retirar controles de navegación cuyo destino o acción no esté implementado y aprobado. No SHALL presentar un control inerte como si completara una operación.

#### Scenario: Destino de configuración de inventario no está disponible
- **WHEN** el destino de configuración de inventario no existe o no está aprobado
- **THEN** la navegación SHALL omitir el enlace en lugar de dirigir a una ruta inexistente

#### Scenario: Acción de cuenta no está definida
- **WHEN** la acción de cuenta carece de flujo de destino aprobado
- **THEN** la interfaz SHALL ocultar o retirar el control y no SHALL mostrarlo como acción operativa

#### Scenario: Borradores legales en revisión
- **WHEN** se preparan términos o privacidad antes de revisión profesional
- **THEN** el sistema SHALL mantenerlos en documentación interna con marcadores para datos no confirmados, sin ruta ni enlace público y sin presentarlos como asesoría o contenido aprobado

#### Scenario: Publicar contenido legal
- **WHEN** se intenta publicar una página legal sin identidad/contacto confirmados y revisión legal aprobada
- **THEN** la interfaz SHALL ocultar el enlace y SHALL NOT exponer el borrador

### Requirement: Capacidades de cuenta solo se habilitan tras decisión de alcance
La aplicación SHALL habilitar una nueva pantalla de registro público, perfil editable o invitaciones únicamente después de una decisión de producto que defina sus actores, datos, flujo y criterios de aceptación. La existencia de una API no SHALL considerarse autorización suficiente para exponer una pantalla. El onboarding existente para cuentas válidas sin empresa SHALL conservar la creación y selección de empresa conforme a `acceso-y-membresias`.

#### Scenario: Registro sin decisión de producto
- **WHEN** existe un endpoint de registro pero no se ha aprobado el flujo público y sus controles de abuso
- **THEN** la aplicación SHALL NOT exponer un formulario nuevo de registro público y SHALL preservar el onboarding existente para cuentas válidas sin empresa

#### Scenario: Perfil o invitaciones sin alcance aprobado
- **WHEN** no existe una decisión aprobada para edición de perfil o invitaciones
- **THEN** la aplicación SHALL NOT exponer controles que aparenten permitir esas operaciones

#### Scenario: Capacidad aprobada
- **WHEN** el alcance de una capacidad de cuenta queda aprobado y especificado
- **THEN** su interfaz SHALL cumplir exclusivamente los actores, campos y acciones aprobados, con autorización validada en servidor

### Requirement: Los controles de autorización no implican permisos configurables
La aplicación SHALL mantener el modelo de autorización vigente hasta que un cambio explícito apruebe otro modelo. La interfaz y documentación SHALL NOT anunciar configuración de permisos no disponible o no aprobada, ni degradar las restricciones existentes.

#### Scenario: Documentación promete cambiar permisos
- **WHEN** la documentación anuncia permisos configurables que no forman parte del alcance aprobado
- **THEN** la promesa SHALL retirarse o corregirse y los roles/permisos existentes SHALL permanecer sin cambios

#### Scenario: Acceso a operaciones restringidas
- **WHEN** un usuario carece del permiso vigente para una operación
- **THEN** el servidor SHALL denegarla independientemente de que el control se oculte o muestre en la interfaz

### Requirement: Los filtros de reportes no aceptan identificadores arbitrarios como selección visible
El sistema SHALL conservar los filtros de reporte ya aprobados y presentar selectores de producto y almacén basados en opciones legibles y autorizadas del tenant activo, validar la selección en servidor y limitar consultas y exportaciones al mismo tenant.

#### Scenario: Selección de almacén en reporte
- **WHEN** una persona selecciona un almacén para un reporte
- **THEN** el selector SHALL ofrecer únicamente almacenes del tenant activo y el servidor SHALL validar pertenencia antes de consultar o exportar

#### Scenario: Parámetro manipulado de otro tenant
- **WHEN** una solicitud contiene un identificador de almacén que no pertenece al tenant activo
- **THEN** el servidor SHALL rechazarlo o tratarlo como filtro inválido sin revelar datos del otro tenant

#### Scenario: Selección de producto en reporte
- **WHEN** una persona filtra un reporte por producto
- **THEN** el selector SHALL ofrecer opciones legibles del tenant activo sin exigir que la persona conozca un UUID, y el servidor SHALL validar la pertenencia
