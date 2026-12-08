import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import Inventario from '../Admin/InventarioCafetin';
import Pedidos from './BandejaPedidos';
import Ventas from './RegistroVentas';

export default function PanelCafetin() {
  const [ready,setReady] = useState(false);
  const [page,setPage] = useState('Pedidos');
  useEffect(()=>{
    let active=true;
    async function verify(){
      const {data:{user}}=await supabase.auth.getUser();
      const profile=user && await supabase.from('profiles').select('role').eq('id',user.id).single();
      if(!active) return;
      if(profile?.data?.role!=='cafetin') window.location.replace('/portal');
      else setReady(true);
    }
    verify().catch(()=>window.location.replace('/portal'));
    return ()=>{active=false};
  },[]);
  if(!ready) return <p role="status">Verificando acceso…</p>;
  const pages={Pedidos,Inventario,Ventas};
  const Page=pages[page];
  return <main className="mx-auto max-w-7xl p-6">
    <h1 className="text-2xl font-bold">Cafetín escolar</h1>
    <nav className="my-5 flex flex-wrap gap-5">
      {Object.keys(pages).map(name=><button key={name} aria-pressed={page===name} className={page===name?'font-bold underline':''} onClick={()=>setPage(name)}>{name}</button>)}
      <button className="ml-auto" onClick={async()=>{await supabase.auth.signOut();window.location.replace('/portal')}}>Cerrar sesión</button>
    </nav>
    <Page isDarkMode={false}/>
  </main>;
}