# Design

Las rutas incluyen una cabecera de confirmación después de que finalice la transacción. El valor identifica la orden, la acción y la revisión esperada. La aplicación exige la coincidencia completa y el estado HTTP de la acción. Los cuerpos de respuesta existentes siguen disponibles para los consumidores de la API.

El detalle refresca los datos cuando la confirmación se pierde. Si continúa en borrador, presenta el aviso junto a las acciones y lleva el foco al mensaje. La cabecera del detalle anuncia el estado que devuelve el servidor. La revisión sigue siendo la precondición de una eventual solicitud manual.

Playwright sustituye respuestas de la demo local y verifica el estado guardado en cada escenario.
