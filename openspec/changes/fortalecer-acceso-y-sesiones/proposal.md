## Why

Evitar bloqueos de navegación y exposiciones en los flujos de autenticación, cerrando brechas de sesión y del acceso público de demostración. La auditoría encontró inconsistencias entre el contrato vigente y la experiencia observable.

## What Changes

- Reconciliar rutas login/dashboard con la validación de cuenta y membresía, incluso ante cookies con JWT revocado o antiguo.
- Mantener el acceso a auditoría exclusivamente para administradores conforme a la especificación vigente.
- Definir protección compartida contra abuso de login y registro, con parámetros pendientes de decisión explícita.
- Eliminar la exposición pública de credenciales fijas de demostración, aislando o desactivando de forma segura el acceso público sin presuponer que las credenciales actuales son reales.
- Resolver mediante decisión explícita la identidad de email insensible a mayúsculas y la gestión de duplicados, sin migración destructiva implícita.
- Preservar onboarding de cuentas válidas aún sin empresa y rechazo de JWT emitidos antes del restablecimiento de contraseña.

## Capabilities

### New Capabilities

### Modified Capabilities
- `acceso-y-membresias`: comportamiento coherente de sesión y navegación, límites de autenticación, exposición segura de demo e identidad de email.

## Impact

Flujos de autenticación, middleware/SSR y rutas protegidas; registro y acceso demo; persistencia/validación de identidad de email; pruebas de integración ejecutadas únicamente sobre una base de datos local desechable. Sin cambio de esquema destructivo antes de decisión aprobada.
