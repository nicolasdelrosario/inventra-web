## Why

Las pruebas de perfil y campos personalizados reciben una base PostgreSQL desechable, pero esperan que su esquema ya exista. En una base vacía la prueba de perfil falla durante la preparación y deja una conexión viva, de modo que una ejecución en serie queda detenida.

## What Changes

- Preparar las dos pruebas desde una base desechable vacía con el esquema actual de la aplicación.
- Limpiar únicamente los registros de la ejecución y cerrar conexiones, incluida la del servicio, también si falla la preparación o una aserción.
- Comprobar la espera por el bloqueo específico en la prueba de campos personalizados, con un plazo acotado.

## Capabilities

### New Capabilities

- `verificacion-integracion-local`: preparación y cierre reproducibles para los escenarios de perfil y campos personalizados.

## Impact

El alcance está en las pruebas y sus bases desechables de loopback. Se conservan las validaciones previas de nombre de base y autorización para preparar su esquema.
