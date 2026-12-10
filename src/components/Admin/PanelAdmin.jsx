import React,{useEffect,useRef,useState} from 'react';
import {LayoutDashboard,Users,BookOpen,GraduationCap,ClipboardList,Newspaper,Video,Wallet,HeartHandshake,Package,Award,Settings,LogOut,Menu,Sun,Moon,Bell,Search,ChevronRight} from 'lucide-react';
import {supabase} from '../../lib/supabaseClient';
import {getAvatarInfo} from '../../lib/avatarHelper';
import crest from '../../escudo.webp';
import AIAssistantBubble from '../Dashboard/AIAssistantBubble';
import AdminModules from './AdminModules';
import AdminHome,{Pending,Dialog,pendingTotal} from './AdminHome';
import {useOverview} from './adminData.mjs';
import './admin.css';

const groups=[
  ['', [['dashboard','Inicio',LayoutDashboard]]],
  ['Gestión académica',[
    ['usuarios','Usuarios',Users],['inscripciones','Inscripciones',ClipboardList],
    ['clases','Clases y materias',BookOpen],['boletin','Calificaciones',GraduationCap]
  ]],
  ['Comunidad',[
    ['noticias','Noticias y eventos',Newspaper],['vlog','Vlog escolar',Video],['bienestar','Bienestar',HeartHandshake]
  ]],
  ['Administración',[
    ['finanzas','Finanzas',Wallet],['inventario','Inventario',Package],['becas','Becas y ayudas',Award]
  ]]
];
const pages=[...groups.flatMap(([,items])=>items),['perfil','Mi perfil',Settings]];
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

export default function PanelAdmin({onLogout,rol}){
  const [profile,setProfile]=useState(null);
  const [error,setError]=useState(false);
  const [section,setSection]=useState('dashboard');
  const [openRequests,setOpenRequests]=useState(false);
  const [dialog,setDialog]=useState('');
  const [query,setQuery]=useState('');
  const [dark,setDark]=useState(()=>{try{return localStorage.getItem('admin-theme')==='dark'}catch{return false}});
  const main=useRef(null);
  const logout=useRef(onLogout);
  logout.current=onLogout;
  const overview=useOverview(Boolean(profile));
  const total=pendingTotal(overview.data);
  const title=pages.find(([id])=>id===section)?.[1]||'Inicio';
  useEffect(()=>{
    let current=true,verifiedId=null;
    async function verify(){
      const {data:{user}}=await supabase.auth.getUser();
      if(!current)return;
      if(!user){logout.current();return}
      verifiedId=user.id;
      const {data:p,error}=await supabase.from('profiles').select('*').eq('id',user.id).single();
      if(!current)return;
      if(error||!p){setError(true);return}
      if(!['admin','director'].includes(p.role)){
        window.location.replace(['teacher','profesor'].includes(p.role)?'/profesor':'/dashboard');return;
      }
      setProfile({id:p.id,nombre:p.full_name||'Administrador',cargo:p.role==='director'?'Dirección':'Administración',
        img:getAvatarInfo(p.avatar_url).src,avatar_url:p.avatar_url||null,email:p.email||user.email||'',cedula:p.id_card||'',telefono:p.phone||''});
    }
    verify().catch(()=>{if(current)setError(true)});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
      if(event==='SIGNED_OUT'||(verifiedId&&session?.user&&session.user.id!==verifiedId)){current=false;setProfile(null);window.location.replace('/admin-login')}
    });
    return ()=>{current=false;subscription.unsubscribe()};
  },[]);
  useEffect(()=>{try{localStorage.setItem('admin-theme',dark?'dark':'light')}catch{}},[dark]);
  useEffect(()=>{
    document.title=title+' · Administración | Francisca Elena Burgos';
    if(main.current)main.current.scrollTop=0;
  },[section,title]);
  useEffect(()=>{
    const mq=matchMedia('(min-width: 1001px)');
    const close=()=>{if(mq.matches)setDialog(d=>d==='menu'?'':d)};
    mq.addEventListener('change',close);
    return ()=>mq.removeEventListener('change',close);
  },[]);
  function go(id,requests=false){
    setOpenRequests(requests===true);
    setDialog('');setQuery('');setSection(id);
    requestAnimationFrame(()=>{main.current?.focus({preventScroll:true});if(main.current)main.current.scrollTop=0});
  }
  if(!profile)return <div className="adm-loading" role="status">{error?<><p>No se pudo consultar tu perfil.</p><button onClick={()=>window.location.reload()}>Reintentar</button><button onClick={onLogout}>Cerrar sesión</button></>:'Verificando tu acceso…'}</div>;
  const nav=<>
    <button className="adm-brand" onClick={()=>go('dashboard')}><img src={crest} alt=""/><span>Francisca Elena<br/>Burgos<small>Colegio privado</small></span></button>
    <nav aria-label="Secciones de administración">{groups.map(([label,items])=><div key={label}>
      {label&&<p>{label}</p>}
      {items.map(([id,name,Icon])=><button key={id} data-section={id} aria-current={section===id?'page':undefined} onClick={()=>go(id)}>
        <Icon/>{name}{id==='inscripciones'&&overview.data?.enrollments>0&&<span className="adm-badge">{overview.data.enrollments}</span>}
      </button>)}
    </div>)}</nav>
    <div className="adm-side-end">
      <button data-section="perfil" aria-current={section==='perfil'?'page':undefined} onClick={()=>go('perfil')}><Settings/>Mi perfil</button>
      <button onClick={onLogout}><LogOut/>Cerrar sesión</button>
    </div>
  </>;
  const matches=pages.filter(([,name])=>normalize(name).includes(normalize(query.trim())));
  return <div className="adm" data-theme={dark?'dark':'light'}>
    <aside className="adm-side">{nav}</aside>
    <div className="adm-work">
      <header className="adm-top">
        <button className="adm-icon adm-menu" aria-label="Abrir menú" onClick={()=>setDialog('menu')}><Menu/></button>
        <div className="adm-crumb"><span>Administración</span><ChevronRight size={15}/><strong>{title}</strong></div>
        <div className="adm-tools">
          <button className="adm-icon" title="Buscar módulo" aria-label="Buscar módulo" onClick={()=>{setQuery('');setDialog('search')}}><Search/></button>
          <button className="adm-icon" title={dark?'Modo claro':'Modo oscuro'} aria-label={dark?'Modo claro':'Modo oscuro'} onClick={()=>setDark(v=>!v)}>{dark?<Sun/>:<Moon/>}</button>
          <button className="adm-icon adm-bell" aria-label="Ver pendientes" title="Ver pendientes" onClick={()=>setDialog('pending')}><Bell/>{total>0&&<i/>}</button>
          <button className="adm-account" onClick={()=>go('perfil')} aria-label={'Mi perfil, '+profile.nombre}>
            {profile.avatar_url?<img src={profile.img} alt=""/>:<b>{profile.nombre.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()}</b>}
            <span>{profile.nombre}<small>{profile.cargo}</small></span>
          </button>
        </div>
      </header>
      <main ref={main} tabIndex={-1} aria-label={title}>
        <div className="adm-content">
          {section==='dashboard'?<AdminHome {...overview} go={go}/>:<AdminModules key={section+openRequests} openRequests={openRequests} seccionActiva={section} setSeccionActiva={go} infoUsuario={profile} setInfoUsuario={setProfile} isDarkMode={dark} rol={rol}/>}
        </div>
      </main>
    </div>
    <AIAssistantBubble rol="admin"/>
    {dialog==='menu'&&<Dialog drawer title="Menú" close={()=>setDialog('')}><div className="adm-side">{nav}</div></Dialog>}
    {dialog==='pending'&&<Dialog title="Pendientes" close={()=>setDialog('')}><Pending data={overview.data} go={go}/></Dialog>}
    {dialog==='search'&&<Dialog title="Buscar módulo" close={()=>setDialog('')}>
      <input autoFocus aria-label="Nombre del módulo" placeholder="Usuarios, clases, finanzas…" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&matches.length)go(matches[0][0])}}/>
      <div className="adm-results">{matches.map(([id,name,Icon])=><button key={id} onClick={()=>go(id)}><Icon/>{name}<ChevronRight/></button>)}{!matches.length&&<p>No se encontraron módulos.</p>}</div>
    </Dialog>}
  </div>;
}
