import React from 'react';
import { login } from '../../lib/supabaseClient';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Lock, CheckCircle2, ShieldCheck } from 'lucide-react';
import escudoLogo from '../../escudo.webp';

interface FeatureProps {
  text: string;
}

const Feature = ({ text }: FeatureProps) => (
  <div className="flex items-center gap-3 text-[11px] font-black text-white/80 uppercase tracking-widest bg-white/5 border border-white/10 py-3.5 px-5 rounded-2xl shadow-sm hover:border-gold/30 transition-all cursor-default">
    <CheckCircle2 size={18} className="text-gold flex-shrink-0" />
    <span>{text}</span>
  </div>
);

const AdminPortal = () => {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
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

  return (
    <div className="min-h-screen bg-[#120306] flex items-center justify-center p-6 md:p-12 relative overflow-hidden font-sans select-none">
      {/* Background Ambient Glows */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-vinotinto-800/25 blur-[180px] rounded-full"></div>
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gold/10 blur-[180px] rounded-full"></div>
        <div className="absolute top-1/2 left-1/3 w-[400px] h-[400px] bg-vinotinto-900/20 blur-[200px] rounded-full"></div>
      </div>

      <div className="max-w-6xl w-full mx-auto grid lg:grid-cols-2 gap-12 lg:gap-20 items-center relative z-10">

        {/* Left Side: Branding & Features */}
        <div className="space-y-10">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 py-1.5 px-4 bg-gold/10 text-gold rounded-full text-xs font-black uppercase tracking-[0.25em] border border-gold/20 shadow-lg">
              <ShieldCheck size={14} className="text-gold" />
              <span>ACCESO DIGITAL</span>
            </div>

            <h1 className="text-5xl sm:text-6xl xl:text-7xl font-display font-black text-white leading-[0.95] tracking-tight uppercase">
              SISTEMA DE <br />
              <span className="text-gold italic font-extrabold tracking-normal">CONTROL</span> <br />
              DE NOTAS
            </h1>

            <p className="text-white/50 text-base sm:text-lg font-medium leading-relaxed max-w-lg">
              Acceda a su terminal académica para consultar reportes, pagos y boletines digitales.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <Feature text="CONSULTA DE REPORTES" />
            <Feature text="PAGOS ADMINISTRATIVOS" />
            <Feature text="GESTIÓN DE HORARIOS" />
            <Feature text="BOLETINES DIGITALES" />
          </div>
        </div>

        {/* Right Side: Clean White Login Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative w-full max-w-lg mx-auto"
        >
          <div className="absolute -inset-4 bg-gradient-to-tr from-vinotinto-800/30 to-gold/20 blur-3xl rounded-[3.5rem] opacity-40"></div>

          <div className="relative bg-white text-slate-900 p-8 sm:p-12 md:p-14 rounded-[3rem] shadow-[0_30px_90px_-15px_rgba(0,0,0,0.5)] border border-slate-100">

            {/* Header with Crest Logo */}
            <div className="text-center mb-10">
              <div className="w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                <img
                  src={escudoLogo}
                  alt="Escudo Institucional"
                  className="w-full h-full object-contain filter drop-shadow-md"
                />
              </div>
              <h2 className="text-xl sm:text-2xl font-display font-black text-slate-900 uppercase tracking-[0.18em]">
                PORTAL ESTUDIANTIL
              </h2>
              <p className="text-slate-400 text-xs sm:text-sm font-medium mt-2">
                Bienvenido a su terminal académica
              </p>
            </div>

            {/* Form */}
            <form className="space-y-6" onSubmit={handleLogin}>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-red-50 text-red-700 p-4 rounded-2xl border border-red-200 text-xs font-bold text-center shadow-sm"
                >
                  {error}
                </motion.div>
              )}

              {/* Input: Cédula o Correo */}
              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1 block">
                  CÉDULA O CORREO
                </label>
                <div className="relative group">
                  <User className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-vinotinto-800 transition-colors" size={20} />
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="V-12345678 o email@ejemplo.com"
                    className="w-full pl-14 pr-6 py-4 sm:py-5 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold focus:border-vinotinto-800 focus:bg-white outline-none transition-all placeholder:text-slate-300 ring-vinotinto-800/10 focus:ring-4 text-sm"
                  />
                </div>
              </div>

              {/* Input: Contraseña */}
              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1 block">
                  CONTRASEÑA
                </label>
                <div className="relative group">
                  <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-vinotinto-800 transition-colors" size={20} />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-14 pr-6 py-4 sm:py-5 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold focus:border-vinotinto-800 focus:bg-white outline-none transition-all placeholder:text-slate-300 ring-vinotinto-800/10 focus:ring-4 text-sm"
                  />
                </div>
              </div>

              {/* Action Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#7A1C39] hover:bg-[#5c132a] text-white py-5 rounded-2xl font-display font-black uppercase tracking-widest text-sm transition-all shadow-xl shadow-[#7A1C39]/25 hover:shadow-[#7A1C39]/40 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed mt-4"
              >
                {loading ? 'AUTENTICANDO...' : 'INGRESAR AL SISTEMA'}
              </button>
            </form>

          </div>
        </motion.div>

      </div>
    </div>
  );
};

export default AdminPortal;
