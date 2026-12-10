# Colegio Francisca Elena Burgos

Web pública y aula virtual en React, Vite y Supabase. Consulta la [auditoría del 10 de diciembre](docs/AUDITORIA-2026-12-10.md) y el [registro de instalación en Francisco](docs/INSTALACION-2026-12-10.md). Las tres migraciones del día 10 ya están aplicadas en ese proyecto.

## Desarrollo

Usa Node 24 y `npm ci`. Define en un archivo local excluido de Git `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. Apunta a un proyecto de prueba para ensayar escrituras. Ejecuta `npx vite --host 127.0.0.1`. Vite sirve también los controladores de `api/`. Vercel usa esos mismos archivos. El [servidor Express](backend/README.md) es opcional.

El tutor necesita `GEMINI_API_KEY` y `GEMINI_MODEL` en el servidor. Evita el prefijo VITE para cualquier secreto. Los formularios usan EmailJS. No envíes pruebas a buzones reales sin autorización.

## Verificación

Ejecuta `npm test`, `node tests/public-pages.mjs` y `npm run build`. La salida web se genera en `dist/`. Para pruebas de base, navegador y API consulta la auditoría.

- [Seguridad del aula](docs/SEGURIDAD-AULA.md)
- [Cuestionarios](docs/CUESTIONARIOS.md)
- [Diagramas de la versión anterior](docs/diagramas/proyecto/README.md)
