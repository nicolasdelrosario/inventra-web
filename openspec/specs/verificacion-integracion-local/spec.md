# Verificación de integración local Specification

## Purpose

Permite repetir las pruebas de integración de perfil y campos personalizados en PostgreSQL desechable, cerrar las conexiones y retirar los datos de cada ejecución.

## Requirements

### Requirement: Preparación de pruebas de perfil y campos personalizados

Las pruebas de integración de perfil y campos personalizados SHALL ejecutar sus casos con el esquema actual en una base PostgreSQL desechable validada. En una base vacía SHALL preparar el esquema automáticamente. En una base con tablas SHALL comprobar las tablas requeridas antes de crear datos de prueba.

#### Scenario: Ejecución local desde una base vacía
- **WHEN** se ejecutan los casos con la autorización explícita y la base de loopback esperada está vacía
- **THEN** ambas pruebas SHALL crear el esquema, ejecutar sus comprobaciones y cerrar las conexiones al terminar

#### Scenario: Base no compatible o aserción fallida
- **WHEN** la base ya tiene un esquema incompatible o una comprobación falla durante una prueba
- **THEN** el proceso SHALL terminar con el error, cerrar las conexiones y limitar la limpieza a los registros creados por el caso
