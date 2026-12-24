## Why

Quien clona el repositorio no puede entrar a la aplicación: el README indica que hace falta una cuenta y no explica que la demo funciona en local. Tampoco enumera la configuración ni muestra el producto. Las instrucciones para agentes, la descripción del producto y la configuración de OpenSpec se usan a diario, pero no están versionadas, y el índice de OpenSpec describe como pendientes propuestas ya archivadas.

## What Changes

- Mostrar la portada y el panel en el README, enlazar el sitio y la demo, y documentar las variables de entorno.
- Añadir `.env.example` con la configuración local lista para copiar.
- Versionar `AGENTS.md`, `PRODUCT.md`, `skills-lock.json`, la configuración de OpenSpec y los cambios de su adopción.
- Actualizar el índice de OpenSpec y la descripción del acceso en `PRODUCT.md`.
- Ignorar las herramientas locales de agentes y las capturas de navegador.

Queda fuera de alcance elegir una licencia y modificar los procedimientos de migración.

## Acceptance Criteria

- La demo se inicia en local con los valores de `.env.example`.
- Los enlaces locales del README existen y los comandos corresponden a `package.json`.
- Los archivos versionados no contienen secretos.

## Capabilities

El cambio documenta capacidades existentes.

## Impact

Documentación, `.env.example`, `.gitignore` y `docs/images/`.
