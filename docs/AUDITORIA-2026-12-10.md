# Auditoría funcional y de seguridad del colegio
10 de diciembre de 2026 · Web pública, administración, profesores y estudiantes

> Actualización posterior. Las tres migraciones y la función ya se instalaron en Francisco. Se retiró la pausa de Vercel. Consulta el [registro de instalación](INSTALACION-2026-12-10.md) antes de seguir los pasos históricos de este informe.

**Resultado de la auditoría previa al despliegue.** La versión corregida compila en ambas copias y pasa las pruebas locales. El sitio publicado sigue en la versión anterior. Quedan pendientes la rotación de una clave, la instalación coordinada de tres migraciones y la verificación con sesiones autorizadas. No se enviaron correos, no se crearon cuentas ni se modificó la base del colegio. Los módulos retirados de retos y cafetín quedan fuera.

## Seguridad prioritaria

1. **Revocar la antigua clave de Gemini.** Se confirmó su presencia en una compilación local anterior. Debe tratarse como expuesta. No se comprobó uso indebido. Revisar consumo, límites y archivos publicados o almacenados en caché. Crear otra clave solo para el servidor. El nuevo paquete web y sus archivos comprimidos se revisaron contra el valor anterior y no lo contienen.
2. **Proteger Bienestar y las evaluaciones.** La nueva política reserva la lectura de los reportes al equipo administrativo. Los mensajes dejaron de enviarse a Gemini. La nueva tabla de soluciones y la corrección en PostgreSQL impiden que un estudiante lea la clave de su prueba o envíe una nota elegida por él. Estas protecciones de base siguen pendientes de instalación.
3. **Verificar permisos y archivos en Francisco.** Solo se pudo consultar desde fuera. Revisar cuentas privilegiadas, registro libre de Auth, políticas históricas y funciones anteriores, incluidas `clever-action` y `admin-change-password`. Retirar las que sobren después de comprobar sus consumidores. Revisar límites y protección contra abuso de formularios y subidas públicas. El límite del tutor es por proceso y usuario.

## Web pública

| Módulo | Corrección o comprobación | Alcance pendiente |
|---|---|---|
| Inicio, Nosotros, Academia, navegación, privacidad y términos | Se renderizaron nueve rutas públicas en total y se comprobaron los enlaces internos. Se conservó la identidad visual. | Confirmar la dirección completa de la sede y el contenido institucional. |
| Actualidad y noticias | La portada distingue una consulta fallida de una lista vacía. Se eliminaron noticias ficticias. Se probó el tratamiento de respuestas simuladas. | Validar una publicación real desde administración. |
| Contacto | Validación y preparación de EmailJS verificadas. Se simularon respuestas en Chrome. | Sigue aplazado el envío en navegador y la recepción institucional. |
| Admisiones | Registro separado del aviso de correo. Administración puede consultar las solicitudes por separado. Se probaron casos simulados y la inserción SQL aislada. | Comprobar registro, consulta y aviso con autorización. |
| Inscripción | Se revisaron adjuntos, reintentos, confirmación y descarga de la planilla PDF. Se retiraron instrucciones de pago ficticias. La nueva política limita los nombres de documentos. | Confirmar requisitos y medios de pago oficiales. Probar archivos privados reales y limpiar posibles cargas huérfanas después de fallos. |
| Acceso al aula | Pruebas de enrutamiento por rol, rechazo de perfiles retirados y fallos de conexión. Salir conserva preferencias y registros locales. | Validar correo, cédula, recuperación de acceso y cambio de cuenta en el proveedor real. |

## Administración

Se recorrieron las doce vistas en Chrome a 390 y 1440 píxeles, con temas claro y oscuro y datos ficticios. Se comprobó navegación, apertura de editores y manejo de errores. La demostración de solo lectura no acredita escrituras reales.

| Vista | Resultado y límites |
|---|---|
| Inicio | Se comprobaron pendientes, búsqueda, cifras, gráficos, historial, informe y CSV. Contrastar los totales con el colegio antes de cerrar un período. |
| Usuarios | Directorio paginado. Se distinguen cambios parciales de correo, perfil o contraseña. La función actualizada verifica quién puede restablecer claves o eliminar cuentas de profesores y alumnos. Pruebas con dobles de Auth, sin eliminar usuarios reales. |
| Clases | La edición de una materia y los cambios de matrícula se guardan juntos. Las pruebas SQL cubren permisos, cambios concurrentes y reversión ante errores. |
| Boletines | Se revisaron la apertura, los cálculos académicos y la descarga de un PDF de ejemplo desde el aula. Falta impresión física y cotejo con expedientes oficiales. |
| Inscripciones | Consultas de admisión separadas de expedientes. Listado paginado y cambio de estado condicionado al estado anterior. Falta confirmar la apertura de documentos con una sesión real. |
| Noticias y eventos | Listado paginado, confirmación de cambios y formulario limpio después de editar. El botón de guardado espera a que termine la carga. Falta probar el almacenamiento remoto. |
| Vlog | Publicaciones y filtros reales en el código. Chrome comprobó el filtrado con dos registros simulados. Las marcas personales duran mientras la sección permanece abierta. |
| Finanzas | Historial remoto paginado, importes por estado, fechas de Caracas y comprobantes con firma temporal. La prueba SQL permite reportar, impide autoaprobar y bloquea el historial ajeno. Revisar pagos antiguos, duplicados y conciliación antes de certificar solvencias. La devolución conserva la referencia en el concepto. |
| Bienestar | Listado paginado, nombre oculto cuando se solicita y notas internas separadas. La base conserva el identificador. Se verificó que el estudiante no pueda leer notas en el esquema de prueba. Falta comprobar recepción y seguimiento entre sesiones. |
| Inventario | Se probaron préstamos duplicados, mantenimiento y conflictos de almacenamiento. Los datos quedan en el navegador por cuenta. |
| Becas | Se probó el filtro de aprobaciones y la separación por cuenta. También depende del navegador. |
| Perfil | Se revisaron navegación, sesión y validaciones de cambios de acceso. Falta verificar edición, avatar y aprobación de credenciales con cuentas de ensayo. |

**Resguardo local.** Inventario y Becas carecen de sincronización entre equipos y de respaldo central. Separar claves por cuenta evita mezclar listados en la interfaz. Quien tenga acceso al perfil del navegador podría leer su almacenamiento. Los registros compartidos antiguos no se borraron ni se asignaron automáticamente. Exportarlos y conciliarlos antes de limpiar el navegador. Se conservaron dos rutas antiguas sin uso en `backend/historico` de la carpeta original, fuera de la compilación.

## Profesor y estudiante

| Módulo | Evidencia |
|---|---|
| Panel, agenda, calendario y búsqueda | Chrome recorrió ambos roles a 320, 390, 768, 1024 y 1440 píxeles. Se probaron temas, navegación, redirección, recuperación de errores y salida. Las fechas escolares se interpretan en Caracas. |
| Materias, lecciones y materiales | Se revisaron apertura y permisos por matrícula y docente. Las operaciones de edición y publicación requieren confirmación. Falta comprobar multimedia y descargas privadas en el servicio real. |
| Tareas y entregas | Se simuló publicar, adjuntar un PDF, calificar y actualizar pendientes. La base aislada probó separación por rol. Queda la entrega simultánea desde dos sesiones reales. |
| Cuestionarios | Pruebas de claves ocultas, versión, respuestas y corrección en servidor. Se conserva el historial anterior. Véanse [reglas y conversión](CUESTIONARIOS.md). La duración es informativa para la seguridad del examen. |
| Notas, lapsos y boletín | Pruebas de permisos, cierres de lapso, cálculo y descarga de ejemplo. Confirmar con el colegio la regla de Revisión cuando queda algún lapso abierto. |
| Avisos, seguimiento y auditoría | Pruebas locales de fallos y permisos, y comprobaciones SQL de notificación y registro. Falta medir entrega en tiempo real entre usuarios. |
| Finanzas del estudiante | Se exige la cuenta del alumno para su historial. Validación de importes, comprobantes y fechas. Falta verificar tasa externa y conciliación de un pago completo. |
| Bienestar y Vlog | Chrome comprobó que un rechazo conserva el borrador, que el reintento registra el mensaje sin llamar al tutor y que funcionan los filtros del Vlog. |
| Tutor | El servidor exige sesión y rol válidos, limita la consulta y conserva la clave fuera del navegador. Se probaron rechazos y respuestas simuladas. Falta configurar el proveedor y validar una consulta sin datos personales. |
| Perfil y solicitudes | Pruebas de aprobación, destinatario y rechazo de solicitudes sin autorización. Pendiente el ciclo real con Auth. |

## Infraestructura y pruebas

- **Compilación y código.** TypeScript y Vite compilaron ambas copias. Pasaron 55 de 55 pruebas de Node en cada una. Es la misma batería repetida. Vite avisa de compatibilidad futura de su cargador de configuración.
- **Base aislada.** PGlite ejecutó seis migraciones sobre una reconstrucción mínima, con identidades y Storage simulados. Pasaron roles, permisos adicionales, lapsos, cuestionarios, pagos y la prueba independiente de matrícula y notas privadas. El ensayo no reproduce todos los disparadores, datos, restricciones ni servicios del proyecto remoto.
- **Comprobaciones públicas.** En la versión publicada respondieron 200 la portada, el portal, el acceso administrativo y noticias. Contacto y Admisiones rechazaron cuerpos vacíos con 400. Francisco denegó 20 lecturas anónimas con 401 y tres acciones inválidas con 403. Esto no comprueba permisos de usuarios autenticados.
- **API y caché.** Vite y Express comparten controladores con Vercel. Se probaron respuestas HTTP locales, incluidos errores de formularios y tutor sin sesión. La caché se limita a la interfaz pública y recursos estáticos. Falta verificar la actualización de clientes antiguos y el comportamiento sin conexión.
- **Escritorio.** Electron abrió el formulario administrativo usando los recursos compilados y una simulación del modo empaquetado. Se probaron rutas y límites de archivos. Sin instalador firmado, impresión nativa ni prueba completa de IPC. El protocolo de escritorio sirve archivos locales y no implementa las rutas HTTP de la API. Para formularios y tutor usar la web. Docker y distribución móvil no se probaron.
- **Dependencias.** La auditoría de producción de npm dio cero avisos en web y Express en ambas copias. Al incluir herramientas de desarrollo quedan 8 avisos en la copia Git (1 alto y 7 moderados) y 13 en la original (2 altos y 11 moderados). Afectan al empaquetado y, en la original, a la extracción histórica con xlsx. No se forzaron versiones incompatibles. Evitar empaquetar recursos o procesar hojas de terceros sin resolver esos avisos.

## Cómo repetir las pruebas

Desde la raíz de la copia con Git, instala dependencias con Node 24. Configura las variables en el proceso o en un archivo local excluido de Git. Para la copia de trabajo actual, el archivo está un directorio arriba. No apuntes ensayos de escritura al colegio.

```sh
npm test
npm run build
node --env-file=../.env.local tests/bundle-secrets.cjs
node tests/public-pages.mjs
node --env-file=../.env.local tests/local-api.mjs
npm --prefix backend ci
npm --prefix backend run build
node tests/express.cjs
npm audit --omit=dev
npm --prefix backend audit --omit=dev
```

La compilación debe recibir las variables públicas de Supabase. Si el archivo está en la carpeta superior usa `node --env-file=../.env.local node_modules/vite/bin/vite.js build` después de TypeScript. Para la prueba de secretos carga también el valor antiguo mientras esté disponible y luego retíralo. No lo imprimas.

Con Chrome y Playwright disponibles ejecuta `node tests/public-forms.mjs`. Los recorridos adicionales de las tres demostraciones se ejecutaron con utilidades locales fuera del repositorio. Con `@electric-sql/pglite` instalado o su ruta indicada en `PGLITE_MODULE`, ejecuta `node tests/isolated-db.cjs` y `node tests/records-db.cjs`. La comprobación pública independiente es `node --env-file=../.env.local tests/public-access.mjs`.

## Primera entrega en GitHub (histórico)

La revisión enviada a main lleva la marca `[esperar-supabase-20261210]`. La regla temporal de `vercel.json` pide omitir el despliegue automático de ese cambio mientras se prepara la base. Un envío posterior sin la marca puede desplegarse. Cuando la base y la función estén listas, retirar `ignoreCommand` en el siguiente cambio para recuperar la configuración habitual del proyecto y comprobar el despliegue.

## Plan original de publicación (histórico)

1. Revocar la clave anterior, revisar su uso y configurar `GEMINI_API_KEY` y `GEMINI_MODEL` únicamente en el servidor. Mantener EmailJS y la prueba de correo aplazada.
2. Confirmar el proyecto Francisco, respaldar y ensayar con una copia de su esquema. Conciliar migraciones, revisar duplicados de intentos, formatos históricos de cuestionarios, comprobantes y rutas de inscripción. Comprobar las políticas existentes y los permisos de Storage. Evitar reaplicar migraciones antiguas.
3. Coordinar una ventana para instalar, en orden, `20261210133000_matricula_bienestar.sql`, `20261210140000_cuestionarios.sql` y `20261210153000_pagos.sql`. Si falla una transacción, detener la publicación y revisar la causa. Desplegar la función `aula-segura` y el cliente actualizado junto con las API. Los clientes antiguos no podrán guardar cuestionarios por la vía anterior.
4. Con cuentas autorizadas de cada rol, repetir los recorridos pendientes, incluido el rechazo de acceso entre alumnos. Confirmar que los enlaces firmados expiran, que las notas internas permanecen privadas y que las operaciones aparecen una sola vez. Si hay fallos, suspender las escrituras afectadas y recuperar una versión compatible sin reabrir permisos públicos.
5. Actualizar los diagramas verificados tras contrastar el esquema instalado. El modelo previo de 24 entidades todavía no incluye `quiz_keys`. La propuesta académica de nueve módulos se mantiene separada.
