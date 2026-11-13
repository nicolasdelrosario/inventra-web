## Why

Evitar bloqueos de navegación y exposiciones en los flujos de autenticación, cerrando brechas de sesión y del acceso público de demostración. La auditoría encontró inconsistencias entre el contrato vigente y la experiencia observable.

## What Changes

- Reconciliar rutas login/dashboard con la validación de cuenta y membresía, incluso ante cookies con JWT revocado o antiguo.
- Mantener el acceso a auditoría exclusivamente para administradores conforme a la especificación vigente.
- Aplicar cuotas compartidas aprobadas para login; mantener registro público cerrado y especificar la cuota que regirá si se habilita.
- Eliminar la exposición pública de credenciales fijas de demostración, aislando o desactivando de forma segura el acceso público sin presuponer que las credenciales actuales son reales.
- Aplicar identidad de email insensible a mayúsculas sin fusionar cuentas. Para el despliegue acordado sobre una base vacía sin importar usuarios previos, no aplica auditar colisiones históricas.
- Preservar onboarding de cuentas válidas aún sin empresa y rechazo de JWT emitidos antes del restablecimiento de contraseña.

## Capabilities

### New Capabilities

### Modified Capabilities
- `acceso-y-membresias`: comportamiento coherente de sesión y navegación, límites de autenticación, exposición segura de demo e identidad de email.

## Impact

Flujos de autenticación, middleware/SSR y rutas protegidas; registro y acceso demo; persistencia/validación de identidad de email; pruebas de integración ejecutadas únicamente sobre una base de datos local desechable. Sin cambio de esquema destructivo antes de decisión aprobada.
