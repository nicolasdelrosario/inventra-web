# Design

El layout consulta las membresías activas en paralelo con los datos del usuario y muestra el enlace en el menú de cuenta cuando existe otra empresa elegible. El enlace abre un documento nuevo para liberar el bloqueo del menú dentro de la navegación móvil. El selector reutiliza la consulta en el servidor y no depende de un permiso de administración de la empresa. El proxy permite el selector a una sesión con empresa y el servidor comprueba la sesión real antes de mostrarlo.

La selección usa el endpoint existente que revalida la membresía y emite la cookie. El navegador abre el Resumen en un documento nuevo cuando la activación se confirma. El estado de error permanece junto a las opciones cuando la solicitud falla. Las opciones mantienen los componentes del sistema de diseño y ajustan nombres largos al ancho disponible.
