## Context

Ver `proposal.md` y la delta de `acceso-y-membresias`. La especificación principal ya exige validar sesión en API/SSR, permitir onboarding sin empresa y rechazar JWT obsoletos. La auditoría debe seguir siendo exclusivamente admin según `auditoria-cambios`; este cambio no la amplía.

## Goals / Non-Goals

**Goals:** Hacer coherentes las transiciones de rutas con la validación del servidor; eliminar la divulgación de credenciales demo; preparar decisiones seguras y verificables sobre cuota e identidad.

**Non-Goals:** Cambiar permisos o definir niveles/ventanas numéricas de cuota sin aprobación; normalizar ni fusionar datos de email sin inventario y plan aprobados; probar contra bases compartidas o reales.

## Decisions

- Usar el mismo criterio de validez de sesión para SSR y API; una sesión inválida debe limpiar/ignorar cookie y no volver al dashboard como autenticada. Alternativa descartada: confiar en la mera presencia del JWT, que reproduce el bucle.
- Mantener la lectura de auditoría restringida a administradores conforme al spec existente, sin reinterpretar `Manager` como administrador.
- No fijar ahora límites de tasa: quedan pendientes la política de valores, ventana y dimensión de agrupación; la implementación deberá usar mecanismo compartido, no estado aislado por proceso.
- Demo: la solución debe retirar credenciales fijas del contenido público y desactivar o aislar el acceso hasta confirmar la naturaleza de la cuenta y los datos. No se presume que la cuenta publicada sea real ni se debe intentar autenticarla durante pruebas.
- Email: decisión pendiente sobre canonicalización/case identity, índice/constraint y flujo de resolución de colisiones existentes. No aplicar conversión destructiva ni migración automática.
- Ejecutar pruebas integradas solo con base local desechable, creada para la prueba y destruible al terminar; nunca apuntar a producción ni a una base compartida.

## Risks / Trade-offs

- [Redirección incorrecta puede bloquear onboarding] → conservar las rutas de cuenta sin empresa y probar el flujo end-to-end.
- [Cuenta demo puede contener datos reales] → no acceder ni mutar la cuenta; retirar la divulgación pública y aislar el acceso.
- [Colisiones de email pueden impedir constraint único] → inventariar duplicados y aprobar resolución antes de cualquier migración.
- [Límites insuficientes o excesivos] → decisión de política pendiente antes de implementación/despliegue.

## Migration Plan

Primero inspeccionar los flujos y probar en DB local desechable. Desplegar cambios de comportamiento compatibles; cualquier cambio de identidad/índice queda bloqueado hasta aprobar y ensayar el plan de colisiones. Rollback: revertir cambios de rutas/configuración y mantener demo pública desactivada; no revertir datos mediante fusiones automáticas.

## Open Questions

- ¿Qué límites, ventanas, clave(s) de agrupación, duración de bloqueo y respuestas se aprueban para login y registro?
- ¿El email será identidad insensible a mayúsculas y qué procedimiento aprobado resolverá colisiones preexistentes antes de imponer unicidad normalizada?
- ¿Debe demo quedar desactivada públicamente o habilitarse posteriormente mediante acceso aislado con datos sintéticos? Confirmar antes de cualquier uso de la cuenta actual.
