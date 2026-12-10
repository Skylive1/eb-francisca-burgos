import {chartIntervals} from './adminMetrics.mjs';
import React,{useEffect,useRef,useState} from 'react';
import {ArrowUpRight,ChevronRight,ClipboardList,Wallet,HeartHandshake,UserRoundPen,Users,BookOpen,GraduationCap,ShieldCheck,Newspaper,FileDown,Printer,Download,RefreshCw,X,Search,CalendarDays,Clock3} from 'lucide-react';
import {exportUsers,number,roles,useActivity,when} from './adminData.mjs';

const pending=[
  ['enrollments','Solicitudes de inscripción','inscripciones',ClipboardList],
  ['payments','Pagos por verificar','finanzas',Wallet],
  ['requests','Cambios de perfil','usuarios',UserRoundPen],
  ['wellness','Reportes de bienestar','bienestar',HeartHandshake]
];
const figures=[
  ['students','Estudiantes','usuarios',GraduationCap],['teachers','Docentes','usuarios',Users],
  ['classes','Clases','clases',BookOpen],['admins','Administración','usuarios',ShieldCheck]
];
const shortcuts=[['usuarios','Gestionar usuarios',Users],['clases','Consultar clases',BookOpen],['boletin','Ver calificaciones',GraduationCap],['noticias','Gestionar noticias',Newspaper]];
export const pendingTotal=data=>pending.reduce((sum,[key])=>sum+(data?.[key]||0),0);
const dateText=(date,options)=>date.toLocaleDateString('es-VE',{timeZone:'America/Caracas',...options});

export function Dialog({title,close,children,drawer=false}){
  const ref=useRef(null);
  useEffect(()=>{
    const el=ref.current;
    el.showModal();
    el.querySelector('input')?.focus();
    return ()=>el.close();
  },[]);
  return <dialog ref={ref} className={'adm-dialog'+(drawer?' adm-drawer':'')} aria-label={title}
    onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="adm-dialog-inner">
      <div className="adm-dialog-head"><h2>{title}</h2><button aria-label="Cerrar" className="adm-icon" onClick={close}><X/></button></div>
      {children}
    </div>
  </dialog>;
}

export function Pending({data,go}){
  const sorted=[...pending].sort(([a],[b])=>(data?.[b]??-1)-(data?.[a]??-1));
  return <div className="adm-pending">{sorted.map(([key,label,id,Icon])=>
    <button key={key} onClick={()=>go(id,key==='requests')}><Icon/><span>{label}</span>
      <b className={data?.[key]>0?'has-work':''}>{data?.[key]==null?(data?'Sin datos':'…'):number(data[key])}</b><ChevronRight/>
    </button>)}</div>;
}

function Chart({activity,days,setDays}){
  const [selected,select]=useState(null);
  const points=chartIntervals(activity?.points);
  const labelFor=point=>{
    const short=date=>dateText(date,{day:'numeric',month:'short'});
    return point.date===point.end ? short(point.date) : short(point.date)+' – '+short(point.end);
  };
  const max=Math.max(1,...(points||[]).map(p=>p.count));
  const sum=points?.reduce((a,p)=>a+p.count,0);
  return <section className="adm-box adm-chart">
    <div className="adm-box-head"><h2>Accesos al aula</h2>
      <select aria-label="Intervalo de actividad" value={days} onChange={e=>{select(null);setDays(Number(e.target.value))}}>
        {[7,30,90,180,365].map(n=><option key={n} value={n}>{n} días</option>)}
      </select>
    </div>
    {!activity?<p role="status">Consultando accesos…</p>:!points?<p>No se pudieron consultar los accesos.</p>:<>
      <p className="adm-chart-caption" aria-live="polite">{selected!=null&&points[selected]?labelFor(points[selected])+' · '+number(points[selected].count)+' accesos':sum?number(sum)+' accesos registrados en este período':'Sin accesos registrados en este período'}</p>
      <div className="adm-plot" onMouseLeave={()=>select(null)}>
        {points.map(({date,count},i)=>{
          const label=labelFor(points[i]);
          const tick=days===7||i%Math.ceil(points.length/4)===0;
          return <button key={date.toISOString()} aria-label={label+', '+count+' accesos'} title={label+' · '+count}
            tabIndex={i===(selected??0)?0:-1} onFocus={()=>select(i)} onBlur={()=>select(null)} onMouseEnter={()=>select(i)} onClick={()=>select(i)}
            onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();(e.key==='ArrowLeft'?e.currentTarget.previousElementSibling:e.currentTarget.nextElementSibling)?.focus()}}}
            className={i===(selected??points.length-1)?'current':''}>
            <i style={{height:count/max*84+'%'}}>{days===7&&<b>{count}</b>}</i>
            {tick&&<small>{days===7?dateText(date,{weekday:'short'}):dateText(date,{day:'numeric',month:'short'})}</small>}
          </button>
        })}
      </div>
    </>}
  </section>;
}

function History({activity,open}){
  const [query,setQuery]=useState('');
  const [kind,setKind]=useState('');
  const [limit,setLimit]=useState(8);
  const logs=(activity?.logs||[]).filter(l=>(!kind||l.kind===kind)&&[l.name,l.action,l.grade,roles[l.role]].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="adm-box adm-history">
    <div className="adm-box-head"><h2>Actividad reciente</h2>
      <div className="adm-filters"><label><Search/><input aria-label="Buscar actividad" placeholder="Buscar persona o actividad" value={query} onChange={e=>{setQuery(e.target.value);setLimit(8)}}/></label>
        <select aria-label="Tipo de actividad" value={kind} onChange={e=>{setKind(e.target.value);setLimit(8)}}><option value="">Toda la actividad</option><option>Aulas</option><option>Sistema</option></select></div>
    </div>
    {activity?.partial&&<p role="status">No se pudieron consultar todas las fuentes de actividad.</p>}
    {activity?.capped&&<p>Se muestran los últimos 100 eventos del sistema y los accesos del período.</p>}
    {!activity?<p>Consultando actividad…</p>:!logs.length?<p>No hay actividad para esta selección.</p>:logs.slice(0,limit).map((l,i)=>
      <button className="adm-log" key={i} onClick={()=>open(l)}><span>{l.name}<small>{roles[l.role]||l.kind}</small></span><span>{l.action}</span><time>{when(l.date)}</time><ChevronRight/></button>)}
    {logs.length>limit&&<button className="adm-link" onClick={()=>setLimit(n=>n+20)}>Mostrar más registros</button>}
  </section>;
}

export default function AdminHome({data,go,refresh,version}){
  const [days,setDays]=useState(7);
  const [dialog,setDialog]=useState(null);
  const [exportError,setExportError]=useState('');
  const activity=useActivity(days,version);
  const total=pendingTotal(data);
  const missing=data&&Object.values(data).some(v=>v===null);
  const date=dateText(new Date(),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  return <div className="adm-home">
    <div className="adm-heading"><div><h1>Resumen del día</h1><p><CalendarDays/>{date}</p></div>
      <div className="adm-actions"><button className="adm-icon" title="Actualizar datos" aria-label="Actualizar datos" onClick={refresh}><RefreshCw/></button>
        <button className="adm-primary" onClick={()=>{setExportError('');setDialog('report')}}><FileDown/>Informe general</button></div>
    </div>
    {!data&&<p role="status">Consultando los registros del colegio…</p>}
    {missing&&<p className="adm-warning" role="status">Faltan datos por consultar. Los valores sin confirmar se muestran con una raya. <button onClick={refresh}>Reintentar</button></p>}
    <div className="adm-grid">
      <section className="adm-box"><div className="adm-box-head"><h2>Pendientes de revisión</h2>{total>0&&<span className="adm-count">{total} por revisar</span>}</div>
        <Pending data={data} go={go}/>
      </section>
      <section className="adm-box adm-community"><div className="adm-box-head"><h2>El colegio en cifras</h2></div>
        <div className="adm-figures">{figures.map(([key,label,id,Icon])=><button key={key} onClick={()=>go(id)}><Icon/><strong>{number(data?.[key])}</strong><span>{label}</span></button>)}</div>
      </section>
      <Chart activity={activity} days={days} setDays={setDays}/>
      <section className="adm-box"><div className="adm-box-head"><h2>Accesos rápidos</h2></div>
        <div className="adm-quick">{shortcuts.map(([id,label,Icon])=><button key={id} onClick={()=>go(id)}><Icon/>{label}<ArrowUpRight/></button>)}</div>
      </section>
    </div>
    <History activity={activity} open={setDialog}/>
    {data&&<p className="adm-updated"><Clock3/>Última actualización · {when(data.updated)}</p>}
    {dialog&&<Dialog title={dialog==='report'?'Informe general':'Detalle de actividad'} close={()=>setDialog(null)}>
      {dialog==='report'?<div className="adm-report">
        <p>Francisca Elena Burgos · {date}</p>
        <dl>{[['users','Usuarios registrados'],...figures,...pending].map(([key,label])=><div key={key}><dt>{label}</dt><dd>{number(data?.[key])}</dd></div>)}</dl>
        <p>Las cifras corresponden al estado actual. La raya indica un dato sin confirmar.</p>
        {exportError&&<p role="alert">{exportError}</p>}
        <div className="adm-actions"><button className="adm-secondary" onClick={()=>exportUsers().catch(e=>setExportError(e.message))}><Download/>Directorio CSV</button><button className="adm-primary" onClick={()=>window.print()}><Printer/>Imprimir informe</button></div>
      </div>:<dl>{[['Persona',dialog.name],['Rol',roles[dialog.role]],['Grado',dialog.grade],['Actividad',dialog.action],['Fecha',when(dialog.date)],['Dispositivo',dialog.device]].filter(([,v])=>v).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
    </Dialog>}
  </div>;
}
