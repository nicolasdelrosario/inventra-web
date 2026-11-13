## Context

Ver `proposal.md` y la delta de `acceso-y-membresias`. La especificación principal ya exige validar sesión en API/SSR, permitir onboarding sin empresa y rechazar JWT obsoletos. La auditoría debe seguir siendo exclusivamente admin según `auditoria-cambios`; este cambio no la amplía.

## Goals / Non-Goals

**Goals:** Hacer coherentes las transiciones de rutas con la validación del servidor; eliminar la divulgación de credenciales demo; aplicar la política aprobada de email y cuotas compartidas.

**Non-Goals:** Cambiar permisos, abrir registro público, fusionar cuentas, imponer unicidad normalizada antes de auditar colisiones, confiar en headers arbitrarios de IP, o probar contra bases compartidas o reales.

## Decisions

- Usar el mismo criterio de validez de sesión para SSR y API; una sesión inválida debe limpiar/ignorar cookie y no volver al dashboard como autenticada. Alternativa descartada: confiar en la mera presencia del JWT, que reproduce el bucle.
- Mantener la lectura de auditoría restringida a administradores conforme al spec existente, sin reinterpretar `Manager` como administrador.
- Política aprobada: login 5 fallos por email normalizado+IP y 50 por IP por ventana móvil de 15 minutos; registro (si se habilita) 5 intentos/IP/hora. Login correcto no reinicia contadores, rechazo no extiende ventana y las respuestas 429 llevan `Retry-After` sin revelar existencia. Se reutiliza PostgreSQL y locks transaccionales para coordinar instancias.
- Demo: la solución debe retirar credenciales fijas del contenido público y desactivar o aislar el acceso hasta confirmar la naturaleza de la cuenta y los datos. No se presume que la cuenta publicada sea real ni se debe intentar autenticarla durante pruebas.
- Email: case-insensitive; normalizar nuevas altas y búsquedas. El despliegue acordado inicia con una base vacía y sin importar usuarios previos, por lo que no requiere auditar colisiones históricas. Si se decide importar cuentas antiguas, auditar antes de añadir una restricción persistente de unicidad normalizada. Búsquedas ambiguas fallan genéricamente sin mutar cuentas.
- IP: solo usar la fuente definida por `TRUSTED_PROXY_IP_HEADER` cuando el despliegue la configure; no leer `X-Forwarded-For` ni inventar una IP. Sin origen confiable, las cuotas por IP no pueden aplicarse; documentar este límite y no declarar el despliegue listo.
- Acceso cerrado: retirar el endpoint público de registro; el control de registro queda especificado para una eventual habilitación, no implementado como flujo activo.
- Ejecutar pruebas integradas solo con base local desechable, creada para la prueba y destruible al terminar; nunca apuntar a producción ni a una base compartida.

## Risks / Trade-offs

- [Redirección incorrecta puede bloquear onboarding] → conservar las rutas de cuenta sin empresa y probar el flujo end-to-end.
- [Cuenta demo puede contener datos reales] → no acceder ni mutar la cuenta; retirar la divulgación pública y aislar el acceso.
- [Una futura importación podría introducir emails duplicados] → si se importan cuentas antiguas, auditar y aprobar resolución antes de cualquier restricción de unicidad.
- [Límites insuficientes o excesivos] → decisión de política pendiente antes de implementación/despliegue.

## Migration Plan

Primero inspeccionar los flujos y probar en DB local desechable. El despliegue acordado parte de una base vacía sin importar usuarios existentes. Si cambia esa decisión y se importan cuentas, auditar colisiones antes de añadir índices o restricciones normalizadas. Rollback: revertir cambios de rutas/configuración y mantener demo pública desactivada; no revertir datos mediante fusiones automáticas.

## Open Questions

- ¿Qué proveedor/proxy confiable se configurará para entregar IP al servidor?
