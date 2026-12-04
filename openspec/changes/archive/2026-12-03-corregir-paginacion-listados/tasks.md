## 1. Paginación y filtros

- [x] 1.1 Compartir límites y valores predeterminados en las lecturas de listados, conservando el límite interno de exportación.
- [x] 1.2 Sincronizar filtros con la URL y reiniciar la página cuando cambien filtros u orden.
- [x] 1.3 Mostrar una acción recuperable cuando la página deja de existir.
- [x] 1.4 Desempatar el orden de los listados por identificador.

## 2. Verificación

- [x] 2.1 Probar entradas inválidas, navegación, filtros y exportación completa en listados locales.
- [x] 2.2 Ejecutar las comprobaciones del proyecto y archivar el cambio.

Se verificaron las entradas inválidas, la recuperación por teclado en móvil, el historial de navegación y los cambios de filtro, operador y orden. Tres páginas con fechas empatadas pasaron de 28 a 30 productos distintos. El CSV conservó 1000 coincidencias y avisó del truncamiento. Pasaron las pruebas, las integraciones focalizadas de PostgreSQL, el lint, el chequeo de tipos y la compilación.
