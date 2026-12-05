## Why

El editor impide borrar el RUC y el correo aunque sean opcionales. Además, intentar guardar un contacto que ya está en uso deja un mensaje genérico de error interno.

## What Changes

- Admitir el borrado explícito de datos opcionales y validar el formato de los datos informados tras recortar sus extremos.
- Informar si el RUC o el correo ya está en uso y conservar lo escrito al corregir o reintentar.
- Mantener los permisos de Configuración, los formatos vigentes y las restricciones de unicidad.

## Capabilities

### Modified Capabilities

- `experiencia-global` especifica la edición y recuperación de los datos de la empresa activa.

## Impact

Cambian la validación compartida de alta y edición, la traducción de errores de escritura y el formulario de Configuración. Las pruebas cubren validación, persistencia y recuperación en navegador.
