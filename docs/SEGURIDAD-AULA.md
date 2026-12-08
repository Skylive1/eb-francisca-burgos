# Seguridad y pruebas del aula virtual

## Cambios del 8 de diciembre de 2026

Las dos migraciones de diciembre se aplicaron por el editor SQL del proyecto del colegio sobre el esquema existente. No deben volver a ejecutarse sobre esa misma base. Antes de usar `db push`, conciliar el historial de migraciones de la CLI con lo que ya está instalado. Estos archivos no reconstruyen desde cero todo el esquema histórico.

La aplicación usa la URL y la clave publicable de Supabase. La clave de servicio permanece en el servidor. La función desplegada `aula-segura` recibe el ingreso por cédula y comprueba la identidad y el rol administrativo para cambios de cuenta. El ingreso por correo usa Supabase Auth. Los administradores deben verificar la identidad antes de aprobar un correo o una contraseña y entregar la nueva clave por un canal privado.

Las políticas limitan los datos por usuario, matrícula y docente. Las entregas y los documentos de inscripción usan enlaces firmados de dos minutos. Las URL públicas antiguas se convierten en rutas al abrirlas. La calificación, notificación y auditoría de una tarea se confirman en una transacción. Realtime ya incluía notificaciones y auditoría.

## Verificación reproducible

- Ejecutar `npm run build` y `node --test tests/security.test.cjs`. La segunda orden usa dobles de prueba para Auth, Storage y la función.
- Con Node 22 o posterior, ejecutar `node --env-file=.env.local tests/public-access.mjs`. Solo necesita VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY. Comprueba la denegación de acceso anónimo sin descargar registros.
- Ejecutar por separado `tests/roles.sql` y `tests/extra.sql` completos en el editor SQL con permisos de administración. Ambos terminan en ROLLBACK y requieren el esquema instalado. No seleccionar fragmentos.
- Para comprobar la experiencia completa, usar cuentas de ensayo en un entorno de pruebas. Entrar por ambas vías, subir y retirar una entrega sin calificar, calificarla, verificar el aviso en otra sesión, abrir el archivo y comprobar que un tercero no pueda leerlo. Probar la aprobación y el rechazo con cuentas desechables.

## Alcance

Las solicitudes de cambio son el flujo de la interfaz escolar. Las opciones de autoservicio del proveedor Auth se administran por separado. Los cuestionarios todavía calculan la puntuación en el cliente. La vista de un recurso indica apertura, no lectura efectiva. La identidad del dispositivo se estima con datos del navegador. Revisar las cuentas privilegiadas existentes y los registros históricos de acceso por la exposición previa.

[Diagramas del aula](diagramas/Diagramas-aula.pdf) · [Flujo editable](diagramas/flujo.mmd) · [Modelo editable](diagramas/entidad-relacion.mmd)
