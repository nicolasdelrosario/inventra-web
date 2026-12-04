## 1. Implementación

- [x] 1.1 Expresar los valores predeterminados del kardex con SQL y comprobar que el DDL completo coincide con la referencia.
- [x] 1.2 Añadir una prueba de regresión de la exportación que corra con la suite habitual.

## 2. Verificación

- [x] 2.1 Ejecutar las integraciones que usan PostgreSQL local en bases vacías y sin precarga. Pasaron las 19 integraciones con PostgreSQL y las pruebas HTTP de recuperación y del adaptador S3 local.
- [x] 2.2 Ejecutar lint, verificación de tipos, pruebas y build. Validar y archivar el cambio en OpenSpec.
