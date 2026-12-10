# Servidor Express opcional

La web de Vercel y el desarrollo con Vite usan los controladores de `api/`. Express sirve los mismos controladores y añade `GET /api/health`. Mantén `backend`, `api` y `server` juntos. El archivo histórico `schema.sql` no representa la base actual. No lo ejecutes en el proyecto del colegio.

Desde `backend`, ejecuta `npm ci`, `npm run build` y `npm start`. El puerto predeterminado es 4000. Para Docker ejecuta `docker build -f backend/Dockerfile -t colegio-api .` **desde la raíz**.

Define `SUPABASE_URL` y `SUPABASE_ANON_KEY` en el entorno del proceso. Si la web tiene otro origen, indica su URL exacta en `SCHOOL_WEB_ORIGIN`. El correo usa la configuración de EmailJS del proyecto. El tutor requiere `GEMINI_API_KEY` y `GEMINI_MODEL` en el servidor. No copies secretos en el código ni en la imagen.

La instalación de Express no aplica migraciones. Verifica las instrucciones de despliegue en la auditoría antes de publicar.
