import {useCallback, useEffect, useState} from 'react';
import {supabase} from '../../lib/supabaseClient';

export const dayKey = date => new Intl.DateTimeFormat('sv-SE', {timeZone:'America/Caracas'}).format(date);
export const number = value => value == null ? '—' : value.toLocaleString('es-VE');
export const when = value => value ? new Date(value).toLocaleString('es-VE', {dateStyle:'medium',timeStyle:'short',timeZone:'America/Caracas'}) : 'Sin fecha';
const count = table => supabase.from(table).select('*',{count:'exact',head:true});
async function read(query, total=false) {
  try {
    const result = await query;
    return result.error ? null : total ? result.count : result.data;
  } catch { return null }
}
async function allRows(makeQuery) {
  const rows=[];
  for (;;) {
    const page=await read(makeQuery().range(rows.length,rows.length+499));
    if (!page) return null;
    rows.push(...page);
    if (page.length<500) return rows;
  }
}
export const roles={student:'Estudiante',estudiante:'Estudiante',teacher:'Docente',profesor:'Docente',admin:'Administrador',director:'Dirección'};
export async function exportUsers() {
  const rows=await allRows(()=>supabase.from('profiles').select('full_name,role,id_card,email,updated_at').order('id'));
  if (!rows) throw new Error('No se pudo descargar el directorio. Intenta de nuevo.');
  const cell=value=>{
    const text=String(value??'');
    return '"'+(/^[\s]*[=+@-]/.test(text)?"'":'')+text.replaceAll('"','""')+'"';
  };
  const csv=[['Nombre','Rol','Cédula','Correo','Actualización'],...rows.map(p=>[p.full_name,roles[p.role]||p.role,p.id_card,p.email,when(p.updated_at)])]
    .map(row=>row.map(cell).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;link.download='Directorio-'+dayKey(new Date())+'.csv';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

async function summary(){
  const queries={
    students:count('profiles').in('role',['student','estudiante']),
    teachers:count('profiles').in('role',['teacher','profesor']),
    admins:count('profiles').in('role',['admin','director']),
    classes:count('classes'),users:count('profiles'),
    enrollments:count('enrollments').eq('status','pending'),
    payments:count('transactions').or('status.eq.in_review,and(status.eq.pending,or(payment_reference.neq."",concept.ilike.Pago*))'),
    wellness:count('wellness_reports').eq('status','pending'),
    requests:count('profile_requests').eq('status','pending')
  };
  const entries=await Promise.all(Object.entries(queries).map(async ([key,q])=>[key,await read(q,true)]));
  return {...Object.fromEntries(entries),updated:new Date()};
}

export function useOverview(enabled){
  const [data,setData]=useState(null);
  const [version,bump]=useState(0);
  const refresh=useCallback(()=>bump(n=>n+1),[]);
  useEffect(()=>{
    if(!enabled)return;
    let current=true;
    summary().then(next=>{if(current)setData(next)});
    return ()=>{current=false};
  },[enabled,version]);
  useEffect(()=>{
    if(!enabled)return;
    let timer;
    const update=()=>{clearTimeout(timer);timer=setTimeout(refresh,350)};
    const channel=supabase.channel('admin-overview-'+Date.now());
    for(const table of ['audit_logs','classroom_reports','enrollments','transactions','wellness_reports','profile_requests','profiles','classes'])
      channel.on('postgres_changes',{event:'*',schema:'public',table},update);
    channel.subscribe();
    window.addEventListener('focus',update);
    return ()=>{clearTimeout(timer);window.removeEventListener('focus',update);supabase.removeChannel(channel)};
  },[enabled,refresh]);
  return {data,refresh,version};
}

export function useActivity(days,version){
  const [state,set]=useState(null);
  useEffect(()=>{
    let current=true;
    const today=dayKey(new Date());
    const start=new Date(today+'T00:00:00-04:00').getTime()-(days-1)*86400000;
    const dates=Array.from({length:days},(_,i)=>new Date(start+i*86400000));
    const access=()=>supabase.from('classroom_reports').select('created_at,item_title,profiles:student_id(full_name,role,grade_level)').eq('issue_type','Acceso Aula').gte('created_at',dates[0].toISOString()).order('created_at',{ascending:false}).order('id');
    const audit=supabase.from('audit_logs').select('created_at,action,entity,details,user_id,user_role,user_agent,actor_name,summary').gte('created_at',dates[0].toISOString()).order('created_at',{ascending:false}).limit(100);
    set(null);
    Promise.all([allRows(access),read(audit)]).then(async ([visits,events])=>{
      const ids=[...new Set((events||[]).map(e=>e.user_id).filter(Boolean))];
      const people=ids.length?await read(supabase.from('profiles').select('id,full_name,role').in('id',ids)):[];
      const names=new Map((people||[]).map(p=>[p.id,p]));
      const counts=new Map(dates.map(d=>[dayKey(d),0]));
      for(const v of visits||[]){const k=dayKey(new Date(v.created_at));if(counts.has(k))counts.set(k,counts.get(k)+1)}
      const logs=[...(visits||[]).map(v=>({date:v.created_at,name:v.profiles?.full_name||'Usuario',role:v.profiles?.role,grade:v.profiles?.grade_level,action:v.item_title||'Acceso al aula',kind:'Aulas'})),
        ...(events||[]).map(e=>({date:e.created_at,name:names.get(e.user_id)?.full_name||e.actor_name||'Usuario',role:names.get(e.user_id)?.role||e.user_role,action:e.summary||e.details?.summary||(typeof e.details==='string'?e.details:[e.action,e.entity].filter(Boolean).join(' · ')),device:e.user_agent,kind:'Sistema'}))]
        .sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
      if(current)set({points:visits?dates.map(date=>({date,count:counts.get(dayKey(date))})):null,logs,partial:!events||!visits,capped:events?.length===100});
    });
    return ()=>{current=false};
  },[days,version]);
  return state;
}
