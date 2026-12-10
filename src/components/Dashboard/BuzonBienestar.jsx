import React, { useState, useRef, useEffect } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, 
  Send, 
  User, 
  ShieldCheck, 
  MessageSquare, 
  AlertTriangle, 
  Info, 
  Sparkles,
  Wind,
  Smile,
  X,
  EyeOff,
  Bot
} from 'lucide-react';

import { submitReport } from '../../lib/schoolRecords.mjs';
import { supabase } from '../../lib/supabaseClient';

const BuzonBienestar = () => {
  const [mensajes, setMensajes] = useState([
    { 
      id: 1, 
      remitente: 'ai', 
      texto: 'Escribe al equipo de orientación. Tu mensaje queda vinculado a tu cuenta. Si ocultas tu nombre, el panel no lo mostrará, pero el sistema conserva tu identificador.',
      tiempo: 'Ahora' 
    }
  ]);
  const [nuevoMensaje, setNuevoMensaje] = useState("");
  const [esAnonimo, setEsAnonimo] = useState(false);
  const [estaEscribiendo, setEstaEscribiendo] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [mensajes, estaEscribiendo]);

  const [error,setError]=useState('');
  const enviarMensaje=async e=>{
    e.preventDefault();
    const text=nuevoMensaje.trim();
    if(!text||estaEscribiendo)return;
    setEstaEscribiendo(true);setError('');
    try{
      await submitReport(supabase,text,esAnonimo);
      const id=Date.now();
      setMensajes(prev=>[...prev,{id,remitente:'usuario',texto:text,anonimo:esAnonimo,tiempo:'Guardado'},
        {id:id+1,remitente:'sistema',texto:'El mensaje quedó registrado para revisión. Esto no confirma que alguien lo haya leído.',tiempo:'Ahora'}]);
      setNuevoMensaje('');
    }catch{setError('No se pudo confirmar el envío. Conservamos el texto para que puedas revisarlo.')}
    finally{setEstaEscribiendo(false)}
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20">
      
      {/* ═══ HEADER BIENESTAR ═══ */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-6 bg-gradient-to-r from-emerald-600 to-teal-700 rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/4"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
          <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-[1.5rem] flex items-center justify-center border border-white/30 shadow-xl">
             <Heart className="w-8 h-8 text-white fill-current" />
          </div>
          <div className="text-center md:text-left">
            <h2 className="text-3xl font-black italic tracking-tighter leading-none mb-2 uppercase">Buzón de Bienestar</h2>
            <p className="text-emerald-50/70 text-sm font-medium">Un espacio seguro, empático y profesional para escucharte.</p>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-3 px-6 py-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20">
           <ShieldCheck className="w-5 h-5 text-emerald-300" />
           <span className="text-[10px] font-black uppercase tracking-widest">Acceso con tu cuenta</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* ── CHAT INTERFACE (2/3) ── */}
        <div className="lg:col-span-2 flex flex-col h-[600px] bg-white rounded-[3rem] shadow-2xl border border-gray-100 overflow-hidden">
          
          {/* Top Bar Chat */}
          <div className="px-8 py-5 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                 <Bot className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                 <h4 className="text-sm font-black text-gray-900 tracking-tight">Equipo de orientación</h4>
                 <div className="flex items-center gap-1.5">
                   <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                   <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Buzón escolar</span>
                 </div>
              </div>
            </div>
            
            <button 
              disabled={estaEscribiendo} aria-pressed={esAnonimo} onClick={() => setEsAnonimo(!esAnonimo)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${esAnonimo ? 'bg-vinotinto-800 text-white border-vinotinto-900 shadow-lg shadow-vinotinto-200' : 'bg-white text-gray-400 border-gray-100 hover:border-vinotinto-200 hover:text-vinotinto-800'}`}
            >
              <EyeOff className="w-4 h-4" />
              <span className="text-[9px] font-black uppercase tracking-widest">{esAnonimo ? 'Nombre oculto' : 'Nombre visible'}</span>
            </button>
          </div>

          {/* Area de Mensajes */}
          <div aria-live="polite" ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
            {mensajes.map((m, i) => (
              <Motion.div 
                key={m.id}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`flex ${m.remitente === 'usuario' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[85%] rounded-[2rem] p-6 shadow-sm ${
                  m.remitente === 'usuario' 
                    ? 'bg-vinotinto-800 text-white rounded-tr-none' 
                    : 'bg-emerald-50 text-gray-700 border border-emerald-100 rounded-tl-none'
                }`}>
                  {m.remitente === 'usuario' && m.anonimo && (
                    <div className="flex items-center gap-1.5 mb-2 opacity-50">
                      <EyeOff className="w-3 h-3" />
                      <span className="text-[8px] font-black uppercase tracking-widest">Nombre oculto en el panel</span>
                    </div>
                  )}
                  <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">{m.texto}</p>
                  <span className={`text-[9px] font-bold uppercase mt-3 block ${m.remitente === 'usuario' ? 'text-white/40' : 'text-gray-300'}`}>
                    {m.tiempo}
                  </span>
                </div>
              </Motion.div>
            ))}
            
            {estaEscribiendo && (
              <Motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                 <div className="bg-emerald-50 border border-emerald-100 rounded-[2rem] rounded-tl-none p-6 flex gap-1.5">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                 </div>
              </Motion.div>
            )}
          </div>

          {/* Input Bar */}
          <div className="p-8 bg-gray-50/50 border-t border-gray-100">
            <p role="alert">{error}</p><form onSubmit={enviarMensaje} className="flex gap-4">
              <input 
                type="text"
                readOnly={estaEscribiendo} value={nuevoMensaje}
                onChange={(e) => setNuevoMensaje(e.target.value)}
                placeholder="Escribe lo que sientes o lo que quieras compartir..."
                className="flex-1 bg-white border border-gray-100 rounded-[2rem] px-8 py-4 text-sm font-medium outline-none focus:border-emerald-300 focus:shadow-xl focus:shadow-emerald-100 transition-all"
              />
              <button 
                aria-label="Enviar mensaje a orientación" type="submit"
                disabled={!nuevoMensaje.trim() || estaEscribiendo}
                className="p-4 bg-emerald-600 text-white rounded-2xl shadow-lg shadow-emerald-200 hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-30"
              >
                <Send className="w-6 h-6" />
              </button>
            </form>
          </div>
        </div>

        {/* ── SIDEBAR WIDGETS (1/3) ── */}
        <div className="space-y-6">
          <div className="bg-white rounded-[2.5rem] p-8 border border-gray-100 shadow-xl shadow-gray-200/50">
             <div className="flex items-center gap-3 mb-6 text-vinotinto-800">
                <Info className="w-5 h-5" />
                <h4 className="text-xs font-black uppercase tracking-widest">Nuestras Reglas</h4>
             </div>
             <ul className="space-y-4">
               {[
                 { icon: <ShieldCheck className="w-4 h-4" />, text: "El personal autorizado puede revisar tu mensaje." },
                 { icon: <Wind className="w-4 h-4" />, text: "Espacio de calma y desahogo." },
                 { icon: <Smile className="w-4 h-4" />, text: "Sin juicios ni prejuicios." },
                 { icon: <AlertTriangle className="w-4 h-4" />, text: "Este buzón no se atiende en tiempo real. Si hay peligro inmediato, busca a un adulto de confianza o a los servicios de emergencia." }
               ].map((r, i) => (
                 <li key={i} className="flex items-start gap-3 text-[11px] font-semibold text-gray-500 leading-relaxed group">
                    <div className="mt-0.5 p-1 bg-emerald-50 text-emerald-600 rounded-lg group-hover:bg-emerald-100 transition-colors">
                      {r.icon}
                    </div>
                    {r.text}
                 </li>
               ))}
             </ul>
          </div>

          <div className="bg-emerald-900 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-125 transition-transform duration-700">
               <Sparkles className="w-20 h-20" />
            </div>
            <div className="relative z-10">
              <h4 className="text-sm font-black italic mb-4 uppercase tracking-tighter">Consejo del Día</h4>
              <p className="text-xs text-emerald-100/70 font-medium leading-relaxed italic mb-6">
                "No tienes que poder con todo hoy. Respira y recuerda que pedir ayuda es el mayor acto de valentía."
              </p>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default BuzonBienestar;
