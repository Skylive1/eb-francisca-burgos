# Seguridad y pruebas del aula virtual

## Cambios del 8 de diciembre de 2026

Las migraciones de diciembre se aplicaron por el editor SQL del proyecto del colegio sobre el esquema existente. No deben volver a ejecutarse sobre esa misma base. Antes de usar `db push`, conciliar el historial de migraciones de la CLI con lo que ya está instalado. Estos archivos no reconstruyen desde cero todo el esquema histórico.

La aplicación usa la URL y la clave publicable de Supabase. La clave de servicio permanece en el servidor. La función desplegada `aula-segura` recibe el ingreso por cédula y comprueba la identidad y el rol administrativo para cambios de cuenta. El ingreso por correo usa Supabase Auth. Los administradores deben verificar la identidad antes de aprobar un correo o una contraseña y entregar la nueva clave por un canal privado.

Las políticas limitan los datos por usuario, matrícula y docente. Las entregas y los documentos de inscripción usan enlaces firmados de dos minutos. Las URL públicas antiguas se convierten en rutas al abrirlas. La calificación, notificación y auditoría de una tarea se confirman en una transacción. Realtime ya incluía notificaciones y auditoría.

## Lapsos y notas

La migración `20261208184500_lapsos.sql` ya se aplicó en el editor SQL. Administración y dirección pueden cambiar el valor de `active_terms`. Los docentes pueden consultarlo. Las políticas impiden que un docente inserte, cambie o elimine notas de lapsos cerrados, incluso desde otro cliente. Los estudiantes conservan la lectura autorizada. Para Revisión se permite la escritura docente cuando al menos un lapso ordinario está abierto. Administración conserva su capacidad de corrección.

La pantalla comprueba que el cambio de lapsos se haya guardado y detecta cambios simultáneos en la configuración. Al guardar notas envía las celdas editadas y avisa si alguna falla.

## Correo de los formularios

El portal solicita la preparación con `X-School-Delivery: browser` y envía desde el navegador con la plantilla original de EmailJS. Admisiones informa por separado del registro y del aviso. Si se confirmó el registro, evitar una segunda solicitud. La plantilla determina el destinatario.

Los identificadores públicos se pueden sustituir con `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID` y `EMAILJS_PUBLIC_KEY`. Mantener cualquier clave privada fuera del navegador y de Git. Los clientes que omiten la cabecera dependen del permiso de envío desde servidor. EmailJS rechazó esa vía con 403 durante la prueba. Se conservó la restricción del proveedor.

## Verificación reproducible

- Ejecutar `npm run build`, `node --test tests/*.test.cjs` y `node tests/local-api.mjs`. La segunda orden usa dobles de prueba para Auth, Storage y la función.
- Con Node 22 o posterior, ejecutar `node --env-file=.env.local tests/public-access.mjs`. Solo necesita VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY. Comprueba la denegación de acceso anónimo sin descargar registros.
- Ejecutar por separado `tests/roles.sql` y `tests/extra.sql` completos en el editor SQL con permisos de administración. Ejecutar también `tests/lapsos.sql` completo. Las pruebas revierten sus cambios y requieren el esquema instalado. No seleccionar fragmentos.
- Para comprobar la experiencia completa, usar cuentas de ensayo en un entorno de pruebas. Entrar por ambas vías, subir y retirar una entrega sin calificar, calificarla, verificar el aviso en otra sesión, abrir el archivo y comprobar que un tercero no pueda leerlo. Probar la aprobación y el rechazo con cuentas desechables.

## Alcance

Las solicitudes de cambio son el flujo de la interfaz escolar. Las opciones de autoservicio del proveedor Auth se administran por separado. Los cuestionarios todavía calculan la puntuación en el cliente. La vista de un recurso indica apertura, no lectura efectiva. La identidad del dispositivo se estima con datos del navegador. Revisar las cuentas privilegiadas existentes y los registros históricos de acceso por la exposición previa.

[Flujos verificados, modelos y alcance por módulo](diagramas/proyecto/README.md)
