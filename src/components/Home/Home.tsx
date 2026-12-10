import React from 'react';
import {Link} from 'react-router-dom';
import {ChevronLeft,ChevronRight,ChevronDown,X,ArrowRight,ArrowUpRight,BookOpen,ClipboardList,GraduationCap,Mail,Pause,Play} from 'lucide-react';
import {supabase} from '../../lib/supabaseClient';
import {HERO_IMAGES,NewsItem} from '../../constants';
import patio from '../../imagenes/campus/recreo.jpg';
import pasillo from '../../imagenes/campus/pasillo.jpg';
import NewsModal from './NewsModal';
import DirectorSection from './DirectorSection';

const slides=[
  {image:patio,title:'Crecemos',accent:'juntos',text:'Educación inicial, primaria y media general en Dabajuro, Falcón',action:'Conoce nuestro colegio',url:'/nosotros'},
  {image:HERO_IMAGES[2],title:'Aprender en',accent:'cada etapa',text:'Desde los primeros años de escuela hasta la culminación del bachillerato',action:'Nuestra propuesta educativa',url:'/academia'},
  {image:HERO_IMAGES[0],title:'Tu lugar en',accent:'el colegio',text:'Conoce los pasos para solicitar un cupo y formalizar la inscripción',action:'Explorar admisiones',url:'/admisiones'},
  {image:HERO_IMAGES[1],title:'Así vivimos',accent:'el colegio',text:'Noticias, encuentros y actividades de la comunidad Francisca Elena Burgos',action:'Ver la actualidad escolar',url:'/#noticias'}
];
const shortcuts=[
  {icon:GraduationCap,title:'Aula virtual',detail:'Acceso al portal',url:'/portal'},
  {icon:BookOpen,title:'Academia',detail:'Niveles educativos',url:'/academia'},
  {icon:ClipboardList,title:'Inscripción',detail:'Registro de estudiantes',url:'/inscripcion'},
  {icon:Mail,title:'Contacto',detail:'Atención a familias',url:'/contacto'}
];

function Cover(){
  const [index,setIndex]=React.useState(0);
  const [playing,setPlaying]=React.useState(()=>typeof window!=='undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [notice,setNotice]=React.useState(()=>{
    try{return sessionStorage.getItem('school-admissions-dismissed')!=='yes'}
    catch{return true}
  });
  function dismissNotice(){
    setNotice(false);
    try{sessionStorage.setItem('school-admissions-dismissed','yes')}catch{/* Private browsing may disable storage. */}
  }
  const touch=React.useRef<{x:number;y:number}|null>(null);
  React.useEffect(()=>{
    if(!playing)return;
    const timer=window.setInterval(()=>setIndex(i=>(i+1)%slides.length),9000);
    return ()=>window.clearInterval(timer);
  },[playing]);
  function select(i:number){
    setPlaying(false);
    setIndex((i+slides.length)%slides.length);
  }
  const slide=slides[index];
  return <>
    <section className="school-cover" aria-label="Presentación del colegio" aria-roledescription="carrusel"
      onFocusCapture={e=>{
        if(e.target.matches(':focus-visible') && !e.currentTarget.contains(e.relatedTarget as Node)){
          setPlaying(false);
        }
      }}
      onKeyDown={e=>{
        if(e.key==='ArrowLeft')select(index-1);
        if(e.key==='ArrowRight')select(index+1);
      }}
      onTouchStart={e=>{const t=e.touches[0];touch.current={x:t.clientX,y:t.clientY}}}
      onTouchEnd={e=>{
        if(!touch.current)return;
        const dx=e.changedTouches[0].clientX-touch.current.x;
        const dy=e.changedTouches[0].clientY-touch.current.y;
        touch.current=null;
        if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*1.5)select(index+(dx<0?1:-1));
      }}>
      {slides.map((s,i)=><img key={s.image} className={index===i?'shown':''} src={s.image} alt="" fetchPriority={i===0?'high':'low'}/>)}
      <div className="cover-content" aria-live={playing?'off':'polite'} aria-atomic="true">
        <div className="cover-copy">
          <h1>{slide.title} <span>{slide.accent}</span></h1><p>{slide.text}</p>
          <Link className="school-btn cover-link" to={slide.url}>{slide.action}</Link>
        </div>
      </div>
      <button className="cover-arrow prev" aria-label="Diapositiva anterior" onClick={()=>select(index-1)}><ChevronLeft/></button>
      <button className="cover-arrow next" aria-label="Diapositiva siguiente" onClick={()=>select(index+1)}><ChevronRight/></button>
      <a className="cover-down" href="#accesos" aria-label="Ir a los accesos rápidos"><ChevronDown/></a>
      <div className="cover-controls" role="group" aria-label="Controles de la presentación">
        {slides.map((s,i)=><button key={s.url} className="cover-dot" aria-current={index===i?'true':undefined}
          aria-label={'Mostrar diapositiva '+(i+1)+' de '+slides.length+' · '+s.title+' '+s.accent} onClick={()=>select(i)}/>)}
        <button className="cover-play" aria-label={playing?'Pausar presentación':'Reanudar presentación'} onClick={()=>setPlaying(v=>!v)}>{playing?<Pause size={15}/>:<Play size={15}/>}</button>
      </div>
      {notice && <aside className="cover-notice" aria-label="Información para nuevas familias">
        <Link to="/admisiones#requisitos"><span className="notice-icon"><ClipboardList size={25}/></span>
          <span><strong>Admisiones escolares</strong><small>Consulta los requisitos</small></span><ArrowRight size={19}/></Link>
        <button aria-label="Cerrar aviso de admisiones" onClick={dismissNotice}><X size={15} strokeWidth={3}/></button>
      </aside>}
    </section>
    <nav id="accesos" className="school-shortcuts" aria-label="Accesos rápidos"><div className="school-wrap">
      {shortcuts.map(({icon:Icon,title,detail,url})=><Link key={url} to={url}><Icon size={32} strokeWidth={1.5}/><span><strong>{title}</strong><small>{detail}</small></span><ArrowUpRight size={17}/></Link>)}
    </div></nav>
  </>;
}

export default function Home(){
  const [news,setNews]=React.useState<NewsItem[]>([]);
  const [selected,setSelected]=React.useState<NewsItem|null>(null);
  const [status,setStatus]=React.useState<'loading'|'ready'|'error'>('loading');
  const [attempt,retry]=React.useReducer(n=>n+1,0);
  React.useEffect(()=>{
    let active=true;
    setStatus('loading');
    async function load(){
      const [posts,events]=await Promise.all([
        supabase.from('school_news').select('id,title,content,image_url,link_url,created_at').order('created_at',{ascending:false}).limit(3),
        supabase.from('school_events').select('id,title,description,image_url,link_url,event_date,created_at').order('event_date',{ascending:false,nullsFirst:false}).limit(3)
      ]);
      const rows=[...(posts.data||[]).map(item=>({...item,category:'Institucional'})),
        ...(events.data||[]).map(item=>({...item,category:'Evento'}))];
      const items=rows.sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).map(item=>{
        const body=('content' in item ? item.content : item.description)||'';
        const date=('event_date' in item && item.event_date)||item.created_at;
        return {id:item.category+item.id,title:item.title,category:item.category,image:item.image_url||HERO_IMAGES[0],
          date:date?new Date(date.length===10?date+'T12:00:00Z':date).toLocaleDateString('es-VE',{day:'numeric',month:'short',year:'numeric',timeZone:'America/Caracas'}):'',
          desc:body.slice(0,140),fullDesc:body,link_url:item.link_url};
      });
      if(active){
        setNews(items);
        setStatus(posts.error||events.error?'error':'ready');
      }
    }
    load().catch(()=>{if(active)setStatus('error')});
    return ()=>{active=false};
  },[attempt]);
  return <>
    <Cover/>
    <section id="vida" className="school-wrap school-life">
      <div className="life-photos"><img src={HERO_IMAGES[0]} alt="Patio y fachada del colegio" loading="lazy"/><img src={pasillo} alt="Pasillo del plantel" loading="lazy"/></div>
      <div><p className="school-label">Vida escolar</p><h2>Una comunidad educativa en Dabajuro</h2>
      <p>Desde los primeros años hasta la educación media, el colegio reúne a estudiantes, docentes y familias en torno al aprendizaje, el deporte y la convivencia.</p>
      <Link className="school-more" to="/nosotros">Nuestra historia <ArrowRight size={18}/></Link></div>
    </section>
    <section className="school-wrap school-levels">
      <p className="school-label">Propuesta educativa</p><h2>Etapas de formación</h2>
      {[
        ['inicial','Educación inicial','Los primeros aprendizajes a través del juego y la convivencia.'],
        ['primaria','Educación primaria','De primero a sexto grado, con énfasis en lectura, escritura, ciencias y matemáticas.'],
        ['media','Media general','De primero a quinto año, con orientación para continuar estudios y elegir una profesión.']
      ].map(([id,title,description])=><Link key={id} to={'/academia#'+id}><strong>{title}</strong><span>{description}</span><ArrowRight size={21}/></Link>)}
    </section>
    <section id="noticias" className="school-news"><div className="school-wrap">
      <p className="school-label">Actualidad</p><h2>Noticias y eventos</h2>
      <div role="status">
        {status==='loading' && 'Consultando publicaciones…'}
        {status==='ready' && !news.length && 'No hay noticias ni eventos publicados.'}
        {status==='error' && <>No se pudieron consultar todas las publicaciones. <button className="underline" onClick={retry}>Reintentar</button></>}
      </div>
      <div className="news-grid">{news.map(n=><button key={n.id} onClick={()=>setSelected(n)}>
        <span className="news-photo"><img loading="lazy" src={n.image} alt="" onError={e=>{if(e.currentTarget.getAttribute('src')!==HERO_IMAGES[0])e.currentTarget.src=HERO_IMAGES[0]}}/></span>
        <small>{n.category} · {n.date}</small><strong>{n.title}</strong><span className="school-more">Leer más <ArrowRight size={17}/></span>
      </button>)}</div></div>
    </section>
    <NewsModal news={selected} onClose={()=>setSelected(null)}/>
    <div className="school-director"><DirectorSection/></div>
    <section className="school-invite"><div className="school-wrap"><div><p className="school-label">Para las familias</p><h2>¿Cómo solicitar un cupo?</h2></div>
      <Link className="school-btn gold" to="/admisiones">Consultar admisiones <ArrowRight size={18}/></Link></div></section>
  </>;
}
