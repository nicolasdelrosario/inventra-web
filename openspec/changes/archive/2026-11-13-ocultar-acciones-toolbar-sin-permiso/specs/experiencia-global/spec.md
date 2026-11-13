# Spec Delta

## MODIFIED Requirements

### Requirement: Acciones visibles según permisos efectivos
Las vistas protegidas MUST mostrar affordances de escritura solo cuando el rol vigente tenga el permiso correspondiente; la autorización del servidor sigue siendo obligatoria.

#### Scenario: Rol de solo lectura
- **WHEN** una persona con permiso de lectura pero sin permisos de escritura consulta stock o lotes
- **THEN** puede consultar y exportar datos permitidos, pero no se le presentan controles de ajuste, transferencia, creación, edición o eliminación sin autorización

#### Scenario: Rol con permisos parciales
- **WHEN** una persona tiene solo algunos permisos de escritura de la vista
- **THEN** se muestran únicamente las acciones correspondientes a esos permisos

#### Scenario: Viewer consulta listados de productos
- **WHEN** una persona con rol viewer, sin permisos efectivos para crear o eliminar productos, consulta el listado
- **THEN** no se presentan las acciones «Nuevo producto» ni eliminación; sí permanecen disponibles las acciones de lectura y exportación permitidas

#### Scenario: Administrador consulta listados de productos
- **WHEN** una persona administradora con permisos efectivos de creación y eliminación consulta el listado
- **THEN** se presentan las acciones de escritura autorizadas

#### Scenario: Acciones en pantalla estrecha
- **WHEN** una persona autorizada o viewer consulta los listados en una pantalla estrecha
- **THEN** las acciones visibles respetan los mismos permisos y el toolbar conserva su comportamiento responsive sin desbordamiento causado por controles ocultos
