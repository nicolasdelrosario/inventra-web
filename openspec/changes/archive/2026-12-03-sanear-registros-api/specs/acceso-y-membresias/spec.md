## ADDED Requirements

### Requirement: Registro técnico seguro de errores de API

El manejador compartido MUST registrar fallos internos de API con el código, el método y la ruta registrada. El registro MUST excluir el cuerpo, los encabezados, los valores de URL y la excepción original.

#### Scenario: Petición rechazada por validación

- **WHEN** el servidor detecta un cuerpo inválido
- **THEN** responde con el error de validación y el manejador no vuelca la petición al registro

#### Scenario: Excepción durante una operación

- **WHEN** una operación falla con una excepción inesperada que contiene datos sensibles
- **THEN** responde con un error genérico y registra solo los metadatos de diagnóstico permitidos
