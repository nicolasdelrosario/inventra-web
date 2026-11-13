# Tasks

## 1. Actualizar la cobertura de acceso

- [x] 1.1 Confirmar que `POST /memberships/` devuelve 404 y verificar permisos del viewer en una ruta de membresías vigente con `TEST_DATABASE_URL` apuntando a PostgreSQL efímero; `tests/access.integration.test.ts` pasó en PostgreSQL 16 desechable.
