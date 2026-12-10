import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight, BookOpen, ChevronDown, ClipboardList, FileCheck, GraduationCap,
  Landmark, Library, Mail, Menu, Pencil, School, Users, X
} from 'lucide-react';
import crest from '../../escudo.webp';
import './navigation.css';

const groups = [
  {name:'Sobre nosotros', links:[
    {title:'Quiénes somos', url:'/nosotros', icon:Landmark},
    {title:'Vida escolar', url:'/#vida', icon:Users}
  ]},
  {name:'Propuesta educativa', links:[
    {title:'Nuestra propuesta', url:'/academia', icon:BookOpen},
    {title:'Educación inicial', url:'/academia#inicial', icon:Pencil},
    {title:'Educación primaria', url:'/academia#primaria', icon:Library},
    {title:'Media general', url:'/academia#media', icon:GraduationCap}
  ]},
  {name:'Admisiones', links:[
    {title:'Proceso de admisión', url:'/admisiones', icon:School},
    {title:'Requisitos', url:'/admisiones#requisitos', icon:FileCheck},
    {title:'Solicitar información', url:'/admisiones#formulario', icon:Mail},
    {title:'Inscripción escolar', url:'/inscripcion', icon:ClipboardList}
  ]},
  {name:'Actualidad', to:'/#noticias'},
  {name:'Contacto', to:'/contacto'}
];

export default function Navbar(){
  const [mobile,setMobile]=React.useState(false);
  const [group,setGroup]=React.useState('');
  const [compact,setCompact]=React.useState(false);
  const bar=React.useRef<HTMLElement>(null);
  const toggle=React.useRef<HTMLButtonElement>(null);
  const location=useLocation();
  const here=location.pathname+location.hash;
  const exact=groups.some(g=>g.to===here || g.links?.some(l=>l.url===here));
  const active=exact ? here : location.pathname;
  const current=(url:string)=>active===url ? 'page' as const : undefined;

  function close(){setMobile(false);setGroup('')}
  React.useEffect(close,[location]);
  React.useEffect(()=>{
    const onScroll=()=>setCompact(window.scrollY>56);
    onScroll();
    window.addEventListener('scroll',onScroll,{passive:true});
    return ()=>window.removeEventListener('scroll',onScroll);
  },[]);
  React.useEffect(()=>{
    function outside(e:Event){if(!bar.current?.contains(e.target as Node))close()}
    const screen=window.matchMedia('(max-width: 1180px)');
    screen.addEventListener('change',close);
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    return ()=>{
      screen.removeEventListener('change',close);
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener('focusin',outside);
    };
  },[]);

  return <header className={'school-nav'+(compact?' is-compact':'')+(location.pathname==='/'?' over-cover':'')} ref={bar} onKeyDown={e=>{
    if(e.key!=='Escape')return;
    if(group){bar.current?.querySelector<HTMLButtonElement>('.school-group [aria-expanded="true"]')?.focus();setGroup('')}
    else if(mobile){close();toggle.current?.focus()}
  }}>
    <div className="school-row">
      <Link className="school-brand" aria-label="Colegio Francisca Elena Burgos, inicio" to="/" onClick={close}>
        <span className="nav-crest"><img src={crest} alt=""/></span>
        <span className="nav-name">Francisca Elena Burgos<small>Dabajuro · Falcón</small></span>
      </Link>
      <button ref={toggle} className="school-toggle" aria-expanded={mobile} aria-controls="school-menu" aria-label={mobile?'Cerrar menú':'Abrir menú'} onClick={()=>{setMobile(!mobile);setGroup('')}}>{mobile?<X/>:<Menu/>}</button>
      <nav id="school-menu" aria-label="Principal" className={mobile?'open':''}>
        <Link className="school-mobile-home" to="/" aria-current={current('/')} onClick={close}>Inicio</Link>
        {groups.map(({name,to,links},i)=>to?
          <Link key={name} to={to} aria-current={current(to)} onClick={close}>{name}</Link>:
          <div key={name} className={'school-group'+(links?.some(l=>active===l.url)?' is-current':'')}>
            <button aria-expanded={group===name} aria-controls={'submenu-'+i} onClick={()=>setGroup(group===name?'':name)}>
              {name}<ChevronDown size={16}/>
            </button>
            <div id={'submenu-'+i} className="school-submenu" hidden={group!==name}>
              {links?.map(({title,url,icon:Icon})=><Link key={url} to={url} aria-current={current(url)} onClick={close}>
                <Icon size={19} aria-hidden="true"/>{title}<ArrowRight className="nav-go" size={15} aria-hidden="true"/>
              </Link>)}
            </div>
          </div>)}
      </nav>
      <Link to="/portal" className="school-access" aria-current={current('/portal')} onClick={close}><GraduationCap size={21}/> Aula virtual</Link>
    </div>
  </header>;
}
