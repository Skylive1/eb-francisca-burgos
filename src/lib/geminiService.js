import {supabase} from './supabaseClient';
export const geminiService={
 async getTutorResponse(message,history=[]){
  const {data:{session}}=await supabase.auth.getSession();
  if(!session)throw Error('Inicia sesión para consultar al tutor.');
  const response=await fetch('/api/tutor',{method:'POST',
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},
   body:JSON.stringify({message,history:history.slice(-6).map(m=>({role:m.role,content:m.content.slice(0,3000)}))})
  });
  const data=await response.json();
  if(!response.ok||!data.text)throw Error(data.error||'El tutor no está disponible.');
  return data.text;
 }
};