# Tasks

## 1. Inspección y alcance

- [x] 1.1 Inspeccionar toolbar y acciones de productos más los toolbars relacionados de listados; identificar callers y permisos efectivos existentes, verificándolo contra los componentes y sus páginas consumidoras.

## 2. Visibilidad de acciones

- [x] 2.1 Condicionar cada acción de escritura afectada al permiso efectivo correspondiente y preservar las acciones de lectura/exportación permitidas; verificar con pruebas focalizadas admin frente a viewer.
- [x] 2.2 Verificar que la cobertura transversal no afecte toolbars sin acciones de escritura ni el comportamiento de autorización del servidor; ejecutar las pruebas pertinentes existentes.

## 3. Responsive y validación

- [x] 3.1 Comprobar el toolbar con y sin acciones de escritura en pantalla estrecha y escritorio, verificando que no haya desbordamiento ni cambios de accesibilidad. En navegador con datos sintéticos, admin y viewer en los cinco listados a 320, 768 y 1440 px; el permiso parcial de manager conserva únicamente «Editar» en almacenes.
- [x] 3.2 Ejecutar `pnpm lint` y `pnpm typecheck` y revisar el diff limitado a los controles afectados y sus pruebas.
