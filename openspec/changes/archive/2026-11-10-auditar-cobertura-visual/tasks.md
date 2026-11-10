# Tasks

## 1. Cobertura y auditoría

- [x] 1.1 Crear matriz verificable de las 28 páginas y 404 con permisos, evidencia y estados pendientes.
- [x] 1.2 Auditar estados poblados de órdenes en entorno aislado y registrar resultados y límites.
- [x] 1.3 Priorizar hallazgos y documentar correcciones o verificaciones pendientes.

## Workflow follow-up

- Validar y archivar OpenSpec; revisar diff y crear commit limitado a la evidencia, sin push.

### Evidencia adicional

- Visor y dos empresas sintéticas en servidor y PostgreSQL aislados, a 390 px: reportes y notificaciones mostraron producto Norte sin producto Sur; exportación no visible y endpoint CSV respondió 403; auditoría mostró «Solo administradores pueden consultar la auditoría» sin tabla; etiquetas redirigió a login. No hubo desbordamiento global en los cinco recorridos comprobados.
- La base y servidor de esta prueba fueron eliminados. Esta prueba no cubre otros roles, anchos ni todos los estados.
- Órdenes sintéticas en borrador y enviado, cada una con una partida (cantidad 12, recibido 0 y costo 2500 céntimos): las ocho combinaciones de 390/1440 px y claro/oscuro mostraron los datos. Borrador mostró edición, guardar, enviar y cancelar; enviado mostró registrar recepción y pendiente 12. Se verificaron nombres de controles en el árbol de accesibilidad sin ejecutar mutaciones.
- En orden a 390 px la tabla medía 354 px dentro de un contenedor desplazable de 341 px; a 1440 px ambos medían 1022 px. No se midió desbordamiento global ni se inspeccionaron contraste o capturas de esta prueba. Se eliminó el clúster y copia aislados; otros roles, estados, acciones mutantes y dispositivos físicos siguen pendientes.
- No se confirmó un defecto visual nuevo en los escenarios poblados. Los hallazgos previos y su prioridad se conservan en `matriz.md`; las correcciones compartidas requieren alcance propio.
