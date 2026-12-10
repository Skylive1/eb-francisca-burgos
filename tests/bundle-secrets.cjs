// Run after the production build. Do not log credentials, including failure messages.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const values=['VITE_GEMINI_API_KEY','GEMINI_API_KEY','SUPABASE_SERVICE_ROLE_KEY','EMAILJS_PRIVATE_KEY']
 .map(key=>process.env[key]).filter(Boolean);
let count=0;
for(const name of fs.readdirSync('dist',{recursive:true})){
 const file=path.join('dist',name);
 if(!fs.statSync(file).isFile())continue;
 let bytes=fs.readFileSync(file);
 if(name.endsWith('.gz'))bytes=zlib.gunzipSync(bytes);
 if(name.endsWith('.br'))bytes=zlib.brotliDecompressSync(bytes);
 if(/\.js$/.test(name))count++;
 if(bytes.includes('VITE_GEMINI_API_KEY')||values.some(value=>bytes.includes(value)))throw Error('Se detectó una credencial en la compilación');
}
if(!count)throw Error('Falta compilar');
console.log('Compilación revisada. Valores privados comprobados:',values.length);
