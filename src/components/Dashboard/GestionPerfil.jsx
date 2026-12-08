import React, { useState, useEffect, useRef } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Camera,
  Mail,
  Phone,
  CreditCard,
  Save,
  ShieldCheck,
  Lock,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Send,
  Clock,
  X,
  Users,
  Upload,
  Smartphone,
  FileWarning,
  KeyRound,
  ArrowLeft,
  Monitor,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { logAuditEvent, detectDeviceInfo } from '../../lib/auditService';
import {
  INSTITUCION_AVATAR,
  getAvatarInfo,
  handleAvatarError,
  compressAvatarFile,
  isDefaultOrPlaceholderAvatar,
  encodeChangeRequestPayload,
  parseChangeRequestPayload,
} from '../../lib/avatarHelper';

const GestionPerfil = ({
  infoUsuario = {},
  rol,
  alActualizar,
  isDarkMode = false,
  onVolver,
}) => {
  const esAdmin = rol === 'admin' || rol === 'director';
  const esDocente = rol === 'teacher' || rol === 'profesor';
  const esEstudiante = !esAdmin && !esDocente;

  const fileInputRef = useRef(null);
  const deviceInfo = detectDeviceInfo();
  const dispositivoActual = deviceInfo.label;

  const [tabActiva, setTabActiva] = useState('datos'); // 'datos' | 'seguridad'
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [procesandoFoto, setProcesandoFoto] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [datos, setDatos] = useState({
    nombre: '',
    apellido: '',
    cedula: infoUsuario.cedula || '',
    telefono: infoUsuario.telefono || '',
    email: infoUsuario.email || '',
    avatarUrl: isDefaultOrPlaceholderAvatar(infoUsuario.img) ? '' : (infoUsuario.img || ''),
    parentName: '',
    parentPhone: '',
    grade: '',
  });
  const [datosOriginales, setDatosOriginales] = useState(null);

  // Reportes obligatorios de cambio (Correo o Contraseña) para Profesor y Estudiante
  const [misReportes, setMisReportes] = useState([]);
  const [reporteForm, setReporteForm] = useState({
    tipo: 'email', // 'email' | 'password'
    nuevoCorreo: '',
    razon: '',
  });
  const [enviandoReporte, setEnviandoReporte] = useState(false);

  // Cambio directo de contraseña (solo Administrador)
  const [passwordForm, setPasswordForm] = useState({ nueva: '', confirmar: '' });
  const [mostrarPass, setMostrarPass] = useState(false);
  const [cambiandoPass, setCambiandoPass] = useState(false);

  const mostrarFeedback = (type, text) => {
    setFeedback({ type, text });
    window.clearTimeout(mostrarFeedback._t);
    mostrarFeedback._t = window.setTimeout(() => setFeedback(null), 5500);
  };

  const cargarPerfil = async () => {
    setCargando(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        const partes = (infoUsuario.nombre || 'Usuario').trim().split(/\s+/);
        const fallback = {
          nombre: partes[0] || '',
          apellido: partes.slice(1).join(' ') || '',
          cedula: infoUsuario.cedula || '',
          telefono: infoUsuario.telefono || '',
          email: infoUsuario.email || '',
          avatarUrl: isDefaultOrPlaceholderAvatar(infoUsuario.img) ? '' : (infoUsuario.img || ''),
          parentName: '',
          parentPhone: '',
          grade: '',
        };
        setDatos(fallback);
        setDatosOriginales(fallback);
        setCargando(false);
        return;
      }

      const [profileRes, reqRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase
          .from('profile_requests')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(15),
      ]);

      const data = profileRes.data;
      if (data) {
        const partesNombre = (data.full_name || '').trim().split(/\s+/);
        const avatarLimpio = isDefaultOrPlaceholderAvatar(data.avatar_url) ? '' : data.avatar_url;
        const nuevosDatos = {
          nombre: partesNombre[0] || '',
          apellido: partesNombre.slice(1).join(' ') || '',
          cedula: data.id_card || '',
          telefono: data.phone || '',
          email: data.email || user.email || '',
          avatarUrl: avatarLimpio,
          parentName: data.parent_name || '',
          parentPhone: data.parent_phone || '',
          grade: data.grade || data.grade_level || '',
        };
        setDatos(nuevosDatos);
        setDatosOriginales(nuevosDatos);
      }

      if (!reqRes.error && reqRes.data) {
        setMisReportes(reqRes.data);
      }
    } catch (err) {
      console.error('Error cargando perfil:', err);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarPerfil();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hayCambios = Boolean(
    datosOriginales && JSON.stringify(datos) !== JSON.stringify(datosOriginales)
  );

  const manejarCambioAdmin = (e) => {
    if (!esAdmin) return;
    const { name, value } = e.target;
    setDatos((prev) => ({ ...prev, [name]: value }));
  };

  const descartarCambios = () => {
    if (datosOriginales) setDatos(datosOriginales);
    mostrarFeedback('success', 'Se descartaron los cambios sin guardar.');
  };

  const manejarFoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcesandoFoto(true);
    try {
      const compressedDataUrl = await compressAvatarFile(file, 400, 0.85);
      setDatos((prev) => ({ ...prev, avatarUrl: compressedDataUrl }));
      mostrarFeedback('success', 'Foto cargada. Haz clic en "Guardar Cambios" para aplicarla.');
    } catch (err) {
      mostrarFeedback('error', err.message || 'No se pudo procesar la imagen.');
    } finally {
      setProcesandoFoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const restaurarEscudoInstitucional = () => {
    setDatos((prev) => ({ ...prev, avatarUrl: '' }));
    mostrarFeedback(
      'success',
      'Se seleccionó el Escudo Institucional predeterminado. Haz clic en "Guardar Cambios" para confirmar.'
    );
  };

  const guardarCambios = async () => {
    setGuardando(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        mostrarFeedback('error', 'No hay sesión activa para guardar cambios.');
        setGuardando(false);
        return;
      }

      const fullName = `${datos.nombre} ${datos.apellido}`.trim() || infoUsuario.nombre || 'Usuario';
      const avatarValue = datos.avatarUrl && !isDefaultOrPlaceholderAvatar(datos.avatarUrl)
        ? datos.avatarUrl
        : null;

      // Docentes y Estudiantes SOLO pueden actualizar su foto de perfil
      const updatePayload = esAdmin
        ? {
            full_name: fullName,
            id_card: datos.cedula.trim(),
            phone: datos.telefono.trim(),
            avatar_url: avatarValue,
            updated_at: new Date().toISOString(),
          }
        : {
            avatar_url: avatarValue,
            updated_at: new Date().toISOString(),
          };

      const { error: profileError } = await supabase
        .from('profiles')
        .update(updatePayload)
        .eq('id', user.id).select('id').single();

      if (profileError) throw profileError;

      let avisoCorreoAuth = '';
      let correoGuardado = datosOriginales?.email || datos.email;
      if (esAdmin && datosOriginales && datos.email.trim() !== datosOriginales.email.trim()) {
        const {data:auth,error} = await supabase.auth.updateUser({email:datos.email.trim()});
        if (error) throw new Error('Los otros datos se guardaron. El correo no cambió. '+error.message);
        correoGuardado = auth.user.email;
        if (correoGuardado?.toLowerCase() !== datos.email.trim().toLowerCase()) avisoCorreoAuth = ' Confirma el nuevo correo en tu bandeja. El perfil se sincronizará al confirmar.';
      }

      await logAuditEvent({
        action: esAdmin ? 'actualizar_perfil_admin' : 'actualizar_foto_perfil',
        entity: 'profiles',
        entityId: user.id,
        details: esAdmin
          ? `Actualizó datos de perfil administrativo (${fullName})`
          : `Actualizó su foto de perfil (${avatarValue ? 'foto propia' : 'escudo institucional'})`,
      });

      const nuevosDatosFinales = { ...datos, email:correoGuardado, avatarUrl: avatarValue || '' };
      setDatos(nuevosDatosFinales);
      setDatosOriginales(nuevosDatosFinales);

      if (alActualizar) {
        alActualizar({
          full_name: fullName,
          nombre: fullName,
          primerNombre: datos.nombre,
          apellido: datos.apellido,
          cedula: datos.cedula,
          telefono: datos.telefono,
          email: correoGuardado,
          avatar_url: avatarValue,
          img: avatarValue || INSTITUCION_AVATAR,
        });
      }

      mostrarFeedback(
        'success',
        esAdmin
          ? `¡Datos del perfil guardados correctamente!${avisoCorreoAuth}`
          : '¡Foto de perfil actualizada con éxito!'
      );
    } catch (err) {
      console.error('Error guardando perfil:', err);
      mostrarFeedback('error', 'Hubo un error al guardar: ' + (err.message || 'Intenta nuevamente.'));
    } finally {
      setGuardando(false);
    }
  };

  const irAReporte = (tipo) => {
    setReporteForm((prev) => ({
      ...prev,
      tipo,
    }));
    setTabActiva('seguridad');
  };

  const razonValida = reporteForm.razon.trim().length > 0;
  const correoValido =
    reporteForm.tipo !== 'email' ||
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporteForm.nuevoCorreo.trim());
  const puedeEnviarReporte = razonValida && correoValido && !enviandoReporte;

  const manejarEnviarReporte = async (e) => {
    e.preventDefault();

    if (!reporteForm.razon.trim()) {
      mostrarFeedback('error', 'La razón del cambio es obligatoria. Debes escribir el motivo antes de enviar el reporte.');
      return;
    }
    if (reporteForm.tipo === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporteForm.nuevoCorreo.trim())) {
      mostrarFeedback('error', 'Ingresa un correo electrónico válido para solicitar el cambio.');
      return;
    }

    setEnviandoReporte(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Sesión no disponible.');

      const dispositivoVerificado = detectDeviceInfo().label;
      const payloadSerializado = encodeChangeRequestPayload({
        value:
          reporteForm.tipo === 'email'
            ? reporteForm.nuevoCorreo.trim()
            : 'Solicitud de cambio de contraseña',
        device: dispositivoVerificado,
        reason: reporteForm.razon.trim(),
      });

      const { data: inserted, error } = await supabase
        .from('profile_requests')
        .insert({
          user_id: user.id,
          field_name: reporteForm.tipo, // 'email' | 'password'
          new_value: payloadSerializado,
          status: 'pending',
        })
        .select()
        .single();

      if (error) throw error;

      await logAuditEvent({
        action: 'reporte_cambio_credenciales',
        entity: 'profile_requests',
        entityId: inserted?.id || user.id,
        details: `Reportó solicitud de cambio de ${reporteForm.tipo === 'email' ? 'correo electrónico' : 'contraseña'} desde "${dispositivoVerificado}" — Razón: ${reporteForm.razon.trim()}`,
      });

      if (inserted) {
        setMisReportes((prev) => [inserted, ...prev]);
      }

      setReporteForm({
        tipo: reporteForm.tipo,
        nuevoCorreo: '',
        razon: '',
      });
      mostrarFeedback('success', 'Reporte enviado al Administrador correctamente. Recibirás una notificación cuando sea revisado.');
    } catch (err) {
      mostrarFeedback('error', 'Error al enviar el reporte: ' + err.message);
    } finally {
      setEnviandoReporte(false);
    }
  };

  const manejarCambioPasswordAdmin = async (e) => {
    e.preventDefault();
    if (!esAdmin) return;
    if (passwordForm.nueva.length < 6) {
      mostrarFeedback('error', 'La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (passwordForm.nueva !== passwordForm.confirmar) {
      mostrarFeedback('error', 'Las contraseñas no coinciden.');
      return;
    }
    setCambiandoPass(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.auth.updateUser({ password: passwordForm.nueva });
      if (error) throw error;
      const dispositivoVerificado = detectDeviceInfo().label;
      await logAuditEvent({
        action: 'cambiar_password_admin',
        entity: 'profiles',
        entityId: user?.id || null,
        details: `Cambió su contraseña administrativa desde ${dispositivoVerificado}`,
      });
      setPasswordForm({ nueva: '', confirmar: '' });
      mostrarFeedback('success', `Contraseña actualizada con éxito desde ${dispositivoVerificado}.`);
    } catch (err) {
      mostrarFeedback('error', 'No se pudo cambiar la contraseña: ' + err.message);
    } finally {
      setCambiandoPass(false);
    }
  };

  const avatarInfo = getAvatarInfo(datos.avatarUrl);
  const nombreCompleto = `${datos.nombre} ${datos.apellido}`.trim() || infoUsuario.nombre || 'Usuario';

  const cardSurface = isDarkMode
    ? 'bg-[#0d0e12] border-white/10 text-slate-100'
    : 'bg-white border-slate-200/80 text-slate-900';

  const inputEditable = isDarkMode
    ? 'bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus:border-gold focus:bg-white/10'
    : 'bg-slate-50/70 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-vinotinto-800 focus:bg-white';

  const inputLocked = isDarkMode
    ? 'bg-white/[0.03] border-white/5 text-slate-400 cursor-not-allowed select-none'
    : 'bg-slate-100/80 border-slate-200/60 text-slate-500 cursor-not-allowed select-none';

  if (cargando) {
    return (
      <div className="max-w-5xl mx-auto py-24 flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 rounded-full border-4 border-vinotinto-800/20 border-t-vinotinto-800 animate-spin" />
        <p className={`text-xs font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
          Cargando perfil académico...
        </p>
      </div>
    );
  }

  return (
    <Motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto space-y-6 pb-12"
    >
      {/* FEEDBACK TOAST INLINE */}
      <AnimatePresence>
        {feedback && (
          <Motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className={`p-4 rounded-2xl border flex items-center justify-between gap-3 shadow-lg ${
              feedback.type === 'success'
                ? isDarkMode
                  ? 'bg-emerald-950/80 border-emerald-500/30 text-emerald-200'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : isDarkMode
                  ? 'bg-red-950/80 border-red-500/30 text-red-200'
                  : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <div className="flex items-center gap-3">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0" />
              )}
              <span className="text-xs font-bold">{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="p-1 rounded-lg hover:bg-black/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* BOTÓN RETROCEDER AL INICIO */}
      {onVolver && (
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onVolver}
            className={`inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-widest border transition-all active:scale-95 shadow-sm ${
              isDarkMode
                ? 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
                : 'bg-white hover:bg-vinotinto-50 border-slate-200 text-slate-700 hover:text-vinotinto-800'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            Retroceder
            <span className={`hidden sm:inline text-[10px] font-bold normal-case tracking-normal opacity-60`}>
              ({esAdmin ? 'Volver al Dashboard' : 'Volver al Aula Virtual'})
            </span>
          </button>
        </div>
      )}

      {/* ENCABEZADO ACADÉMICO SOBRIO + FOTO DE PERFIL */}
      <div className={`rounded-[2.5rem] border overflow-hidden shadow-xl ${cardSurface}`}>
        <div className="relative h-32 md:h-36 bg-gradient-to-r from-vinotinto-900 via-vinotinto-800 to-rose-950 px-6 md:px-10 py-5 flex items-start justify-between">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(255,255,255,0.12),transparent_55%)] pointer-events-none" />
          <span className="relative z-10 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/25 border border-white/15 text-white text-[10px] font-black uppercase tracking-widest">
            <ShieldCheck className="w-3.5 h-3.5 text-gold" />
            Perfil Académico Institucional
          </span>
        </div>

        <div className="px-6 md:px-10 pb-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 -mt-14 md:-mt-16 relative z-20">
            {/* AVATAR + NOMBRE */}
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 text-center sm:text-left">
              <div className="relative group shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Haz clic para cambiar tu foto de perfil"
                  className="w-28 h-28 md:w-32 md:h-32 rounded-full ring-4 ring-white shadow-xl overflow-hidden relative transition-all cursor-pointer bg-white"
                >
                  <img
                    src={avatarInfo.src}
                    alt={nombreCompleto}
                    onError={handleAvatarError}
                    className={`w-full h-full transition-transform duration-300 group-hover:scale-105 ${avatarInfo.imgClass}`}
                  />
                  <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-1">
                    <Camera className="w-5 h-5 text-gold" />
                    <span className="text-[9px] font-black uppercase tracking-widest">
                      {procesandoFoto ? 'Procesando...' : 'Cambiar Foto'}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Cambiar foto de perfil"
                  className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-vinotinto-800 hover:bg-vinotinto-900 text-white border-2 border-white shadow-lg flex items-center justify-center transition-transform active:scale-90"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={manejarFoto}
                />
              </div>

              <div className="pb-1 space-y-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h2 className={`text-2xl md:text-3xl font-display font-black uppercase italic tracking-tight leading-none ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    {nombreCompleto}
                  </h2>
                  {avatarInfo.isDefault && (
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                      isDarkMode
                        ? 'bg-white/5 border-white/10 text-slate-300'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}>
                      Escudo Institucional
                    </span>
                  )}
                </div>
                <p className={`text-[11px] font-black uppercase tracking-[0.18em] ${isDarkMode ? 'text-gold' : 'text-vinotinto-800'}`}>
                  {infoUsuario.cargo || (esAdmin ? 'Administrador' : esDocente ? 'Docente Titular' : `Estudiante${datos.grade ? ` • ${datos.grade}` : ''}`)}
                </p>
              </div>
            </div>

            {/* BOTONES DE FOTO Y GUARDADO */}
            <div className="flex flex-wrap items-center justify-center md:justify-end gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={procesandoFoto}
                className={`px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest border flex items-center gap-2 transition-all ${
                  isDarkMode
                    ? 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                {procesandoFoto ? 'Procesando...' : 'Cambiar Foto'}
              </button>

              {!avatarInfo.isDefault && (
                <button
                  type="button"
                  onClick={restaurarEscudoInstitucional}
                  className={`px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest border flex items-center gap-2 transition-all ${
                    isDarkMode
                      ? 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/20 text-amber-300'
                      : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Usar Escudo
                </button>
              )}

              {hayCambios && (
                <button
                  type="button"
                  onClick={descartarCambios}
                  disabled={guardando}
                  className={`px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    isDarkMode
                      ? 'bg-white/5 hover:bg-white/10 text-slate-300'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  Descartar
                </button>
              )}

              <button
                type="button"
                onClick={guardarCambios}
                disabled={guardando || !hayCambios}
                className={`px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all shadow-lg ${
                  hayCambios
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25 cursor-pointer'
                    : isDarkMode
                      ? 'bg-white/5 text-slate-500 cursor-not-allowed shadow-none'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                }`}
              >
                {guardando ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    {hayCambios ? 'Guardar Cambios' : 'Sin cambios'}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* NAVEGACIÓN DE 2 PESTAÑAS */}
          <div className={`mt-7 pt-5 border-t flex flex-wrap gap-2 ${isDarkMode ? 'border-white/10' : 'border-slate-100'}`}>
            <button
              type="button"
              onClick={() => setTabActiva('datos')}
              className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center gap-2.5 transition-all ${
                tabActiva === 'datos'
                  ? 'bg-vinotinto-800 text-white shadow-lg shadow-vinotinto-900/20'
                  : isDarkMode
                    ? 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                    : 'bg-slate-100/80 text-slate-600 hover:bg-vinotinto-50 hover:text-vinotinto-800'
              }`}
            >
              <User className="w-4 h-4" />
              Datos Personales
            </button>

            <button
              type="button"
              onClick={() => setTabActiva('seguridad')}
              className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center gap-2.5 transition-all ${
                tabActiva === 'seguridad'
                  ? 'bg-vinotinto-800 text-white shadow-lg shadow-vinotinto-900/20'
                  : isDarkMode
                    ? 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                    : 'bg-slate-100/80 text-slate-600 hover:bg-vinotinto-50 hover:text-vinotinto-800'
              }`}
            >
              <Lock className="w-4 h-4" />
              {esAdmin ? 'Seguridad y Contraseña' : 'Reportar Cambio (Correo / Clave)'}
            </button>
          </div>
        </div>
      </div>

      {/* CONTENIDO DE LA PESTAÑA ACTIVA */}
      <AnimatePresence mode="wait">
        {tabActiva === 'datos' && (
          <Motion.div
            key="datos"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-6 md:p-10 rounded-[2.5rem] border shadow-xl space-y-8 ${cardSurface}`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-black uppercase italic tracking-tight">
                  Datos Personales
                </h3>
                <p className={`text-xs font-medium mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  {esAdmin
                    ? 'Como Administrador puedes modificar todos los datos de tu cuenta directamente y guardar los cambios.'
                    : 'Por seguridad académica estos datos son de solo lectura. Solo puedes cambiar tu foto de perfil o enviar un reporte para cambiar correo o contraseña.'}
                </p>
              </div>
              {hayCambios && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-black uppercase tracking-widest self-start">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  Cambios sin guardar
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* NOMBRE */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                    Nombre(s)
                  </label>
                  {!esAdmin && (
                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Solo lectura
                    </span>
                  )}
                </div>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    name="nombre"
                    disabled={!esAdmin}
                    readOnly={!esAdmin}
                    value={datos.nombre}
                    onChange={manejarCambioAdmin}
                    className={`w-full pl-11 pr-4 py-3.5 rounded-2xl border font-bold text-sm outline-none transition-all ${
                      esAdmin ? inputEditable : inputLocked
                    }`}
                  />
                </div>
              </div>

              {/* APELLIDO */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                    Apellido(s)
                  </label>
                  {!esAdmin && (
                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Solo lectura
                    </span>
                  )}
                </div>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    name="apellido"
                    disabled={!esAdmin}
                    readOnly={!esAdmin}
                    value={datos.apellido}
                    onChange={manejarCambioAdmin}
                    className={`w-full pl-11 pr-4 py-3.5 rounded-2xl border font-bold text-sm outline-none transition-all ${
                      esAdmin ? inputEditable : inputLocked
                    }`}
                  />
                </div>
              </div>

              {/* CÉDULA */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                    Cédula de Identidad
                  </label>
                  {!esAdmin && (
                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Solo lectura
                    </span>
                  )}
                </div>
                <div className="relative">
                  <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    name="cedula"
                    disabled={!esAdmin}
                    readOnly={!esAdmin}
                    value={datos.cedula}
                    onChange={manejarCambioAdmin}
                    className={`w-full pl-11 pr-4 py-3.5 rounded-2xl border font-bold text-sm outline-none transition-all ${
                      esAdmin ? inputEditable : inputLocked
                    }`}
                  />
                </div>
              </div>

              {/* TELÉFONO */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                    Número de Teléfono
                  </label>
                  {!esAdmin && (
                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Solo lectura
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    name="telefono"
                    disabled={!esAdmin}
                    readOnly={!esAdmin}
                    value={datos.telefono}
                    onChange={manejarCambioAdmin}
                    placeholder={esAdmin ? 'Ej: +58 412 1234567' : 'No registrado'}
                    className={`w-full pl-11 pr-4 py-3.5 rounded-2xl border font-bold text-sm outline-none transition-all ${
                      esAdmin ? inputEditable : inputLocked
                    }`}
                  />
                </div>
              </div>

              {/* CORREO ELECTRÓNICO */}
              <div className="space-y-2 md:col-span-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                    Correo Electrónico Institucional
                  </label>
                  {esAdmin ? (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      Editable (Admin)
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => irAReporte('email')}
                      className="text-[10px] font-black uppercase tracking-wider text-vinotinto-700 dark:text-gold hover:underline flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" /> Reportar cambio de correo
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    name="email"
                    disabled={!esAdmin}
                    readOnly={!esAdmin}
                    value={datos.email}
                    onChange={manejarCambioAdmin}
                    className={`w-full pl-11 pr-4 py-3.5 rounded-2xl border font-bold text-sm outline-none transition-all ${
                      esAdmin ? inputEditable : inputLocked
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* DATOS DEL REPRESENTANTE (SOLO LECTURA PARA ESTUDIANTE) */}
            {esEstudiante && (datos.parentName || datos.parentPhone) && (
              <div className={`pt-6 border-t space-y-4 ${isDarkMode ? 'border-white/10' : 'border-slate-100'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-vinotinto-700 dark:text-gold" />
                    <h4 className="text-xs font-black uppercase tracking-widest">
                      Datos del Representante
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Solo lectura
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 ml-1">
                      Nombre del Representante
                    </label>
                    <input
                      type="text"
                      disabled
                      readOnly
                      value={datos.parentName || 'No registrado'}
                      className={`w-full px-4 py-3.5 rounded-2xl border font-bold text-sm ${inputLocked}`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 ml-1">
                      Teléfono del Representante
                    </label>
                    <input
                      type="text"
                      disabled
                      readOnly
                      value={datos.parentPhone || 'No registrado'}
                      className={`w-full px-4 py-3.5 rounded-2xl border font-bold text-sm ${inputLocked}`}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ACCESO RÁPIDO A REPORTAR CAMBIO DE CORREO O CONTRASEÑA (PROFESOR / ESTUDIANTE) */}
            {!esAdmin && (
              <div className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                isDarkMode
                  ? 'bg-vinotinto-950/30 border-vinotinto-800/30 text-slate-300'
                  : 'bg-vinotinto-50/70 border-vinotinto-100 text-vinotinto-900'
              }`}>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-vinotinto-700 dark:text-gold shrink-0 mt-0.5" />
                  <p className="text-xs font-medium leading-relaxed">
                    ¿Necesitas cambiar tu <strong>correo electrónico</strong> o tu <strong>contraseña</strong>? Envía un reporte al Administrador indicando el dispositivo y la razón obligatoria del cambio.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => irAReporte('email')}
                    className="px-4 py-2.5 rounded-xl bg-vinotinto-800 hover:bg-vinotinto-900 text-white text-[10px] font-black uppercase tracking-widest transition-all"
                  >
                    Cambiar Correo
                  </button>
                  <button
                    type="button"
                    onClick={() => irAReporte('password')}
                    className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                      isDarkMode
                        ? 'bg-white/5 hover:bg-white/10 border-white/15 text-white'
                        : 'bg-white hover:bg-slate-50 border-vinotinto-200 text-vinotinto-800'
                    }`}
                  >
                    Cambiar Contraseña
                  </button>
                </div>
              </div>
            )}
          </Motion.div>
        )}

        {tabActiva === 'seguridad' && (
          <Motion.div
            key="seguridad"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            {esAdmin ? (
              /* ADMINISTRADOR: CAMBIO DIRECTO DE CONTRASEÑA */
              <form
                onSubmit={manejarCambioPasswordAdmin}
                className={`p-6 md:p-8 rounded-[2.5rem] border shadow-xl space-y-5 lg:col-span-2 max-w-xl ${cardSurface}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-vinotinto-800/10 text-vinotinto-800 dark:text-gold flex items-center justify-center">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black uppercase italic tracking-tight">
                      Cambiar Contraseña (Administrador)
                    </h3>
                    <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      Actualiza tu clave de acceso de forma directa.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* DISPOSITIVO DETECTADO AUTOMÁTICAMENTE */}
                  <div className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
                    isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
                      {deviceInfo.deviceType === 'Teléfono Móvil' ? (
                        <Smartphone className="w-4 h-4" />
                      ) : (
                        <Monitor className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[9px] font-black uppercase tracking-widest text-slate-400">
                        Dispositivo detectado automáticamente
                      </span>
                      <span className="text-xs font-black block truncate">{dispositivoActual}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 ml-1">
                      Nueva Contraseña
                    </label>
                    <div className="relative">
                      <input
                        type={mostrarPass ? 'text' : 'password'}
                        value={passwordForm.nueva}
                        onChange={(e) => setPasswordForm((p) => ({ ...p, nueva: e.target.value }))}
                        placeholder="Mínimo 6 caracteres"
                        className={`w-full pl-4 pr-11 py-3.5 rounded-2xl border font-bold text-sm outline-none transition-all ${inputEditable}`}
                      />
                      <button
                        type="button"
                        onClick={() => setMostrarPass((v) => !v)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-vinotinto-700"
                      >
                        {mostrarPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 ml-1">
                      Confirmar Contraseña
                    </label>
                    <input
                      type={mostrarPass ? 'text' : 'password'}
                      value={passwordForm.confirmar}
                      onChange={(e) => setPasswordForm((p) => ({ ...p, confirmar: e.target.value }))}
                      placeholder="Repite la nueva contraseña"
                      className={`w-full px-4 py-3.5 rounded-2xl border font-bold text-sm outline-none transition-all ${inputEditable}`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={cambiandoPass || !passwordForm.nueva || !passwordForm.confirmar}
                  className="w-full py-3.5 rounded-2xl bg-vinotinto-800 hover:bg-vinotinto-900 disabled:opacity-40 text-white text-xs font-black uppercase tracking-widest shadow-lg transition-all"
                >
                  {cambiandoPass ? 'Actualizando...' : 'Actualizar Contraseña'}
                </button>
              </form>
            ) : (
              <>
                {/* PROFESOR / ESTUDIANTE: FORMULARIO DE REPORTE OBLIGATORIO AL ADMIN */}
                <form
                  onSubmit={manejarEnviarReporte}
                  className={`p-6 md:p-8 rounded-[2.5rem] border shadow-xl space-y-5 ${cardSurface}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-vinotinto-800/10 text-vinotinto-800 dark:text-gold flex items-center justify-center shrink-0">
                      <FileWarning className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black uppercase italic tracking-tight">
                        Reporte de Cambio al Administrador
                      </h3>
                      <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        Solicita cambio de correo electrónico o contraseña indicando dispositivo y razón obligatoria.
                      </p>
                    </div>
                  </div>

                  {/* TIPO DE CAMBIO */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 block ml-1">
                      ¿Qué deseas cambiar?
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setReporteForm((p) => ({ ...p, tipo: 'email' }))}
                        className={`p-3.5 rounded-2xl border text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                          reporteForm.tipo === 'email'
                            ? 'bg-vinotinto-800 text-white border-vinotinto-800 shadow-md'
                            : isDarkMode
                              ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Mail className="w-4 h-4" /> Correo
                      </button>
                      <button
                        type="button"
                        onClick={() => setReporteForm((p) => ({ ...p, tipo: 'password' }))}
                        className={`p-3.5 rounded-2xl border text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                          reporteForm.tipo === 'password'
                            ? 'bg-vinotinto-800 text-white border-vinotinto-800 shadow-md'
                            : isDarkMode
                              ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <KeyRound className="w-4 h-4" /> Contraseña
                      </button>
                    </div>
                  </div>

                  {/* NUEVO CORREO (SI APLICA) */}
                  {reporteForm.tipo === 'email' && (
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 ml-1">
                        Nuevo Correo Electrónico <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="email"
                          required
                          value={reporteForm.nuevoCorreo}
                          onChange={(e) => setReporteForm((p) => ({ ...p, nuevoCorreo: e.target.value }))}
                          placeholder="ejemplo@correo.com"
                          className={`w-full pl-11 pr-4 py-3.5 rounded-2xl border font-bold text-sm outline-none transition-all ${inputEditable}`}
                        />
                      </div>
                    </div>
                  )}

                  {/* DISPOSITIVO DETECTADO AUTOMÁTICAMENTE POR EL SISTEMA */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <label className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                        Dispositivo identificado por el sistema
                      </label>
                      <span className="text-[9px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        Automático
                      </span>
                    </div>
                    <div className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
                      isDarkMode
                        ? 'bg-emerald-950/20 border-emerald-500/25 text-slate-100'
                        : 'bg-emerald-50/60 border-emerald-200/80 text-slate-800'
                    }`}>
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        {deviceInfo.deviceType === 'Teléfono Móvil' ? (
                          <Smartphone className="w-4 h-4" />
                        ) : (
                          <Monitor className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black truncate">{dispositivoActual}</p>
                        <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          Tipo: {deviceInfo.deviceType} • Sistema: {deviceInfo.os} • Navegador: {deviceInfo.browser}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* RAZÓN OBLIGATORIA */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <label className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                        Razón del cambio <span className="text-red-500">* Obligatoria</span>
                      </label>
                      <span className="text-[10px] font-bold text-slate-400">
                        {reporteForm.razon.trim().length}/300
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={300}
                      required
                      value={reporteForm.razon}
                      onChange={(e) => setReporteForm((p) => ({ ...p, razon: e.target.value }))}
                      placeholder="Explica obligatoriamente el motivo por el cual solicitas este cambio..."
                      className={`w-full px-4 py-3.5 rounded-2xl border font-medium text-sm outline-none resize-none transition-all ${
                        !razonValida
                          ? isDarkMode
                            ? 'bg-red-950/20 border-red-500/40 text-white placeholder:text-slate-500 focus:border-red-400'
                            : 'bg-red-50/40 border-red-300 text-slate-900 placeholder:text-slate-400 focus:border-red-500'
                          : inputEditable
                      }`}
                    />
                    {!razonValida && (
                      <p className="text-[11px] font-bold text-red-500 flex items-center gap-1.5 px-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        Debes escribir la razón del cambio para poder enviar el reporte.
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={!puedeEnviarReporte}
                    className={`w-full py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-lg ${
                      puedeEnviarReporte
                        ? 'bg-vinotinto-800 hover:bg-vinotinto-900 text-white cursor-pointer'
                        : isDarkMode
                          ? 'bg-white/5 text-slate-500 cursor-not-allowed shadow-none'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                    }`}
                  >
                    <Send className="w-4 h-4" />
                    {enviandoReporte ? 'Enviando reporte...' : 'Enviar Reporte al Administrador'}
                  </button>
                </form>

                {/* HISTORIAL DE REPORTES ENVIADOS */}
                <div className={`p-6 md:p-8 rounded-[2.5rem] border shadow-xl space-y-5 ${cardSurface}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-gold flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black uppercase italic tracking-tight">
                        Mis Reportes Enviados
                      </h3>
                      <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        Estado de las solicitudes enviadas al Administrador.
                      </p>
                    </div>
                  </div>

                  {misReportes.length === 0 ? (
                    <div className={`p-10 rounded-2xl border border-dashed text-center ${
                      isDarkMode ? 'border-white/10 text-slate-500' : 'border-slate-200 text-slate-400'
                    }`}>
                      <Clock className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p className="text-xs font-bold">Aún no has enviado ningún reporte.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                      {misReportes.map((rep) => {
                        const parsed = parseChangeRequestPayload(rep.new_value);
                        const esPass = rep.field_name === 'password';
                        return (
                          <div
                            key={rep.id}
                            className={`p-4 rounded-2xl border space-y-2 ${
                              isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200/80'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-black uppercase tracking-wide flex items-center gap-1.5">
                                {esPass ? (
                                  <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                                ) : (
                                  <Mail className="w-3.5 h-3.5 text-blue-500" />
                                )}
                                {esPass ? 'Cambio de Contraseña' : 'Cambio de Correo'}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shrink-0 ${
                                  rep.status === 'approved'
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                    : rep.status === 'rejected'
                                      ? 'bg-red-500/15 text-red-600 dark:text-red-300'
                                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                }`}
                              >
                                {rep.status === 'approved'
                                  ? 'Aprobado'
                                  : rep.status === 'rejected'
                                    ? 'Rechazado'
                                    : 'Pendiente'}
                              </span>
                            </div>

                            {!esPass && parsed.value && (
                              <p className="text-xs font-bold text-vinotinto-700 dark:text-gold truncate">
                                Nuevo correo: {parsed.value}
                              </p>
                            )}

                            {parsed.device && (
                              <p className={`text-[11px] font-semibold flex items-center gap-1.5 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                                <Smartphone className="w-3 h-3 shrink-0 opacity-70" />
                                Dispositivo: {parsed.device}
                              </p>
                            )}

                            {parsed.reason && (
                              <p className={`text-[11px] leading-relaxed italic ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                “{parsed.reason}”
                              </p>
                            )}

                            <p className="text-[10px] text-slate-400">
                              {rep.created_at ? new Date(rep.created_at).toLocaleString('es-VE') : ''}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </Motion.div>
        )}
      </AnimatePresence>
    </Motion.div>
  );
};

export default GestionPerfil;
