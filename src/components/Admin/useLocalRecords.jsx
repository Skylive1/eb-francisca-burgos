import React, {useEffect,useState} from 'react';
import {supabase} from '../../lib/supabaseClient';
import {readStudents} from '../Shared/finance.mjs';
import {openRecords} from './localRecords.mjs';

const defaults = {
  becas:{scholarships:[]},
  inventario:{assets:[],loans:[],maintenances:[]}
};

export function useLocalRecords(module) {
  const [state,setState] = useState(null);
  const [failed,setFailed] = useState(false);
  const [version,retry] = useState(0);

  useEffect(()=>{
    let active = true;
    let owner;
    const {data:{subscription}} = supabase.auth.onAuthStateChange((event,session)=>{
      if (event==='SIGNED_OUT' || (owner && session?.user?.id!==owner)) {
        active=false;
        setState(null);
        setFailed(true);
      }
    });
    (async()=>{
      const {data,error} = await supabase.auth.getUser();
      owner=data?.user?.id;
      if (error || !owner) throw new Error('Sesión no disponible');
      const profile = await supabase.from('profiles').select('role').eq('id',owner).single();
      if (profile.error || !['admin','director'].includes(profile.data?.role)) throw new Error('Sin acceso');
      const students = module==='becas' ? await readStudents(supabase) : [];
      const records=openRecords(localStorage,owner,module,defaults[module]);
      if (active) setState({records,students,rows:records.data});
    })().catch(()=>{if(active) setFailed(true)});
    return ()=>{active=false;subscription.unsubscribe()};
  },[module,version]);

  function persist(changes) {
    if (!state || failed) return false;
    const rows={...state.rows,...changes};
    try {
      state.records.save(rows);
      setState({...state,rows});
      return true;
    } catch {
      alert('No se guardó el cambio. Comprueba el almacenamiento del navegador y recarga si otra pestaña modificó los registros.');
      return false;
    }
  }

  const blocked = failed ?
    <p role="alert" className="adm-warning">No se pudieron abrir los registros. Comprueba tu sesión, permisos y almacenamiento. <button className="underline" onClick={()=>{setFailed(false);retry(n=>n+1)}}>Reintentar</button></p> :
    !state ? <p role="status">Consultando registros…</p> : null;
  return {...(state?.rows ?? defaults[module]),students:state?.students ?? [],persist,blocked};
}

export function LocalNotice({children}) {
  return <p className="adm-warning">Estos registros se guardan únicamente en este navegador para tu cuenta. Quien tenga acceso al navegador podría leerlos. Evita equipos compartidos. Los registros antiguos sin propietario se conservan aparte. {children}</p>;
}
