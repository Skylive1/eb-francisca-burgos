# Diagramas verificados de la plataforma escolar

U.E.P. Francisca Elena Burgos · 8 de diciembre de 2026 · [Código examinado](https://github.com/Skylive1/eb-francisca-burgos/tree/a738ad3) · [Sitio comprobado](https://eb-francisca-burgos.vercel.app/)

## Qué se puede demostrar en el portal

- [Flujos observados en producción](Flujos-por-modulo.pdf) · [Editar en draw.io](Flujos-por-modulo.drawio)
- [Modelo de datos del alcance público](Modelo-general.pdf) · [PNG](Modelo-general.png) · [SVG](Modelo-general.svg) · [draw.io](Modelo-general.drawio) · [Mermaid](Modelo-general.mmd)
- [Verificación de las 46 fichas anteriores](Verificacion.pdf) · [Detalle por ficha](fuentes/revision.txt)
- [Descargar todo](Diagramas.zip), incluidos los diagramas individuales en PDF, PNG y Mermaid.

Se usó el sitio publicado sin credenciales de usuarios reales. Las cinco fichas P terminan en el último paso observado. No equivalen a cinco módulos completos. La ausencia de una función de este grupo puede significar que requiere una cuenta, que falló una prueba o que no se encontró una ruta activa. El informe distingue los motivos.

| Ficha | Evidencia |
| --- | --- |
| P01 | Cargaron Inicio, Academia, Nosotros, Términos y Privacidad. |
| P02 | La portada mostró su sección de novedades. Las consultas de Home.tsx a school_news y school_events respondieron 200 y cero filas. El código usa contenido de respaldo en ese caso. |
| P03 | El formulario vacío no avanzó. Con datos ficticios válidos pasó de alumno a representante. Se detuvo antes de subir archivos o enviar la inscripción. |
| P04 | El portal rechazó un correo ficticio y una contraseña inválida. No se verificó el ingreso correcto. |
| P05 | Sin sesión, /dashboard y /profesor terminaron en /portal. La ruta /admin terminó en /admin-login. |

El modelo público tiene dos tablas sin relación física entre ellas. La navegación informativa usa contenido del sitio. El paso de inscripción observado aún no persiste una fila. Las pruebas de acceso no demostraron una lectura de perfiles. Añadir una relación entre estas pantallas inventaría un vínculo de base de datos.

## Modelo general de las operaciones comprobadas en Supabase

- [Modelo técnico de 22 entidades y 27 referencias](Modelo-tecnico.pdf) · [PNG](Modelo-tecnico.png) · [SVG](Modelo-tecnico.svg) · [draw.io](Modelo-tecnico.drawio) · [Mermaid](Modelo-tecnico.mmd)
- [14 flujos de operaciones SQL](Operaciones-SQL.pdf) · [Editar en draw.io](Operaciones-SQL.drawio)
- [Diccionario de las tablas del anexo](Diccionario-de-datos.pdf)

Las dos tablas públicas también aparecen en este modelo. Los recuentos se solapan. Cada entidad participa en una operación probada o en su identidad y cada referencia procede de pg_constraint. Se agrupan las restricciones repetidas. Los campos describen el esquema y su inclusión no implica haber ensayado cada columna.

Se ejecutaron dos bloques de prueba con identificadores aleatorios, identidades temporales y roles anon o authenticated. Se fijó el sujeto de la sesión para simular estudiante, docente y administración. Cada bloque registró los resultados por operación y terminó con una excepción deliberada para revertir los cambios. No se usaron cuentas personales ni se conservaron filas de prueba. Estas pruebas se realizaron por debajo de la interfaz, sin validar archivos, entrega de correos, sincronización en tiempo real ni el funcionamiento completo de los paneles.

## Fallos reproducidos

| Área | Prueba y resultado | Qué falta antes de incorporarla |
| --- | --- | --- |
| Admisiones y contacto | Los formularios se muestran. POST con JSON vacío a /api/admissions y /api/contact devolvió 500 FUNCTION_INVOCATION_FAILED. El código prevé 400. | Revisar los registros de Vercel, repetir la validación y ensayar un envío autorizado. |
| API de noticias | GET /api/news devolvió el mismo 500. La portada consulta Supabase directamente. | Verificar la función por separado. |
| Mis clases y Control Clases | La consulta classes con select=*,profiles(full_name) devolvió HTTP 300 PGRST201. PostgREST encontró la relación del instructor y otra a través de student_class_access. | Especificar la relación del instructor, por ejemplo profiles!classes_instructor_id_fkey(full_name), y probar ambos listados con sesión. |
| Configuración de lapsos | El upsert de active_terms en system_settings devolvió 42501 bajo el rol administrativo escolar. La lectura docente no devolvió fila. GestionCalificaciones.jsx no verifica el error de esa escritura. | Revisar la política y la confirmación del guardado. Verificar que el docente vea el cambio al recargar. |

No se modificaron las políticas ni la aplicación durante esta auditoría. Sin una cuenta de prueba sigue pendiente recorrer cada panel, completar una inscripción con archivos, trabajar sobre una materia, entregar y calificar, abrir el boletín y conciliar pagos. Las becas y el inventario son locales. Quedaron fuera de ambos modelos. El informe identifica también componentes sin acceso confirmado y servicios auxiliares.

## Reproducir la documentación

Desde esta carpeta, con Python 3.11 o posterior y PyMuPDF 1.28.2, ejecutar `python fuentes/generar.py`. El generador reconstruye los documentos a partir de la evidencia registrada. No vuelve a probar el sitio. Guardar aparte las ediciones manuales de draw.io antes de regenerar.

Las fuentes están en [flujos.txt](fuentes/flujos.txt), [operaciones.txt](fuentes/operaciones.txt), [esquema.txt](fuentes/esquema.txt) y [revision.txt](fuentes/revision.txt). La revisión usa el orden del documento anterior. El esquema usa ? para campos anulables y > para referencias.

En la raíz del repositorio, `node --test tests/security.test.cjs` pasó 13 pruebas con dobles de servicio. La prueba `node --env-file=.env.local tests/public-access.mjs` confirmó 20 denegaciones de lectura anónima y tres rechazos de la función protegida. Estas comprobaciones complementan la revisión de las pantallas. Las versiones anteriores de los diagramas se conservan en el historial de Git.
