import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  ClipboardList,
  CalendarDays,
  Users,
  ChartNoAxesColumn,
  Video,
  Wallet,
  HeartHandshake,
  Menu,
  X,
  Sun,
  Moon,
  Bell,
  Search,
  ChevronRight,
  ArrowLeft,
  LogOut,
  UserRound,
  FileCheck2,
} from 'lucide-react';
import { supabase, schoolRoute } from '../../lib/supabaseClient';
import { getAvatarInfo, handleAvatarError } from '../../lib/avatarHelper';
import crest from '../../escudo.webp';
import CentroNotificaciones from '../Dashboard/CentroNotificaciones';
import AIAssistantBubble from '../Dashboard/AIAssistantBubble';
import Overview, { Classes, Heading, group } from './Overview';
import { dayKey, loadAgenda, summarize } from './agenda.mjs';
import '../Admin/admin.css';
import './aula.css';

const Materials = lazy(() => import('../Profesor/GestorMateriales'));
const Students = lazy(() => import('../Profesor/GestorEstudiantes'));
const Tracking = lazy(() => import('../Profesor/SeguimientoEstudiantes'));
const Grades = lazy(() => import('../Dashboard/GestionCalificaciones'));
const Classroom = lazy(() => import('../Dashboard/VistaInteriorClase'));
const Activity = lazy(() => import('../Profesor/ModalVistaContenido'));
const Profile = lazy(() => import('../Dashboard/GestionPerfil'));
const Report = lazy(() => import('../Dashboard/BoletinDigital'));
const Finance = lazy(() => import('../Dashboard/FinanzasEstudiante'));
const Care = lazy(() => import('../Dashboard/BuzonBienestar'));
const Vlog = lazy(() => import('../Dashboard/VlogEscolar'));
const Enrollment = lazy(() => import('../Dashboard/Inscripciones'));

function Dialog({ title, close, children, drawer }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    d.querySelector('input')?.focus();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={'adm-dialog ' + (drawer ? 'adm-drawer' : '')}
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="adm-dialog-inner">
        <div className="adm-dialog-head">
          <h2>{title}</h2>
          <button className="adm-icon" aria-label="Cerrar" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function useUnread(id, showing) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!id) return;
    let active = true;
    async function refresh() {
      const { count, error } = await supabase
        .from('notifications')
        .select('id', { head: true, count: 'exact' })
        .eq('user_id', id)
        .eq('read', false);
      if (active && !error) setCount(count);
    }
    refresh();
    const channel = supabase
      .channel('aula-avisos-' + id)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + id },
        refresh,
      )
      .subscribe();
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [id, showing]);
  return count;
}

export default function PortalAula({ teacher = false, loadClasses, onLogout, rol }) {
  const [person, setPerson] = useState(null),
    [failed, setFailed] = useState(false);
  const logout = useRef(onLogout);
  logout.current = onLogout;
  useEffect(() => {
    let active = true;
    async function verify() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (!active) return;
      if (!user) {
        if (authError?.name === 'AuthRetryableFetchError') throw authError;
        logout.current();
        return;
      }
      const { data: p, error } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (!active) return;
      if (error) throw error;
      const route = schoolRoute(p?.role);
      if (!route) {
        await supabase.auth.signOut({ scope: 'local' });
        window.location.replace('/portal');
        return;
      }
      if (teacher ? !['/profesor', '/admin'].includes(route) : route !== '/dashboard') {
        window.location.replace(route);
        return;
      }
      setPerson({
        id: user.id,
        nombre: p.full_name || (teacher ? 'Docente' : 'Estudiante'),
        cargo: teacher ? 'Docente' : ['Estudiante', p.grade || p.grade_level].filter(Boolean).join(' · '),
        img: getAvatarInfo(p.avatar_url).src,
        avatar_url: p.avatar_url,
        email: p.email || user.email || '',
        cedula: p.id_card || '',
        telefono: p.phone || '',
      });
    }
    verify().catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [teacher]);
  useEffect(()=>{
    if(!person?.id)return;
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
      if(event==='SIGNED_OUT'||(session?.user && session.user.id!==person.id)){
        setPerson(null);
        window.location.replace('/portal');
      }
    });
    return ()=>subscription.unsubscribe();
  },[person?.id]);
  if (!person)
    return (
      <div className="adm-loading" role="status">
        {failed ? (
          <>
            <p>No se pudo verificar tu perfil.</p>
            <button onClick={() => location.reload()}>Reintentar</button>
            <button onClick={onLogout}>Cerrar sesión</button>
          </>
        ) : (
          'Verificando acceso al aula…'
        )}
      </div>
    );
  return <Workspace {...{ teacher, loadClasses, onLogout, rol, person, setPerson }} />;
}
function Workspace({ teacher, loadClasses, onLogout, rol, person, setPerson }) {
  const themeKey = teacher ? 'teacher_theme' : 'student_theme';
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem(themeKey) === 'dark';
    } catch {
      return false;
    }
  });
  const [page, setPage] = useState('home'),
    [course, setCourse] = useState(null),
    [creating, setCreating] = useState(false);
  const [classes, setClasses] = useState(null),
    [classError, setClassError] = useState(false),
    [reload, setReload] = useState(0);
  const [data, setData] = useState(null),
    [problem, setProblem] = useState(false),
    [version, setVersion] = useState(0);
  const [modal, setModal] = useState(''),
    [q, setQ] = useState(''),
    [item, setItem] = useState(null),
    [notice, setNotice] = useState('');
  const [today, setToday] = useState(() => dayKey(new Date()));
  const main = useRef(null),
    request = useRef(0);
  const unread = useUnread(person.id, modal === 'bell');
  const overview = ['home', 'classes', 'tasks', 'calendar'].includes(page);
  useEffect(() => {
    try {
      localStorage.setItem(themeKey, dark ? 'dark' : 'light');
    } catch {}
    const root = document.documentElement,
      previous = root.classList.contains('dark');
    root.classList.toggle('dark', dark);
    return () => root.classList.toggle('dark', previous);
  }, [dark, themeKey]);
  useEffect(() => {
    const timer = setInterval(() => setToday(dayKey(new Date())), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    let active = true;
    setClassError(false);
    loadClasses(supabase, person.id)
      .then((rows) => {
        if (active) setClasses(rows);
      })
      .catch(() => {
        if (active) setClassError(true);
      });
    return () => {
      active = false;
    };
  }, [person.id, loadClasses, reload]);
  useEffect(() => {
    if (!classes || !overview) return;
    let active = true;
    let latest = 0;
    async function refresh() {
      const token = ++latest;
      try {
        const next = await loadAgenda(supabase, classes, teacher ? null : person.id);
        if (active && token === latest) {
          setData(next);
          setProblem(false);
        }
      } catch {
        if (active && token === latest) {
          setData(null);
          setProblem(true);
        }
      }
    }
    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
    };
  }, [classes, teacher, person.id, version, overview, today]);
  const rows = data ? summarize(data.tasks, data.submissions, data.attempts, today) : [];
  const total = rows.reduce((n, t) => n + (teacher ? t.left : Number(!t.done)), 0);
  const labels = {
    home: ['Inicio', LayoutDashboard],
    classes: ['Mis clases', BookOpen],
    tasks: [teacher ? 'Actividades y entregas' : 'Mis tareas', ClipboardList],
    boletin: teacher ? ['Calificaciones', GraduationCap] : ['Boletín digital', FileCheck2],
    estudiantes: ['Estudiantes', Users],
    seguimiento: ['Seguimiento', ChartNoAxesColumn],
    calendar: ['Calendario', CalendarDays],
    vlog: ['Vlog escolar', Video],
    bienestar: ['Bienestar', HeartHandshake],
    finanzas: ['Finanzas', Wallet],
    inscripciones: ['Inscripciones', FileCheck2],
    perfil: ['Mi perfil', UserRound],
    materiales: ['Contenido y actividades', BookOpen],
  };
  const groups = [
    ['', ['home']],
    [
      'Aula virtual',
      teacher
        ? ['classes', 'tasks', 'estudiantes', 'seguimiento', 'boletin']
        : ['classes', 'tasks', 'calendar', 'boletin'],
    ],
    ['Comunidad', teacher ? ['calendar', 'vlog'] : ['vlog', 'bienestar']],
    ...(teacher ? [] : [['Servicios', ['finanzas']]]),
  ];
  const ids = [...groups.flatMap((g) => g[1]), 'perfil'];
  const close = () => setModal('');
  function open(type) {
    setQ('');
    setModal(type);
  }
  function go(id, c = null, create = false) {
    request.current++;
    setNotice('');
    setItem(null);
    close();
    setCourse(c);
    setCreating(create);
    setPage(id);
    main.current?.scrollTo(0, 0);
  }
  function enter(c, id = 'materiales', create = false) {
    go(id, c, create);
    if (!teacher)
      supabase
        .from('classroom_reports')
        .insert({
          student_id: person.id,
          class_id: c.id,
          issue_type: 'Acceso Aula',
          item_title: c.title,
          description: 'Ingreso al aula virtual',
          status: 'resolved',
        })
        .then(({ error }) => {
          if (error) console.error('No se pudo registrar el acceso al aula');
        });
  }
  function navigate(link) {
    const key = String(link).split(/[?#]/)[0].split('/').filter(Boolean).pop();
    const id =
      {
        aula: 'classes',
        'aula-virtual': 'classes',
        materiales: 'classes',
        actividades: 'tasks',
        tareas: 'tasks',
        calendario: 'calendar',
        calificaciones: 'boletin',
        clases: 'classes',
      }[key] || key;
    if (ids.includes(id) || (!teacher && id === 'inscripciones')) go(id);
    else close();
  }
  async function openTask(t) {
    const token = ++request.current;
    close();
    setNotice('Abriendo actividad…');
    const { data: task, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('id', t.id)
      .eq('class_id', t.class_id)
      .single();
    if (token !== request.current) return;
    if (error || !task) {
      setNotice('No se pudo abrir la actividad. Vuelve a intentarlo.');
      return;
    }
    setNotice('');
    setItem({ ...task, itemType: 'tarea', type: task.type || 'tarea' });
  }
  const active = page === 'materiales' ? 'classes' : page;
  const nav = (
    <>
      <button className="adm-brand" onClick={() => go('home')}>
        <img src={crest} alt="" />
        <span>
          Francisca Elena
          <br />
          Burgos<small>Colegio privado</small>
        </span>
      </button>
      <nav aria-label="Secciones">
        {groups.map(([name, items]) => (
          <div key={name}>
            {name && <p>{name}</p>}
            {items.map((id) => {
              const [label, I] = labels[id];
              return (
                <button
                  key={id}
                  data-section={id}
                  aria-current={active === id ? 'page' : undefined}
                  onClick={() => go(id)}
                >
                  <I />
                  {label}
                  {id === 'tasks' && total > 0 && <span className="adm-badge">{total}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="adm-side-end">
        <button onClick={() => go('perfil')} aria-current={page === 'perfil' ? 'page' : undefined}>
          <UserRound />
          Mi perfil
        </button>
        <button onClick={onLogout}>
          <LogOut />
          Cerrar sesión
        </button>
      </div>
    </>
  );

  const waiting = <p role="status">Cargando…</p>;
  const unavailable = classError ? (
    <p role="alert">
      No se pudieron consultar tus clases.{' '}
      <button className="adm-secondary" onClick={() => setReload((n) => n + 1)}>
        Reintentar
      </button>
    </p>
  ) : !classes ? (
    waiting
  ) : null;
  const moduleProps = { rol, isDarkMode: dark };
  function view() {
    if (overview)
      return (
        unavailable || (
          <Overview
            {...{ teacher, person, classes, rows, today, page, go, enter, openTask, labels, problem }}
            loading={!data}
            retry={() => setVersion((n) => n + 1)}
            create={() => open('create')}
          />
        )
      );
    if (['materiales', 'estudiantes', 'seguimiento'].includes(page)) {
      if (!course)
        return (
          unavailable || (
            <>
              <Heading title={labels[page][0]} subtitle="Selecciona una clase para continuar." />
              <Classes {...{ teacher, classes }} enter={(c) => enter(c, page)} />
            </>
          )
        );
      return (
        <>
          <button className="link back" onClick={() => go('classes')}>
            <ArrowLeft />
            Mis clases
          </button>
          {teacher && (
            <>
              <Heading title={course.title} subtitle={group(course)} />
              <div className="tabs">
                {['materiales', 'estudiantes', 'seguimiento'].map((id) => (
                  <button key={id} aria-pressed={page === id} onClick={() => go(id, course)}>
                    {labels[id][0]}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="adm-module" key={page + course.id}>
            {!teacher ? (
              <Classroom curso={course} volver={() => go('classes')} ocultarVolver {...moduleProps} />
            ) : page === 'estudiantes' ? (
              <Students clase={course} {...moduleProps} />
            ) : page === 'seguimiento' ? (
              <Tracking clase={course} {...moduleProps} />
            ) : (
              <Materials clase={course} startActivity={creating} {...moduleProps} />
            )}
          </div>
        </>
      );
    }
    return (
      <div
        className={!teacher && page === 'boletin' ? 'student-report' : 'adm-module'}
        data-module={page}
        key={page}
      >
        <Heading title={labels[page][0]} />
        {page === 'perfil' && (
          <Profile
            {...moduleProps}
            infoUsuario={person}
            onVolver={() => go('home')}
            alActualizar={(p) =>
              setPerson((prev) => ({
                ...prev,
                ...p,
                nombre: p.full_name || p.nombre || prev.nombre,
                img: getAvatarInfo(p.avatar_url ?? p.img).src,
                avatar_url: p.avatar_url ?? null,
              }))
            }
          />
        )}
        {page === 'boletin' && (teacher ? <Grades {...moduleProps} /> : <Report />)}
        {page === 'vlog' && <Vlog rol={teacher ? 'student' : rol} isDarkMode={dark} />}
        {!teacher && page === 'bienestar' && <Care />}
        {!teacher && page === 'finanzas' && <Finance />}
        {!teacher && page === 'inscripciones' && <Enrollment />}
      </div>
    );
  }
  function dialog() {
    if (modal === 'menu') return <div className="adm-side">{nav}</div>;
    if (modal === 'bell')
      return (
        <div className="adm-module notices">
          <CentroNotificaciones user={person} rol={rol} alCerrar={close} alNavegar={navigate} />
        </div>
      );
    const normalize = (s) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
    const courses = (classes || []).map((c) => [
      [c.title, group(c)].filter(Boolean).join(' · '),
      () => enter(c, 'materiales', modal === 'create'),
    ]);
    const choices =
      modal === 'create'
        ? courses
        : [
            ...ids.map((id) => [labels[id][0], () => go(id)]),
            ...courses,
            ...rows.map((t) => [
              t.title + ' · ' + classes.find((c) => c.id === t.class_id)?.title,
              () => openTask(t),
            ]),
          ];
    const matches = choices.filter(([text]) => normalize(text).includes(normalize(q.trim())));
    return (
      <>
        {modal === 'create' && <p>Elige la clase donde quieres publicar la actividad.</p>}
        <input
          aria-label="Buscar"
          placeholder={modal === 'create' ? 'Buscar clase' : 'Buscar sección, clase o actividad'}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="adm-results">
          {matches.length ? (
            matches.map(([name, fn], i) => (
              <button key={i} onClick={fn}>
                {name}
                <ChevronRight />
              </button>
            ))
          ) : (
            <p>Sin coincidencias.</p>
          )}
        </div>
      </>
    );
  }
  return (
    <div className="adm aula" data-theme={dark ? 'dark' : 'light'}>
      <aside className="adm-side">{nav}</aside>
      <div className="adm-work">
        <header className="adm-top">
          <button className="adm-icon adm-menu" aria-label="Abrir menú" onClick={() => open('menu')}>
            <Menu />
          </button>
          <div className="adm-crumb">
            <span>{teacher ? 'Portal del profesor' : 'Portal del estudiante'}</span>
            <ChevronRight />
            <b>{labels[active][0]}</b>
          </div>
          <div className="adm-tools">
            <button className="adm-icon" aria-label="Buscar" onClick={() => open('search')}>
              <Search />
            </button>
            <button
              className="adm-icon"
              aria-label={dark ? 'Modo claro' : 'Modo oscuro'}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              className="adm-icon adm-bell"
              aria-label="Notificaciones"
              title={unread + ' sin leer'}
              onClick={() => open('bell')}
            >
              <Bell />
              {unread > 0 && <i />}
            </button>
            <button className="adm-account" onClick={() => go('perfil')} aria-label="Abrir mi perfil">
              {getAvatarInfo(person.avatar_url).isDefault ? (
                <b aria-hidden="true">
                  {person.nombre
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()}
                </b>
              ) : (
                <img src={person.img} onError={handleAvatarError} alt="" />
              )}
              <span>
                {person.nombre}
                <small>{person.cargo}</small>
              </span>
            </button>
          </div>
        </header>
        <main ref={main}>
          <div
            className={
              'adm-content ' +
              (overview || (!course && ['estudiantes', 'seguimiento'].includes(page)) ? 'adm-home' : '')
            }
          >
            {notice && <p role="status">{notice}</p>}
            <Suspense fallback={waiting}>{view()}</Suspense>
          </div>
        </main>
      </div>
      <div id="aula-overlays" className="adm-module" />
      <div className="assistant">
        <AIAssistantBubble rol={rol} />
      </div>
      {modal && (
        <Dialog
          key={modal}
          title={
            {
              menu: 'Menú',
              bell: 'Notificaciones',
              search: 'Buscar en mi portal',
              create: 'Nueva actividad',
            }[modal]
          }
          close={close}
          drawer={modal === 'menu'}
        >
          {dialog()}
        </Dialog>
      )}
      {item && (
        <Suspense
          fallback={
            <p className="aula-wait" role="status">
              Abriendo actividad…
            </p>
          }
        >
          <Activity
            key={item.id}
            isOpen
            item={item}
            claseId={item.class_id}
            professorId={classes.find((c) => c.id === item.class_id)?.instructor_id}
            isStudentView={!teacher}
            trackStudentView={!teacher}
            isDarkMode={dark}
            onClose={() => {
              setItem(null);
              setVersion((n) => n + 1);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
