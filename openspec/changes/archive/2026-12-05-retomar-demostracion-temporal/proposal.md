## Why

Una cookie todavía presente puede redirigir a una demo que ya venció. El inicio de sesión no enlaza al flujo para crear otra. Una nueva solicitud de inicio con una demo activa también puede reemplazar el espacio que el visitante usa.

## What Changes

- Resolver la sesión vigente al abrir `/demo` y ofrecer el flujo de inicio a visitantes sin sesión válida.
- Ofrecer acceso a la demo desde el inicio de sesión cuando esté disponible para la solicitud.
- Reutilizar la demo activa ante una solicitud de inicio repetida y mostrar su vencimiento en el área de trabajo.

## Capabilities

### Modified Capabilities

- `demostracion-temporal`: acceso, continuidad y vencimiento visible de la demo.

## Impact

Navegación pública, página de inicio de sesión, aviso de demo y controlador que crea la sesión temporal.
