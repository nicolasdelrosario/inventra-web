# Spec Delta

## ADDED Requirements

### Requirement: Acciones visibles según permisos efectivos
Las vistas protegidas MUST mostrar affordances de escritura solo cuando el rol vigente tenga el permiso correspondiente; la autorización del servidor sigue siendo obligatoria.

#### Scenario: Rol de solo lectura
- **WHEN** una persona con permiso de lectura pero sin permisos de escritura consulta stock o lotes
- **THEN** puede consultar y exportar datos permitidos, pero no se le presentan controles de ajuste, transferencia, creación, edición o eliminación sin autorización

#### Scenario: Rol con permisos parciales
- **WHEN** una persona tiene solo algunos permisos de escritura de la vista
- **THEN** se muestran únicamente las acciones correspondientes a esos permisos
