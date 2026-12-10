import React from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {ArrowRight,Eye,EyeOff} from 'lucide-react';
import {login} from '../../lib/supabaseClient';
import {localDemoLink} from './localDemo';
import crest from '../../escudo.webp';
import '../Admin/admin.css';

export default function AdminPortal(){
  const navigate=useNavigate();
  const [email,setEmail]=React.useState('');
  const [password,setPassword]=React.useState('');
  const [visible,setVisible]=React.useState(false);
  const [loading,setLoading]=React.useState(false);
  const [error,setError]=React.useState('');
  const demoLink=localDemoLink(email);
  async function submit(e:React.FormEvent){
    e.preventDefault();
    if(demoLink){window.location.assign(demoLink);return}
    setLoading(true);setError('');
    try{navigate(await login(email,password),{replace:true})}
    catch{setError('No se pudo iniciar sesión. Comprueba tus datos y la conexión.')}
    finally{setLoading(false)}
  }
  return <main className="adm-login">
    <div className="adm-login-brand"><img src={crest} alt=""/><strong>Francisca Elena Burgos</strong><p>Unidad Educativa Privada · Dabajuro, Falcón</p></div>
    <section className="adm-login-body">
      <h1>Administración</h1><p>Ingresa con tu cuenta del colegio para abrir el panel.</p>
      <form onSubmit={submit}>
        {error&&<p role="alert">{error}</p>}
        {demoLink&&<a href={demoLink}>Abrir la demostración local</a>}
        <label htmlFor="admin-id">Cédula o correo electrónico</label>
        <input id="admin-id" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/>
        <label htmlFor="admin-password">Contraseña</label>
        <div className="adm-login-pass"><input id="admin-password" autoComplete="current-password" required type={visible?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)}/>
          <button className="adm-icon" type="button" aria-label={visible?'Ocultar contraseña':'Mostrar contraseña'} onClick={()=>setVisible(v=>!v)}>{visible?<EyeOff/>:<Eye/>}</button>
        </div>
        <button type="submit" className="adm-primary" disabled={loading}>{loading?'Ingresando…':'Ingresar al portal'}<ArrowRight size={18}/></button>
      </form>
      <Link to="/">Volver al sitio del colegio</Link>
    </section>
  </main>;
}
