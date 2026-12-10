import React,{useEffect,useState} from 'react';
import {Bookmark,Heart,Link as LinkIcon} from 'lucide-react';
import {supabase} from '../../lib/supabaseClient';
import {category,visiblePosts,embedUrl,webUrl} from '../../lib/vlog.mjs';
import {readAll} from '../Aula/agenda.mjs';

export default function VlogEscolar(){
 const [posts,setPosts]=useState([]),[status,setStatus]=useState('loading'),[retry,setRetry]=useState(0);
 const [filter,setFilter]=useState('todos'),[marks,setMarks]=useState({}),[notice,setNotice]=useState('');
 useEffect(()=>{
  let live=true;
  setStatus('loading');
  readAll(()=>supabase.from('vlog_posts').select('*').order('created_at',{ascending:false}).order('id'))
   .then(rows=>{if(live){setPosts(rows);setStatus('ready')}}).catch(()=>{if(live)setStatus('error')});
  return ()=>{live=false};
 },[retry]);
 const toggle=(id,key)=>setMarks(prev=>({...prev,[id]:{...prev[id],[key]:!prev[id]?.[key]}}));
 const filters=[...new Set(['todos',...posts.map(category).filter(Boolean)])];
 const shown=filter===':saved'?posts.filter(p=>marks[p.id]?.saved):visiblePosts(posts,filter);
 if(status==='loading')return <p role="status">Consultando publicaciones…</p>;
 if(status==='error')return <p role="alert">No se pudo cargar el Vlog. <button className="adm-secondary" onClick={()=>setRetry(x=>x+1)}>Reintentar</button></p>;
 return <section aria-label="Publicaciones del colegio" className="space-y-5">
 <div className="flex flex-wrap gap-2">{[...filters,':saved'].map(f=><button key={f} aria-pressed={filter===f} className={filter===f?'adm-primary':'adm-secondary'} onClick={()=>setFilter(f)}>{f==='todos'?'Todas':f===':saved'?'Marcadas':f[0].toUpperCase()+f.slice(1)}</button>)}</div>
 <p className="text-sm">Las marcas y los «Me gusta» son personales y se mantienen mientras tengas abierto el Vlog.</p>
 <p role="status">{notice}</p>
 {!shown.length&&<p>No hay publicaciones en esta selección.</p>}
 {shown.map(post=>{
 const video=webUrl(post.video_url),image=webUrl(post.thumbnail_url),link=webUrl(post.link_url),player=embedUrl(video);
 const target=link||video||image;
 return <article key={post.id} className="adm-box space-y-4 max-w-3xl">
 <small>Francisca Elena Burgos · {new Date(post.created_at).toLocaleDateString('es-VE',{timeZone:'America/Caracas'})}</small>
 <h2>{post.title}</h2>
 {player?<iframe className="w-full aspect-video rounded-xl" src={player} loading="lazy" title={post.title} allowFullScreen/>:image&&<img src={image} alt="" loading="lazy" className="w-full max-h-96 object-contain rounded-xl"/>}
 <p className="whitespace-pre-wrap">{post.description}</p>
 {video&&<a className="underline block" href={video} target="_blank" rel="noopener noreferrer">Abrir video</a>}
 {link&&link!==video&&<a className="underline block" href={link} target="_blank" rel="noopener noreferrer">Ver enlace de la publicación</a>}
 <div className="flex flex-wrap gap-2">
 <button className="adm-secondary" aria-pressed={!!marks[post.id]?.liked} onClick={()=>toggle(post.id,'liked')}><Heart size={17} fill={marks[post.id]?.liked?'currentColor':'none'}/>Me gusta</button>
 <button className="adm-secondary" aria-pressed={!!marks[post.id]?.saved} onClick={()=>toggle(post.id,'saved')}><Bookmark size={17} fill={marks[post.id]?.saved?'currentColor':'none'}/>{marks[post.id]?.saved?'Marcada':'Marcar'}</button>
 {target&&<button className="adm-secondary" onClick={async()=>{try{await navigator.clipboard.writeText(target);setNotice('Enlace copiado.')}catch{setNotice('No se pudo copiar el enlace.')}}}><LinkIcon size={17}/>Copiar enlace</button>}
 </div></article>
 })}
 </section>
}