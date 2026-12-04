## MODIFIED Requirements

### Requirement: Privacidad de filtros y exportaciones
Las consultas y exportaciones MUST restringirse a la empresa activa y permisos de servidor, conforme a `validar-aislamiento-multiempresa` y `asegurar-acceso-y-membresias`. El servidor MUST limitar las filas de exportación completa a las columnas de datos autorizadas del listado.

#### Scenario: Identificador de otra empresa en filtros
- **WHEN** un filtro o solicitud de exportación referencia entidades ajenas
- **THEN** el sistema MUST omitirlas o rechazar la solicitud sin revelar información entre empresas

#### Scenario: Rol sin permiso para el listado
- **WHEN** un usuario solicita exportar un listado para el cual no tiene permiso de lectura
- **THEN** el servidor MUST rechazar la solicitud sin devolver sus filas

#### Scenario: Columnas autorizadas del listado
- **WHEN** una persona exporta todos los resultados de una tabla a la que tiene acceso
- **THEN** el servidor MUST enviar únicamente los valores exportables de las columnas de datos para ese recurso, con las listas de etiquetas u opciones reducidas a sus textos exportados
