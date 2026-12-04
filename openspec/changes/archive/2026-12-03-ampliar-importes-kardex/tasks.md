## 1. Persistencia y cálculo

- [x] 1.1 Ampliar las columnas monetarias y mantener el cálculo exacto de entradas, salidas y transferencias.
- [x] 1.2 Conservar la precisión en las lecturas, la exportación y la valoración interna.

## 2. Registro de movimientos

- [x] 2.1 Validar el rango del costo unitario y conservar los datos del formulario al reintentar.

## 3. Verificación

- [x] 3.1 Verificar la migración con historial previo y los movimientos de valor grande en PostgreSQL local.
- [x] 3.2 Verificar consultas, CSV, formato monetario y recuperación del formulario. Ejecutar las comprobaciones del proyecto.

La migración conservó 10 236 filas en dos bases locales. Se verificaron las salidas, transferencias, lotes y recepciones de compra con PostgreSQL. En el navegador se comprobó un reintento, la descarga de CSV y el importe completo del resumen en pantallas de 320, 390 y 1280 píxeles. Las pruebas, el lint, el chequeo de tipos y la compilación pasaron.
