## Why

El alta guarda la empresa y después activa su sesión. Si la activación falla, el botón de creación permite repetir el alta y dejar empresas duplicadas.

## What Changes

- Mostrar el nombre de la empresa guardada y permitir que se reintente únicamente su activación.
- Retomar el alta desde el selector si la persona recarga la página con una empresa disponible y una sesión pendiente de activar.
- El alcance cubre el alta y la activación desde la interfaz. La API de creación y las reglas de membresía conservan su contrato.

## Capabilities

### Modified Capabilities

- `experiencia-acceso` incorpora la recuperación de la activación después del alta.

## Impact

Cambia el formulario de creación, el flujo de activación y el destino de una recarga. La prueba de navegador provocará un fallo temporal de activación y comprobará que la cuenta conserva una única empresa.
