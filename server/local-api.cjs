// Ejecuta los mismos controladores que Vercel al desarrollar o previsualizar con Vite.
const handlers = new Map([
  ['/api/tutor', require('../api/tutor.js')],
  ['/api/contact', require('../api/contact.js')],
  ['/api/admissions', require('../api/admissions.js')],
  ['/api/news', require('../api/news.js')]
]);

function install(server) {
  const privateEnv=require('vite').loadEnv(server.config.mode,server.config.envDir || server.config.root,'GEMINI_');
  for(const key of ['GEMINI_API_KEY','GEMINI_MODEL'])if(privateEnv[key])process.env[key]=privateEnv[key];
  for (const key of ['VITE_SUPABASE_URL','VITE_SUPABASE_ANON_KEY']) {
    if (server.config.env[key]) process.env[key] = server.config.env[key];
  }
  server.middlewares.use(async (req,res,next) => {
    const handler = handlers.get(req.url.split('?')[0]);
    if (!handler) return next();
    res.status = code => { res.statusCode=code; return res; };
    res.json = body => {
      res.setHeader('Content-Type','application/json; charset=utf-8');
      res.end(JSON.stringify(body));
    };
    try {
      if (req.method==='POST') {
        const chunks=[];
        let size=0;
        for await (const chunk of req) {
          size+=chunk.length;
          if (size>65536) return res.status(413).json({error:'Formulario demasiado grande.'});
          chunks.push(chunk);
        }
        req.body=JSON.parse(Buffer.concat(chunks).toString() || '{}');
      }
      await handler(req,res);
    } catch (error) {
      res.status(error instanceof SyntaxError ? 400 : 500).json({error:'No se pudo procesar la petición.'});
    }
  });
}
module.exports = {name:'school-api',configureServer:install,configurePreviewServer:install};
