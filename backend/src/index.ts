import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();

export const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: process.env.SCHOOL_WEB_ORIGIN || false }));
app.use(express.json({ limit: '64kb' }));
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Express supplies next as argument three. The shared handlers reserve it for test doubles.
for (const name of ['news', 'admissions', 'contact', 'tutor']) {
  const handle = require('../../api/' + name + '.js') as (req: Request, res: Response) => Promise<void>;
  app.all('/api/' + name, (req, res, next) => {
    Promise.resolve(handle(req, res)).catch(next);
  });
}
app.use((error: unknown, _req: Request, res: Response, _next: express.NextFunction) => {
  const status = (error as { status?: number })?.status;
  res
    .status(status === 413 ? 413 : status === 400 ? 400 : 500)
    .json({ error: 'No se pudo procesar la solicitud.' });
});
if (require.main === module) {
  const port = Number(process.env.PORT || 4000);
  app.listen(port, () => console.log('Servidor del colegio en el puerto ' + port));
}
