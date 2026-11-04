## 1. Acuerdo de dominio
- [ ] 1.1 Acordar método de costeo, origen/vigencia del costo, tratamiento de legado, devoluciones y ajustes.
- [ ] 1.2 Acordar precisión/redondeo en céntimos, granularidad temporal e inventario por almacén/lote.
- [ ] 1.4 Evaluar el caso actual de entrada por 100 céntimos seguida de salida por 200, que produce saldo de valor negativo; acordar su tratamiento y una prueba de integración sin imponer un método de valoración.
- [x] 1.3 Revisar expresamente la incompatibilidad con la regla vigente de omisión y actualizar la spec principal solo tras aprobación. La revisión confirma que cualquier valoración nueva entra en conflicto con la omisión vigente; no se modifica la spec principal ni se implementa hasta recibir aprobación expresa.
## 2. Validación e implementación posterior
- [ ] 2.1 Definir escenarios de tenant, permisos, datos incompletos y coherencia stock/kardex antes de autorizar implementación.
- [ ] 2.2 Solo tras aprobación separada, implementar y ejecutar pnpm lint, pnpm typecheck y pruebas focalizadas existentes.
