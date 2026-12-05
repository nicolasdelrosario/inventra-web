## Decisions

La ficha comprueba la forma de los metadatos y reutiliza el reintento del listado. La API identifica el archivo solo al terminar la lectura y el navegador coteja esa identidad con la solicitud antes de comprobar la sesión y entregar la descarga. El almacenamiento compara los bytes recibidos con la longitud declarada cuando se conoce.
