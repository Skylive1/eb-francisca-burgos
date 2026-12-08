import React, { useState, useEffect, useMemo } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  Users,
  UserCheck,
  UserX,
  Clock,
  Search,
  RefreshCw,
  ChevronDown,
  FileText,
  ClipboardCheck,
  HelpCircle,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  BookOpen,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { getAvatarInfo, handleAvatarError } from '../../lib/avatarHelper';

const formatRelativeTime = (isoDate) => {
  if (!isoDate) return 'Nunca';
  const date = new Date(isoDate);
  if (isNaN(date.getTime())) return 'Nunca';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHr / 24);

  if (diffMin < 1) return 'Hace un momento';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  if (diffHr < 24) return `Hace ${diffHr} h`;
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 30) return `Hace ${diffDays} días`;
  return date.toLocaleDateString('es-VE');
};

const SeguimientoEstudiantes = ({ clase, isDarkMode = false }) => {
  const [failed,setFailed] = useState(false);
  const [loading, setLoading] = useState(true);


  const [estudiantes, setEstudiantes] = useState([]);
  const [contenidos, setContenidos] = useState([]);
  const [accesosMap, setAccesosMap] = useState({});
  const [vistasList, setVistasList] = useState([]);

  const [vistaActiva, setVistaActiva] = useState('estudiantes'); // 'estudiantes' | 'contenidos'
  const [filtroAcceso, setFiltroAcceso] = useState('todos'); // 'todos' | 'activos' | 'nunca'
  const [busqueda, setBusqueda] = useState('');
  const [abiertoId, setAbiertoId] = useState(null);

  const cargarSeguimiento = async () => {
    if (!clase?.id) return;
    setLoading(true);
    setFailed(false);

    try {
      const [enrollRes, lessonsRes, accessRes, viewsRes] = await Promise.all([
        supabase
          .from('subject_enrollments')
          .select('student_id, profiles:student_id (id, full_name, id_card, grade, grade_level, avatar_url)')
          .eq('class_id', clase.id),
        supabase
          .from('lessons')
          .select('id, title, lapso, created_at')
          .eq('class_id', clase.id)
          .order('lapso', { ascending: true })
          .order('created_at', { ascending: true }),
        supabase
          .from('student_class_access')
          .select('student_id, first_access_at, last_access_at, access_count')
          .eq('class_id', clase.id),
        supabase
          .from('student_item_views')
          .select('student_id, item_id, item_type, last_viewed_at, view_count')
          .eq('class_id', clase.id),
      ]);

      for (const result of [enrollRes,lessonsRes,accessRes,viewsRes]) if (result.error) throw result.error;
      const listaEstudiantes = (enrollRes.data || [])
        .map((e) => e.profiles)
        .filter(Boolean)
        .sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''));
      setEstudiantes(listaEstudiantes);

      const mapaAccesos = {};
      (accessRes.data || []).forEach((a) => {
        mapaAccesos[a.student_id] = a;
      });
      setAccesosMap(mapaAccesos);
      setVistasList(viewsRes.data || []);

      const lessonsData = lessonsRes.data || [];
      if (lessonsData.length > 0) {
        const lessonIds = lessonsData.map((l) => l.id);
        const lessonById = {};
        lessonsData.forEach((l) => {
          lessonById[l.id] = l;
        });

        const [matRes, taskRes] = await Promise.all([
          supabase.from('materials').select('id, title, lesson_id, created_at').in('lesson_id', lessonIds),
          supabase.from('tasks').select('id, title, type, lesson_id, created_at').in('lesson_id', lessonIds),
        ]);

        if (matRes.error || taskRes.error) throw matRes.error || taskRes.error;
        const unificados = [
          ...(matRes.data || []).map((m) => ({
            id: m.id,
            title: m.title,
            itemType: 'material',
            lessonTitle: lessonById[m.lesson_id]?.title || 'Tema',
            lapso: lessonById[m.lesson_id]?.lapso || '1',
            created_at: m.created_at,
          })),
          ...(taskRes.data || []).map((t) => ({
            id: t.id,
            title: t.title,
            itemType: t.type === 'cuestionario' ? 'cuestionario' : 'tarea',
            lessonTitle: lessonById[t.lesson_id]?.title || 'Tema',
            lapso: lessonById[t.lesson_id]?.lapso || '1',
            created_at: t.created_at,
          })),
        ].sort((a, b) => {
          const lapDiff = String(a.lapso).localeCompare(String(b.lapso));
          return lapDiff !== 0 ? lapDiff : new Date(a.created_at) - new Date(b.created_at);
        });

        setContenidos(unificados);
      } else {
        setContenidos([]);
      }
    } catch (err) {
      setFailed(true);
      console.error('Error cargando seguimiento:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarSeguimiento();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clase?.id]);

  const vistasPorEstudiante = useMemo(() => {
    const map = {};
    vistasList.forEach((v) => {
      if (!map[v.student_id]) map[v.student_id] = {};
      map[v.student_id][v.item_id] = v;
    });
    return map;
  }, [vistasList]);

  const vistasPorContenido = useMemo(() => {
    const map = {};
    vistasList.forEach((v) => {
      if (!map[v.item_id]) map[v.item_id] = {};
      map[v.item_id][v.student_id] = v;
    });
    return map;
  }, [vistasList]);

  const metricas = useMemo(() => {
    const total = estudiantes.length;
    const activos = estudiantes.filter((e) => Boolean(accesosMap[e.id])).length;
    const nunca = total - activos;
    const pctActivos = total > 0 ? Math.round((activos / total) * 100) : 0;
    return { total, activos, nunca, pctActivos };
  }, [estudiantes, accesosMap]);

  const estudiantesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return estudiantes.filter((e) => {
      const haEntrado = Boolean(accesosMap[e.id]);
      if (filtroAcceso === 'activos' && !haEntrado) return false;
      if (filtroAcceso === 'nunca' && haEntrado) return false;
      if (!q) return true;
      return (
        (e.full_name || '').toLowerCase().includes(q) ||
        (e.id_card || '').toLowerCase().includes(q)
      );
    });
  }, [estudiantes, accesosMap, filtroAcceso, busqueda]);

  const contenidosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return contenidos;
    return contenidos.filter(
      (c) =>
        (c.title || '').toLowerCase().includes(q) ||
        (c.lessonTitle || '').toLowerCase().includes(q)
    );
  }, [contenidos, busqueda]);

  const seleccionarFiltroKPI = (filtro) => {
    setVistaActiva('estudiantes');
    setFiltroAcceso(filtro);
    setAbiertoId(null);
  };

  const cardSurface = isDarkMode
    ? 'bg-slate-900/80 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200/80 text-slate-900';

  if (failed) return <div role="alert">No se pudo consultar el seguimiento. <button onClick={cargarSeguimiento}>Reintentar</button></div>;
  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-full border-4 border-vinotinto-800/20 border-t-vinotinto-800 animate-spin" />
        <p className="text-xs font-black uppercase tracking-widest text-slate-400">
          Cargando seguimiento...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* 3 TARJETAS KPI INTERACTIVAS (FILTRAN EN 1 CLIC) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => seleccionarFiltroKPI('todos')}
          className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${
            vistaActiva === 'estudiantes' && filtroAcceso === 'todos'
              ? 'ring-2 ring-vinotinto-700 border-vinotinto-700 shadow-md ' + cardSurface
              : cardSurface + ' hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
              Total Inscritos
            </span>
            <p className="text-2xl font-black mt-0.5">{metricas.total}</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-blue-500/15 text-blue-500 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => seleccionarFiltroKPI('activos')}
          className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${
            vistaActiva === 'estudiantes' && filtroAcceso === 'activos'
              ? 'ring-2 ring-emerald-500 border-emerald-500 shadow-md ' + cardSurface
              : cardSurface + ' hover:border-emerald-300 dark:hover:border-emerald-700'
          }`}
        >
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500 block">
              Han Entrado
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{metricas.activos}</p>
              <span className="text-xs font-black text-emerald-500">{metricas.pctActivos}%</span>
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => seleccionarFiltroKPI('nunca')}
          className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${
            vistaActiva === 'estudiantes' && filtroAcceso === 'nunca'
              ? 'ring-2 ring-red-500 border-red-500 shadow-md ' + cardSurface
              : metricas.nunca > 0
                ? isDarkMode
                  ? 'bg-red-950/20 border-red-500/30 text-slate-100 hover:border-red-400'
                  : 'bg-red-50/60 border-red-200 text-slate-900 hover:border-red-400'
                : cardSurface
          }`}
        >
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-red-500 block">
              Nunca Han Entrado
            </span>
            <p className="text-2xl font-black text-red-600 dark:text-red-400 mt-0.5">{metricas.nunca}</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-red-500/15 text-red-500 flex items-center justify-center">
            <UserX className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* BARRA COMPACTA: CAMBIO DE VISTA + BUSCADOR + ACTUALIZAR */}
      <div className={`p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cardSurface}`}>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => { setVistaActiva('estudiantes'); setAbiertoId(null); }}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all ${
              vistaActiva === 'estudiantes'
                ? 'bg-vinotinto-800 text-white shadow-sm'
                : isDarkMode
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Activity className="w-3.5 h-3.5" /> Estudiantes
          </button>
          <button
            type="button"
            onClick={() => { setVistaActiva('contenidos'); setAbiertoId(null); }}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all ${
              vistaActiva === 'contenidos'
                ? 'bg-vinotinto-800 text-white shadow-sm'
                : isDarkMode
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" /> Materiales y Tareas ({contenidos.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={vistaActiva === 'estudiantes' ? 'Buscar nombre o C.I...' : 'Buscar recurso...'}
              className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs font-bold outline-none transition-all ${
                isDarkMode
                  ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500 focus:border-gold'
                  : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-vinotinto-800 focus:bg-white'
              }`}
            />
          </div>
          <button
            type="button"
            onClick={cargarSeguimiento}
            title="Actualizar seguimiento"
            className={`p-2.5 rounded-xl border transition-all active:scale-95 ${
              isDarkMode
                ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* LISTA INTERACTIVA */}
      {vistaActiva === 'estudiantes' ? (
        estudiantesFiltrados.length === 0 ? (
          <div className={`p-12 rounded-3xl border border-dashed text-center ${cardSurface}`}>
            <p className="text-xs font-black uppercase tracking-widest text-slate-400">
              No hay estudiantes en este filtro
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {estudiantesFiltrados.map((est) => {
              const acceso = accesosMap[est.id];
              const haEntrado = Boolean(acceso);
              const vistasEst = vistasPorEstudiante[est.id] || {};
              const vistosCount = contenidos.filter((c) => Boolean(vistasEst[c.id])).length;
              const pct = contenidos.length > 0 ? Math.round((vistosCount / contenidos.length) * 100) : 0;
              const av = getAvatarInfo(est.avatar_url);
              const abierto = abiertoId === `est-${est.id}`;

              return (
                <div key={est.id} className={`rounded-2xl border overflow-hidden transition-all ${cardSurface}`}>
                  <button
                    type="button"
                    onClick={() => setAbiertoId(abierto ? null : `est-${est.id}`)}
                    className="w-full p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-200 bg-white shrink-0">
                        <img src={av.src} alt={est.full_name} onError={handleAvatarError} className={`w-full h-full ${av.imgClass}`} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-black uppercase italic tracking-tight truncate">
                            {est.full_name}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                            haEntrado
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-red-500/15 text-red-600 dark:text-red-400'
                          }`}>
                            {haEntrado ? 'Activo' : 'Nunca entró'}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-slate-400 block">
                          C.I: {est.id_card || 'No registrada'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="text-left sm:text-right">
                        <span className="text-xs font-black flex items-center gap-1 text-slate-600 dark:text-slate-300">
                          <Clock className="w-3 h-3 opacity-70" />
                          {haEntrado ? formatRelativeTime(acceso.last_access_at) : 'Sin ingresos'}
                        </span>
                        {haEntrado && (
                          <span className="text-[10px] font-bold text-slate-400">
                            {acceso.access_count} {acceso.access_count === 1 ? 'ingreso' : 'ingresos'}
                          </span>
                        )}
                      </div>

                      <div className="w-24">
                        <div className="flex justify-between text-[10px] font-black mb-1">
                          <span className="text-slate-400">Vistos</span>
                          <span>{vistosCount}/{contenidos.length}</span>
                        </div>
                        <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
                          <div
                            className={`h-full rounded-full ${pct >= 75 ? 'bg-emerald-500' : pct > 0 ? 'bg-amber-500' : 'bg-slate-300'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${abierto ? 'rotate-180 text-vinotinto-700' : ''}`} />
                    </div>
                  </button>

                  <AnimatePresence>
                    {abierto && (
                      <Motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className={`px-4 pb-4 pt-3 border-t ${isDarkMode ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-slate-50/70'}`}>
                          {contenidos.length === 0 ? (
                            <p className="text-xs text-slate-400 italic">Sin contenidos publicados en esta materia.</p>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {contenidos.map((c) => {
                                const v = vistasEst[c.id];
                                return (
                                  <div
                                    key={c.id}
                                    className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                                      v
                                        ? isDarkMode
                                          ? 'bg-emerald-950/20 border-emerald-500/25'
                                          : 'bg-emerald-50/70 border-emerald-200/80'
                                        : isDarkMode
                                          ? 'bg-slate-900 border-slate-800'
                                          : 'bg-white border-slate-200/70'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      {v ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                      ) : (
                                        <XCircle className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
                                      )}
                                      <span className="font-bold truncate">{c.title}</span>
                                    </div>
                                    <span className={`text-[10px] font-black shrink-0 ${v ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                                      {v ? formatRelativeTime(v.last_viewed_at) : 'Pendiente'}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </Motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )
      ) : contenidosFiltrados.length === 0 ? (
        <div className={`p-12 rounded-3xl border border-dashed text-center ${cardSurface}`}>
          <p className="text-xs font-black uppercase tracking-widest text-slate-400">
            No hay materiales o tareas registradas
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {contenidosFiltrados.map((item) => {
            const mapItem = vistasPorContenido[item.id] || {};
            const vieron = estudiantes.filter((e) => Boolean(mapItem[e.id]));
            const faltan = estudiantes.filter((e) => !mapItem[e.id]);
            const pct = estudiantes.length > 0 ? Math.round((vieron.length / estudiantes.length) * 100) : 0;
            const abierto = abiertoId === `item-${item.id}`;

            const Icono =
              item.itemType === 'cuestionario'
                ? HelpCircle
                : item.itemType === 'tarea'
                  ? ClipboardCheck
                  : FileText;

            return (
              <div key={item.id} className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
                <button
                  type="button"
                  onClick={() => setAbiertoId(abierto ? null : `item-${item.id}`)}
                  className="w-full p-4 flex items-center justify-between gap-4 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      item.itemType === 'material'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-rose-500/15 text-rose-500'
                    }`}>
                      <Icono className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-slate-400 block">
                        Lapso {item.lapso} • {item.lessonTitle}
                      </span>
                      <span className="text-sm font-black truncate block">{item.title}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-28 text-right">
                      <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 block">
                        {vieron.length}/{estudiantes.length} ({pct}%)
                      </span>
                      <div className={`w-full h-1.5 rounded-full overflow-hidden mt-1 ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${abierto ? 'rotate-180 text-vinotinto-700' : ''}`} />
                  </div>
                </button>

                <AnimatePresence>
                  {abierto && (
                    <Motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className={`px-4 pb-4 pt-3 border-t grid grid-cols-1 md:grid-cols-2 gap-3 ${
                        isDarkMode ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-slate-50/70'
                      }`}>
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Lo vieron ({vieron.length})
                          </span>
                          {vieron.length === 0 ? (
                            <p className="text-xs text-slate-400 italic">Nadie lo ha abierto todavía.</p>
                          ) : (
                            <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                              {vieron.map((e) => (
                                <div key={e.id} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex justify-between gap-2 ${isDarkMode ? 'bg-slate-900' : 'bg-white'}`}>
                                  <span className="truncate">{e.full_name}</span>
                                  <span className="text-[10px] text-slate-400 shrink-0">{formatRelativeTime(mapItem[e.id].last_viewed_at)}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-[10px] font-black uppercase tracking-widest text-red-500 flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5" /> Faltan por ver ({faltan.length})
                          </span>
                          {faltan.length === 0 ? (
                            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">¡Todos lo vieron!</p>
                          ) : (
                            <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                              {faltan.map((e) => (
                                <div key={e.id} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex justify-between gap-2 ${isDarkMode ? 'bg-slate-900' : 'bg-white'}`}>
                                  <span className="truncate">{e.full_name}</span>
                                  {!accesosMap[e.id] && (
                                    <span className="text-[9px] uppercase text-red-500 font-black shrink-0">Sin ingresos</span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </Motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SeguimientoEstudiantes;
