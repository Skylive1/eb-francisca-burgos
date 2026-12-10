// Render public pages without logging in, sending forms or loading school records.
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import {createServer} from 'vite';

process.env.VITE_SUPABASE_URL='https://example.invalid';
process.env.VITE_SUPABASE_ANON_KEY='public-test-placeholder';
const app=await createServer({server:{middlewareMode:true,hmr:false,watch:null},
  optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'});
try {
  const load=async name=>(await app.ssrLoadModule('/src/'+name+'.tsx')).default;
  const Layout=await load('components/Layout/MainLayout');
  const pages={'/':'components/Home/Home','/portal':'components/Auth/Portal',
    '/academia':'Academia','/nosotros':'Nosotros','/admisiones':'Admisiones',
    '/contacto':'Contacto','/inscripcion':'FormularioInscripcion',
    '/terminos':'Terminos','/privacidad':'Privacidad'};
  const html=new Map();
  for(const [path,name] of Object.entries(pages)){
    const Page=await load(name);
    const output=renderToStaticMarkup(React.createElement(MemoryRouter,{initialEntries:[path]},
      React.createElement(Layout,null,React.createElement(Page))));
    assert.equal(output.match(/<h1[ >]/g)?.length,1,path+' debe tener un encabezado principal');
    assert.match(output,/aria-label="Principal"/);
    assert.doesNotMatch(output,/href="#"/);
    const menuIds=[...output.matchAll(/aria-controls="(submenu-\d+|school-menu)"/g)].map(m=>m[1]);
    assert.equal(menuIds.length,4,path+' debe ofrecer los tres grupos y el menú móvil');
    for(const id of menuIds)assert.ok(output.includes('id="'+id+'"'),id);
    if(['/academia','/admisiones','/nosotros','/portal','/contacto'].includes(path)){
      assert.match(output,/<a[^>]*aria-current="page"[^>]*>/,path+' debe identificar la página activa');
    }
    html.set(path,output);
  }
  for(const [path,output] of html){
    for(const [,href] of output.matchAll(/<a\b[^>]*\shref="([/#][^"]*)"/g)){
      const [route,anchor]=href.split('#');
      const target=html.get(route||path);
      assert.ok(target,path+' enlaza a '+href);
      if(anchor)assert.ok(target.includes('id="'+anchor+'"'),path+' enlaza a '+href);
    }
  }
  assert.match(html.get('/portal'),/autoComplete="current-password"/i);
  assert.match(html.get('/inscripcion'),/aria-current="step"/);
  for(const path of ['/contacto','/admisiones','/inscripcion']){
    const form=html.get(path).match(/<form\b[\s\S]*?<\/form>/)[0];
    for(const [tag] of form.matchAll(/<(?:input|select|textarea)\b[^>]*>/g)){
      const id=tag.match(/\bid="([^"]+)"/)?.[1];
      assert.ok(id && form.includes('for="'+id+'"'),path+' requiere etiqueta para '+tag);
    }
  }
  assert.match(html.get('/'),/aria-label="Accesos rápidos"/);
  const home=html.get('/');
  assert.equal((home.match(/aria-label="Mostrar diapositiva /g)||[]).length,4);
  assert.match(home,/aria-label="Diapositiva anterior"/);
  assert.match(home,/aria-label="Diapositiva siguiente"/);
  assert.match(home,/aria-label="Cerrar aviso de admisiones"/);
  assert.match(home,/href="#accesos"/);
  console.log(html.size+' páginas públicas renderizadas con enlaces internos y destinos verificados.');
} finally {
  await app.close();
}
