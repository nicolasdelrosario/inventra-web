# campos-personalizados Specification

## Purpose

Permite que cada empresa defina campos adicionales y sus valores para entidades aprobadas, manteniendo validación y aislamiento sin imponer un modelo de datos prematuro.

## Requirements

### Requirement: Definiciones y valores aislados por empresa
El sistema SHALL permitir a administradores definir campos personalizados opcionales para productos de su empresa y asociar valores validados en servidor. Los tipos admitidos SHALL ser texto, número, fecha y booleano. Las definiciones y valores SHALL estar aislados por tenant.

#### Scenario: Definición y valor dentro del tenant
- **WHEN** un usuario autorizado crea una definición y guarda un valor en una entidad admitida de su empresa
- **THEN** el sistema SHALL validar ambos en servidor y conservar la asociación en esa empresa

#### Scenario: Acceso cruzado a campo personalizado
- **WHEN** un usuario intenta leer o modificar una definición o valor de otra empresa
- **THEN** el servidor SHALL denegar la operación sin exponer ni cambiar los datos

#### Scenario: Campo opcional de tipo admitido
- **WHEN** un administrador crea para un producto un campo opcional de tipo texto, número, fecha o booleano
- **THEN** el sistema SHALL aceptar la definición y validar los valores conforme al tipo seleccionado

#### Scenario: Usuario sin rol de administrador
- **WHEN** un usuario que no es administrador intenta crear o modificar una definición
- **THEN** el servidor SHALL denegar la operación sin cambiar la definición

### Requirement: Compatibilidad de datos al cambiar definiciones
El sistema SHALL impedir cambiar el tipo de una definición. SHALL impedir eliminar una definición mientras tenga valores asociados y conservar dichos valores.

#### Scenario: Cambio de tipo
- **WHEN** un administrador intenta cambiar el tipo de una definición
- **THEN** el sistema SHALL rechazar la operación y conservar el tipo original

#### Scenario: Borrado con valores existentes
- **WHEN** un administrador intenta eliminar una definición que tiene valores asociados
- **THEN** el sistema SHALL rechazar la operación y conservar la definición y todos sus valores
