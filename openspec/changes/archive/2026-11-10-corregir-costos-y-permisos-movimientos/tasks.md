# Tasks

## 1. Costo de entrada

- [x] 1.1 Usar `unitCostCents` en el campo y en todos los valores iniciales/agregados del formulario; verificar que una regresión focalizada encuentra el mismo campo en los tres puntos.
- [x] 1.2 Añadir una prueba del contrato de campo y comprobar que el costo decimal capturado llega como `unitCostCents` al esquema de movimiento.

## 2. Acción por permiso

- [x] 2.1 Propagar `canCreate` desde la página, calculado con `CREATE_MOVEMENT`, hasta la barra y renderizar el formulario solo si es verdadero; probar admin y viewer.
- [x] 2.2 Añadir una prueba focalizada para asegurar que el botón de creación depende de `canCreate`, sin cambiar el control de autorización del servidor.

## 3. Verificación integrada

- [x] 3.1 Ejecutar pruebas focalizadas de movimientos/RBAC, `pnpm lint`, `pnpm typecheck` y `pnpm build`; validar este cambio con `openspec validate corregir-costos-y-permisos-movimientos --strict` y revisar `git diff --check`.

## Workflow follow-up

- Sincronizar la especificación y archivar el cambio después de completar las verificaciones; commitear únicamente este alcance y no hacer push.
