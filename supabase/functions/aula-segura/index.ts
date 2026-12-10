import { createClient } from 'npm:@supabase/supabase-js@2.103.3'

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
}
const reply = (body: object, status=200) => Response.json(body,{status,headers})
const deny = () => reply({error:'No se pudo validar la solicitud.'},403)
const url = Deno.env.get('SUPABASE_URL')!
const options = {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}
const admin = createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,options)

Deno.serve(async req => {
  if(req.method==='OPTIONS') return new Response('ok',{headers})
  if(req.method!=='POST') return deny()
  try {
    const body=await req.json()
    if(body.action==='login') {
      const id=String(body.id??'').trim().toLowerCase()
      if(!/^[a-z0-9.-]{3,32}$/.test(id) || typeof body.password!=='string' || !body.password) return deny()
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id))
      const key_hash=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
      const limit=await admin.rpc('school_login_allowed',{key_hash})
      if(limit.error || limit.data!==true) return deny()
      const {data:p}=await admin.from('profiles').select('id,email').ilike('id_card',id).single()
      const client=createClient(url,Deno.env.get('SUPABASE_ANON_KEY')!,options)
      const {data}=await client.auth.signInWithPassword({email:p?.email || crypto.randomUUID()+'@example.invalid',password:body.password})
      if(!p || !data.session || data.user?.id!==p.id) return deny()
      return reply({access_token:data.session.access_token,refresh_token:data.session.refresh_token})
    }
    const token=req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1]
    if(!token) return deny()
    const {data:{user},error}=await admin.auth.getUser(token)
    if(error || !user) return deny()
    const {data:actor}=await admin.from('profiles').select('role').eq('id',user.id).single()
    if(!['admin','director'].includes(actor?.role)) return deny()
    if(body.action==='resetPassword'||body.action==='deleteUser'){
      if(typeof body.userId!=='string'||body.userId===user.id)return deny()
      const {data:target}=await admin.from('profiles').select('id,role').eq('id',body.userId).single()
      if(!target||!['student','estudiante','teacher','profesor'].includes(target.role))return deny()
      if(body.action==='deleteUser'){
        const result=await admin.auth.admin.deleteUser(target.id)
        if(result.error||result.data.user?.id!==target.id)return deny()
      }else{
        if(typeof body.password!=='string'||body.password.trim().length<8)return deny()
        const result=await admin.auth.admin.updateUserById(target.id,{password:body.password})
        if(result.error||result.data.user?.id!==target.id)return deny()
      }
      return reply({success:true})
    }
    if(body.action==='approve') {
      const {data:q}=await admin.from('profile_requests').select('id,user_id,field_name,new_value').eq('id',body.requestId).eq('status','pending').single()
      if(!q) return deny()
      const payload=JSON.parse(q.new_value)
      if(!payload.reason?.trim()) return deny()
      const change:{email?:string,email_confirm?:boolean,password?:string,app_metadata:Record<string,string>}={
        app_metadata:{school_request:q.id,school_actor:user.id}
      }
      if(q.field_name==='email') {
        change.email=payload.value.trim().toLowerCase()
        change.email_confirm=true
      } else if(q.field_name==='password' && typeof body.password==='string' && body.password.length>=8) {
        change.password=body.password
      } else return deny()
      const updated=await admin.auth.admin.updateUserById(q.user_id,change)
      if(updated.error) return deny()
      const {data:done}=await admin.from('profile_requests').select('status').eq('id',q.id).single()
      if(done?.status!=='approved') return reply({error:'Verifique el estado de la cuenta antes de reintentar.'},409)
      return reply({success:true})
    }
    if(body.action==='email' && typeof body.email==='string' && body.email.trim()) {
      const result=await admin.auth.admin.updateUserById(body.userId,{email:body.email.trim().toLowerCase(),email_confirm:true})
      if(!result.error) return reply({success:true})
    }
    return deny()
  } catch { return deny() }
})