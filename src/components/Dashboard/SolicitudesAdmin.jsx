import React, { useState, useEffect } from 'react';
import { motion as Motion } from 'framer-motion';
import {
  Check,
  X,
  Clock,
  ShieldAlert,
  Mail,
  Phone,
  ArrowRight,
  KeyRound,
  Smartphone,
  MessageSquareText,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { schoolAction } from '../../lib/supabaseClient';
import {
  getAvatarInfo,
  handleAvatarError,
  parseChangeRequestPayload,
} from '../../lib/avatarHelper';



const FIELD_LABELS = {
  email: 'Correo Electrónico',
  password: 'Contraseña',
  phone: 'Teléfono',
  full_name: 'Nombre Completo',
  id_card: 'Cédula de Identidad',
};

const SolicitudesAdmin = ({ isDarkMode }) => {
  const [solicitudes, setSolicitudes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [procesandoId, setProcesandoId] = useState(null);

  useEffect(() => {
    fetchSolicitudes();
  }, []);

  const fetchSolicitudes = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profile_requests')
        .select(`
          *,
          profiles:user_id (full_name, email, phone, avatar_url, role, id_card)
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSolicitudes(data || []);
    } catch (err) {
      console.error('Error fetching requests:', err);
    } finally {
      setLoading(false);
    }
  };

  const [claves,setClaves] = useState({});
  const procesarSolicitud = async (solicitud, aprobado) => {
    const password = claves[solicitud.id] || '';
    if (aprobado && solicitud.field_name === 'password' && password.length < 8) {
      alert('Asigna una contraseña de al menos ocho caracteres.');
      return;
    }
    if (aprobado && !window.confirm('Confirma que verificaste la identidad del solicitante y el cambio de acceso.')) return;
    setProcesandoId(solicitud.id);
    try {
      if (aprobado) {
        const result=await schoolAction({action:'approve',requestId:solicitud.id,password:solicitud.field_name==='password'?password:undefined});
        if (!result.success) throw new Error('No se confirmó el cambio.');
      } else {
        const {error}=await supabase.rpc('reject_school_request',{request_id:solicitud.id});
        if (error) throw error;
      }
      setClaves(prev=>({...prev,[solicitud.id]:''}));
      alert(!aprobado?'Solicitud rechazada.':solicitud.field_name==='password'?'Contraseña actualizada. Comunícala por un canal privado verificado.':'Correo de acceso actualizado.');
      await fetchSolicitudes();
    } catch (err) {
      alert(err.message);
    } finally { setProcesandoId(null); }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className={`text-4xl font-black tracking-tighter italic uppercase mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
          Reportes de <span className="text-vinotinto-800">Cambio</span>
        </h2>
        <p className="text-sm text-gray-400 font-medium">
          Revisa los reportes enviados por docentes y estudiantes para cambio de correo electrónico o contraseña, incluyendo el dispositivo y la razón obligatoria.
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-vinotinto-500 border-t-transparent animate-spin rounded-full" />
          <p className="text-xs font-black uppercase tracking-widest text-gray-500">Cargando reportes...</p>
        </div>
      ) : solicitudes.length === 0 ? (
        <div className={`p-20 rounded-[3rem] border border-dashed text-center ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200 shadow-xl'}`}>
          <ShieldAlert className="w-16 h-16 text-gray-300 mx-auto mb-4 opacity-40" />
          <p className="text-xl font-black text-gray-400 uppercase tracking-widest">No hay reportes pendientes</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {solicitudes.map((sol) => {
            const parsed = parseChangeRequestPayload(sol.new_value);
            const avatarInfo = getAvatarInfo(sol.profiles?.avatar_url);
            const esPassword = sol.field_name === 'password';
            const esEmail = sol.field_name === 'email';
            const campoLabel = FIELD_LABELS[sol.field_name] || sol.field_name;
            const roleLabel =
              sol.profiles?.role === 'teacher' || sol.profiles?.role === 'profesor'
                ? 'Docente'
                : sol.profiles?.role === 'admin'
                  ? 'Admin'
                  : 'Estudiante';

            return (
              <Motion.div
                key={sol.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-7 rounded-[2.5rem] border relative overflow-hidden transition-all flex flex-col justify-between gap-6 ${
                  isDarkMode ? 'bg-white/5 border-white/10 shadow-2xl' : 'bg-white border-gray-100 shadow-xl'
                }`}
              >
                <div className="space-y-5">
                  {/* CABECERA DEL USUARIO */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-white shadow-md bg-white shrink-0">
                        <img
                          src={avatarInfo.src}
                          alt={sol.profiles?.full_name || 'Usuario'}
                          onError={handleAvatarError}
                          className={`w-full h-full ${avatarInfo.imgClass}`}
                        />
                      </div>
                      <div className="min-w-0">
                        <h4 className={`font-black uppercase italic tracking-tight truncate ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                          {sol.profiles?.full_name || 'Usuario'}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5">
                          <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-vinotinto-800/15 text-vinotinto-700 dark:text-gold">
                            {roleLabel}
                          </span>
                          <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
                            <Clock size={10} /> {new Date(sol.created_at).toLocaleString('es-VE')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* DETALLE DEL REPORTE */}
                  <div className={`p-5 rounded-3xl space-y-3.5 ${isDarkMode ? 'bg-black/30 border border-white/5' : 'bg-slate-50 border border-slate-100'}`}>
                    <div className="flex items-center gap-2">
                      {esPassword ? (
                        <KeyRound size={15} className="text-amber-500" />
                      ) : esEmail ? (
                        <Mail size={15} className="text-blue-500" />
                      ) : (
                        <Phone size={15} className="text-emerald-500" />
                      )}
                      <span className="text-[11px] font-black uppercase tracking-widest text-vinotinto-700 dark:text-gold">
                        Solicita cambiar: {campoLabel}
                      </span>
                    </div>

                    {esPassword ? (
                      <p className={`text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                        El usuario solicita autorización / restablecimiento de su contraseña de acceso.
                      </p>
                    ) : (
                      <div className="flex items-center gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-[9px] font-black text-gray-400 uppercase mb-0.5">Actual</p>
                          <p className="text-xs font-bold text-gray-400 truncate italic">
                            {sol.profiles?.[sol.field_name] || 'No registrado'}
                          </p>
                        </div>
                        <ArrowRight className="text-vinotinto-400 shrink-0" size={16} />
                        <div className="flex-1 min-w-0">
                          <p className="text-[9px] font-black text-vinotinto-500 uppercase mb-0.5">Solicitado</p>
                          <p className={`text-xs font-black truncate ${isDarkMode ? 'text-gold' : 'text-vinotinto-800'}`}>
                            {parsed.value || sol.new_value}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* DISPOSITIVO */}
                    <div className={`pt-3 border-t flex items-start gap-2.5 ${isDarkMode ? 'border-white/10' : 'border-slate-200/70'}`}>
                      <Smartphone size={14} className="text-indigo-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="block text-[9px] font-black uppercase tracking-widest text-slate-400">
                          Dispositivo declarado
                        </span>
                        <span className={`text-xs font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                          {parsed.device || 'No especificado'}
                        </span>
                      </div>
                    </div>

                    {/* RAZÓN OBLIGATORIA */}
                    <div className={`pt-3 border-t flex items-start gap-2.5 ${isDarkMode ? 'border-white/10' : 'border-slate-200/70'}`}>
                      <MessageSquareText size={14} className="text-amber-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="block text-[9px] font-black uppercase tracking-widest text-slate-400">
                          Razón del cambio
                        </span>
                        <p className={`text-xs font-medium leading-relaxed ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                          {parsed.reason || 'Sin razón registrada (solicitud anterior)'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                 {esPassword && <label className="block text-sm font-semibold">Nueva contraseña
                  <input type="password" autoComplete="new-password" minLength={8} value={claves[sol.id] || ''} onChange={e=>setClaves(prev=>({...prev,[sol.id]:e.target.value}))} placeholder="Mínimo 8 caracteres" className="mt-2 block w-full rounded-lg border p-3 text-slate-900" />
                </label>}
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={procesandoId === sol.id}
                    onClick={() => procesarSolicitud(sol, false)}
                    className="flex-1 py-3.5 bg-red-500/10 text-red-500 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <X size={14} /> Rechazar
                  </button>
                  <button
                    type="button"
                    disabled={procesandoId === sol.id}
                    onClick={() => procesarSolicitud(sol, true)}
                    className="flex-[2] py-3.5 bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Check size={14} />
                    {procesandoId === sol.id ? 'Procesando...' : esPassword ? 'Aprobar y cambiar contraseña' : 'Aprobar Cambio'}
                  </button>
                </div>
              </Motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SolicitudesAdmin;
