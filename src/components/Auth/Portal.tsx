import { localDemoLink } from './localDemo';
import React from 'react';
import { login } from '../../lib/supabaseClient';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import campus from '../../imagenes/hero-1.jpg';

const Portal = () => {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  
  const demoLink = localDemoLink(email);
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (demoLink) {
      window.location.assign(demoLink);
      return;
    }
    setLoading(true);
    setError('');
    try {
      navigate(await login(email, password), {replace:true});
    } catch {
      setError('No se pudo iniciar sesión. Comprueba tu correo o cédula, contraseña y conexión.');
    } finally {
      setLoading(false);
    }
  };

  const [visible,setVisible]=React.useState(false);
  return <section className="school-login">
    <img src={campus} alt="Patio del colegio"/>
    <div><p className="school-label">Portal académico</p><h1>Aula virtual</h1>
      <p>Ingresa con los datos de tu cuenta del colegio.</p>
      <form onSubmit={handleLogin}>
        {demoLink && <p role="status" className="rounded-lg bg-amber-50 p-4 text-sm text-slate-900">
          Esta cuenta pertenece a la demostración local. Puedes entrar sin escribir la contraseña aquí.{' '}
          <a className="font-bold underline" href={demoLink}>Abrir la demostración</a>
        </p>}
        {error && <p role="alert">{error}</p>}
        <label htmlFor="school-user">Cédula o correo electrónico</label>
        <input id="school-user" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="V-12345678 o correo@ejemplo.com"/>
        <label htmlFor="school-password">Contraseña</label>
        <div className="school-password"><input id="school-password" autoComplete="current-password" type={visible?'text':'password'} required value={password} onChange={e=>setPassword(e.target.value)}/>
        <button type="button" aria-label={visible?'Ocultar contraseña':'Mostrar contraseña'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={20}/>:<Eye size={20}/>}</button></div>
        <button className="school-btn" type="submit" disabled={loading}>{loading?'Ingresando…':'Ingresar al sistema'}<ArrowRight size={18}/></button>
      </form>
      <Link className="school-more" to="/contacto">Necesito ayuda para ingresar</Link>
    </div>
  </section>;
};
export default Portal;
