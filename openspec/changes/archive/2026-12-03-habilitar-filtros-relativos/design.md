## Context

El backend ya admite expresiones como `0 days` o `-1 weeks`. La interfaz enviaba marcas de tiempo al cambiar el operador y los campos no tenían cómo editar una expresión relativa.

## Decisions

- Usar un editor compartido que envía un entero con signo y una unidad aceptada cuando la persona aplica el filtro.
- Conservar períodos de 1, 7 y 30 días. Cero empieza hoy y los valores negativos retroceden tantos períodos como indiquen. Mostrar la duración de las unidades en el editor.
- Calcular el intervalo desde el día civil de Lima, con fin exclusivo. En fechas de lote se compara el día UTC registrado. Para marcas de tiempo, PostgreSQL convierte la medianoche de Lima a su instante correspondiente.
- Devolver cero coincidencias para una expresión inválida. La persona puede corregirla en el editor o quitar el filtro.
