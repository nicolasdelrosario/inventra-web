# Aislamiento multiempresa Specification

## Purpose

Esta capacidad evita que una empresa acceda o manipule recursos asociados a otra dentro de Inventra, protegiendo consultas y operaciones multiempresa.

## Requirements

### Requirement: Empresa activa de sesión como límite de confianza
El sistema MUST derivar la empresa efectiva de una sesión autenticada y vigente y MUST NOT aceptar un identificador de empresa enviado por el cliente como autoridad para consultas o escrituras.

#### Scenario: Cliente intenta cambiar la empresa de una mutación
- **WHEN** la solicitud incluye un `companyId` distinto de la empresa activa de la sesión
- **THEN** el servidor ignora o rechaza ese valor y no accede ni modifica datos de la empresa indicada por el cliente

### Requirement: Aislamiento de consultas
El sistema MUST limitar listados, búsquedas, detalles, conteos y exportaciones al tenant activo y MUST NOT revelar contenido ni existencia de registros pertenecientes a otro tenant.

#### Scenario: Consultar un identificador de otra empresa
- **WHEN** un usuario solicita un recurso por ID que pertenece a otra empresa
- **THEN** el servidor devuelve el resultado de recurso no accesible sin divulgar contenido ni confirmar su existencia

### Requirement: Integridad de referencias entre tenants
Antes de persistir una operación, el sistema MUST validar que cada recurso relacionado —incluidos producto, variante, almacén, lote, categoría, proveedor y etiqueta cuando correspondan— pertenece al tenant activo y que las relaciones entre ellos son válidas.

#### Scenario: Referencia ajena en una operación de inventario
- **WHEN** una operación incluye una referencia inexistente, incompatible o perteneciente a otra empresa
- **THEN** se rechaza la operación y no se crea ni modifica ningún recurso relacionado

### Requirement: Atomicidad ante referencias inválidas
El sistema MUST asegurar que una solicitud con alguna referencia inválida no deja cambios parciales en registros de dominio, existencias, lotes, movimientos ni kardex.

#### Scenario: Error de validación en una operación compuesta
- **WHEN** cualquier referencia de una operación compuesta falla su validación
- **THEN** ninguna escritura de la operación queda persistida y los saldos de inventario permanecen sin cambios

### Requirement: Cobertura de todas las rutas de dominio
El sistema MUST aplicar estas garantías a los callers de servicios de dominio que consultan o mutan recursos multiempresa, incluidos productos, variantes/opciones, categorías, unidades, proveedores, almacenes, etiquetas, lotes, stock, movimientos, kardex y pedidos/ítems.

#### Scenario: Caller de servicio omite el tenant
- **WHEN** una ruta de dominio ejecuta una operación con referencias multiempresa
- **THEN** el servicio valida tenant y relaciones usando el contexto de empresa autenticado, incluso si el cliente omite o manipula campos de empresa

### Requirement: Comprobar el contexto del espacio abierto

Las operaciones de la interfaz que envían el contexto de una vista protegida MUST compararlo con la sesión resuelta en el servidor. El contexto de la vista SHALL servir para detectar solicitudes desactualizadas y los permisos SHALL derivarse de la sesión.

#### Scenario: Operación de una pestaña desactualizada

- **WHEN** una solicitud operativa o de exportación indica un contexto distinto del de la sesión compartida
- **THEN** el servidor MUST rechazarla antes de leer o modificar datos para esa operación

#### Scenario: Solicitud en contexto actual

- **WHEN** el contexto de la vista coincide con la sesión
- **THEN** el servidor SHALL aplicar los permisos y el aislamiento de empresa vigentes
