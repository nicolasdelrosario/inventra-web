# Design

El layout publica el contexto renderizado de usuario, empresa y rol dentro de la vista. Los clientes HTTP de la aplicación incluyen ese contexto y las rutas de la API lo comparan con la sesión resuelta de la cookie. La autorización existente sigue a cargo de la sesión. El cliente comprueba también el contexto al solicitar la exportación completa de una tabla. En reportes el enlace de descarga conserva la empresa del formulario.

Cuando cambia la sesión, un aviso sin datos de cuenta dispara una consulta de sesión en las pestañas abiertas. El layout confirma también al volver a la pestaña o restaurar una página. Una respuesta de conflicto de contexto impulsa la misma comprobación. Cuando hay una diferencia confirmada, un diálogo impide usar el espacio anterior y avisa antes de salir. El documento se vuelve a cargar tras confirmar.
