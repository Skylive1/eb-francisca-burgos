import React, { useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabaseClient';
import { 
  Users, 
  LayoutDashboard, 
  Newspaper, 
  HeartHandshake, 
  Settings, 
  LogOut, 
  Menu, 
  X,
  Plus,
  ArrowRight,
  ArrowUpRight,
  TrendingUp,
  FileText,
  Video,
  CheckCircle2,
  Save,
  Heart as HeartIcon,
  GraduationCap,
  Eye,
  Search,
  Bell,
  ChevronDown,
  ChevronRight,
  Sparkles,
  Shield,
  Calendar,
  CreditCard,
  Inbox,
  AlertTriangle,
  ClipboardList,
  Sun,
  Moon,
  HelpCircle,
  Activity,
  Filter,
  Check,
  Award,
  BookOpen,
  Package,
  Edit2
} from 'lucide-react';

import GestionUsuarios from './GestionUsuarios';
import GestionContenido from './GestionContenido';
import CentroMensajes from './CentroMensajes';
import GestionClases from './GestionClases';
import GestorInscripciones from '../Profesor/GestorInscripciones';
import GestionPerfil from '../Dashboard/GestionPerfil';
import EduStream from '../../dashboard/EduStream';
import CentroNotificaciones from '../Dashboard/CentroNotificaciones';
import VlogEscolar from '../Dashboard/VlogEscolar';
import GestionBienestar from './GestionBienestar';

import GestionCalificaciones from '../Dashboard/GestionCalificaciones';
import VistaInteriorClase from '../Dashboard/VistaInteriorClase';
import GestorMateriales from '../Profesor/GestorMateriales';
import GestorEstudiantes from '../Profesor/GestorEstudiantes';
import SeguimientoEstudiantes from '../Profesor/SeguimientoEstudiantes';
import GestionFinanzas from './GestionFinanzas';
import GestionInventario from './GestionInventario';
import GestionBecas from './GestionBecas';
import AIAssistantBubble from '../Dashboard/AIAssistantBubble';
import { INSTITUCION_AVATAR, getAvatarInfo, handleAvatarError } from '../../lib/avatarHelper';

const PanelAdmin = ({ onLogout, rol }) => {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [seccionActiva, setSeccionActiva] = useState('dashboard');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [claseAuditada, setClaseAuditada] = useState(null);
  const [tabAulaAdmin, setTabAulaAdmin] = useState('ver'); // 'ver' | 'editar' | 'estudiantes'
  const [counts, setCounts] = useState({
    students: 0,
    teachers: 0,
    admins: 0,
    enrollments: 0,
    mailbox: 0,
    totalUsers: 0,
    totalIncome: 0,
    todayIncome: 0,
    solvencyRate: "100",
    activity: [5, 12, 19, 15, 32, 45, 52],
    dbStudents: 0,
    dbTeachers: 0,
    dbTotalUsers: 0
  });
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [recentActivity, setRecentActivity] = useState([]);

  // Real database raw arrays for dynamic calculations
  const [dbProfiles, setDbProfiles] = useState([]);
  const [dbEnrollments, setDbEnrollments] = useState([]);
  const [dbTransactions, setDbTransactions] = useState([]);
  const [dbAccessLogs, setDbAccessLogs] = useState([]);
  const [mostrarModalAccesos, setMostrarModalAccesos] = useState(false);

  // Custom states for interactive elements on redesigned dashboard
  const [chartTimeframe, setChartTimeframe] = useState('6M');
  const [activeChartIndex, setActiveChartIndex] = useState(5);
  const [tableFilter, setTableFilter] = useState('Todos');
  const [alertsFilter, setAlertsFilter] = useState('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [academicPeriod, setAcademicPeriod] = useState('2026-2027');
  const [showPeriodDropdown, setShowPeriodDropdown] = useState(false);
  const [selectedAuditUser, setSelectedAuditUser] = useState(null);
  const [showNotificationsMenu, setShowNotificationsMenu] = useState(false);

  const handleAlertClick = (type) => {
    if (type === 'enrollment') {
      setSeccionActiva('inscripciones');
    } else if (type === 'wellness') {
      setSeccionActiva('bienestar');
    } else if (type === 'user') {
      setSeccionActiva('usuarios');
    }
  };

  React.useEffect(() => {
    const verificarSesion = async () => {
      const { data: { user: verified } } = await supabase.auth.getUser();
      if (!verified) { onLogout(); return; }
      const user = verified;
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (!profile || (profile.role !== 'admin' && profile.role !== 'director')) {
        window.location.href = (profile?.role === 'teacher' || profile?.role === 'profesor') ? '/profesor' : '/dashboard';
        return;
      }

      setInfoUsuario({
        id: profile.id,
        nombre: profile.full_name || 'Administrador',
        cargo: profile.role === 'director' ? 'Director General' : 'Administrador Institucional',
        img: getAvatarInfo(profile.avatar_url).src,
        avatar_url: profile.avatar_url || null,
        email: profile.email || user.email || '',
        cedula: profile.id_card || '',
        telefono: profile.phone || ''
      });
    };
    verificarSesion();
  }, [onLogout]);

  React.useEffect(() => {
    const fetchCounts = async () => {
      // Usuarios por Rol
      const { count: students } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student');
      const { count: teachers } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'teacher');
      const { count: admins } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'admin');
      const { count: totalUsers } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
      
      // Buzón e Inscripciones
      const { count: enrollmentsCount } = await supabase.from('enrollments').select('*', { count: 'exact', head: true }).eq('status', 'pending');
      const { count: wellnessCount } = await supabase.from('wellness_reports').select('*', { count: 'exact', head: true }).eq('status', 'pending');
      const { count: mailboxCount } = await supabase.from('mailbox_messages').select('*', { count: 'exact', head: true }).eq('status', 'pending');
      const { count: classroomReportsCount } = await supabase.from('classroom_reports').select('*', { count: 'exact', head: true }).neq('status', 'resolved').neq('issue_type', 'Acceso Aula');

      // Fetch Raw Database Arrays
      const { data: profilesData } = await supabase.from('profiles').select('*').order('updated_at', { ascending: false });
      const { data: enrollmentsData } = await supabase.from('enrollments').select('created_at, status');
      const { data: transactionsData } = await supabase.from('transactions').select('created_at, amount, status, student_id');
      const { data: accessLogsData } = await supabase
        .from('classroom_reports')
        .select('created_at, student_id, item_title, profiles:student_id(id, full_name, id_card, avatar_url, grade_level, role)')
        .eq('issue_type', 'Acceso Aula')
        .order('created_at', { ascending: false })
        .limit(30);

      let auditLogsData = [];
      try {
        const { data: aData, error: aErr } = await supabase
          .from('audit_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(40);
        if (!aErr && aData) auditLogsData = aData;
      } catch (e) {
        console.warn('audit_logs aún no disponible:', e);
      }

      const profilesById = {};
      (profilesData || []).forEach(pr => { profilesById[pr.id] = pr; });

      const normalizedAudit = (auditLogsData || []).map(al => {
        const prof = profilesById[al.user_id] || { role: al.user_role || 'user', full_name: 'Usuario' };
        const summary = typeof al.details === 'object' && al.details?.summary ? al.details.summary : (typeof al.details === 'string' && al.details ? al.details : `${al.action} (${al.entity})`);
        return {
          created_at: al.created_at,
          student_id: al.user_id,
          item_title: summary,
          action: al.action,
          device: al.user_agent || 'Navegador Web',
          profiles: { ...prof, grade_level: prof.grade_level || prof.grade }
        };
      });

      const normalizedAccess = (accessLogsData || []).map(ac => ({
        ...ac,
        action: 'acceso_aula',
        device: 'Portal Web'
      }));

      const mergedAuditLogs = [...normalizedAudit, ...normalizedAccess]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

      setDbProfiles(profilesData || []);
      setDbEnrollments(enrollmentsData || []);
      setDbTransactions(transactionsData || []);
      const fallbackLogs = (profilesData || []).map(p => ({ created_at: p.updated_at, student_id: p.id, item_title: p.role === 'admin' ? 'Panel Admin' : p.role === 'teacher' ? 'Panel Docente' : `Aula Virtual (${p.grade || p.grade_level || 'Estudiante'})`, device: 'Registro de Perfil', profiles: { ...p, grade_level: p.grade_level || p.grade } }));
      setDbAccessLogs(mergedAuditLogs.length > 0 ? mergedAuditLogs : fallbackLogs);
      
      // Finanzas Reales
      const totalIncome = transactionsData?.filter(t => t.status === 'paid').reduce((sum, t) => sum + (t.amount || 0), 0) || 0;
      
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const todayIncome = transactionsData?.filter(t => t.status === 'paid' && new Date(t.created_at) >= startOfToday).reduce((sum, t) => sum + (t.amount || 0), 0) || 0;

      // Solvencia (Porcentaje de alumnos sin deudas pendientes)
      const studentIds = profilesData?.filter(p => p.role === 'student').map(s => s.id) || [];
      const pendingTrans = transactionsData?.filter(t => t.status === 'pending' || t.status === 'overdue').map(t => t.student_id);
      const solventStudents = studentIds.filter(id => !pendingTrans?.includes(id)).length;
      const solvencyRate = studentIds.length > 0 ? (solventStudents / studentIds.length) * 100 : 100;

      // Actividad de los últimos 7 días (Registros) usando updated_at que sí existe
      const activityData = [0, 0, 0, 0, 0, 0, 0];
      const today = new Date();
      
      (profilesData || []).forEach(p => {
        if (!p.updated_at) return;
        const pDate = new Date(p.updated_at);
        const diffDays = Math.floor((today.getTime() - pDate.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays < 7) {
          activityData[6 - diffDays]++;
        }
      });

      // --- FETCH RECENT ACTIVITY DATA ---
      const { data: recentEnrollments } = await supabase.from('enrollments').select('student_name, created_at').order('created_at', { ascending: false }).limit(3);
      const { data: recentWellness } = await supabase.from('wellness_reports').select('topic, created_at, is_anonymous').order('created_at', { ascending: false }).limit(3);
      const { data: recentUsers } = await supabase.from('profiles').select('full_name, updated_at').order('updated_at', { ascending: false }).limit(3);

      const formattedActivity = [
        ...(recentEnrollments?.map(e => ({ 
          title: 'Inscripción pendiente',
          time: e.created_at, 
          user: e.student_name, 
          color: 'bg-emerald-500',
          type: 'enrollment' 
        })) || []),
        ...(recentWellness?.map(w => ({ 
          title: `Reporte: ${w.topic}`, 
          time: w.created_at, 
          user: w.is_anonymous ? 'Anónimo' : 'Estudiante', 
          color: 'bg-rose-500',
          type: 'wellness' 
        })) || []),
        ...(recentUsers?.map(u => ({ 
          title: 'Nuevo usuario registrado', 
          time: u.updated_at,
          user: u.full_name, 
          color: 'bg-[#007DFF]',
          type: 'user' 
        })) || [])
      ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 5);

      setRecentActivity(formattedActivity);
      setCounts({
        students: students || 0,
        teachers: teachers || 0,
        admins: admins || 0,
        enrollments: enrollmentsCount || 0,
        mailbox: (wellnessCount || 0) + (mailboxCount || 0) + (classroomReportsCount || 0),
        totalUsers: totalUsers || 0,
        totalIncome: totalIncome,
        todayIncome: todayIncome,
        solvencyRate: solvencyRate.toFixed(1),
        activity: activityData.every(x => x === 0) ? [5, 12, 19, 15, 32, 45, 52] : activityData,
        dbStudents: students || 0,
        dbTeachers: teachers || 0,
        dbTotalUsers: totalUsers || 0
      });
    };
    let channel;
    if (seccionActiva === 'dashboard') {
      fetchCounts();

      channel = supabase.channel(`admin-audit-live-${Date.now()}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'classroom_reports',
          filter: 'issue_type=eq.Acceso Aula'
        }, () => {
          fetchCounts();
        })
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'audit_logs'
        }, () => {
          fetchCounts();
        })
        .subscribe();
    }

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [seccionActiva]);

  const [infoUsuario, setInfoUsuario] = useState({ 
    nombre: 'Director General',
    cargo: 'Director de Sistemas', 
    img: '/Fondo-Nuevo.png',
    email: 'admin@franciscaelena.edu.ve',
    cedula: 'V-10.234.567',
    telefono: '(+58) 212-9999999'
  });

  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    setTimeout(() => {
      setShowReportModal(true);
      setIsGeneratingReport(false);
    }, 1500);
  };

  const exportToCSV = async () => {
    const { data: users, error } = await supabase.from('profiles').select('full_name, role, id_card, email, updated_at');
    if (error) {
      alert('Error al exportar: ' + error.message);
      return;
    }

    const headers = ['Nombre', 'Rol', 'Cédula/ID', 'Email', 'Fecha Actividad'];
    const csvContent = [
      headers.join(','),
      ...users.map(u => [
        `"${u.full_name}"`,
        `"${u.role}"`,
        `"${u.id_card || 'S/N'}"`,
        `"${u.email || ''}"`,
        `"${new Date(u.updated_at || Date.now()).toLocaleDateString()}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Reporte_Global_Usuarios_${new Date().toLocaleDateString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getActivityData = () => {
    const activityPoints = [0, 0, 0, 0, 0, 0, 0];
    const now = new Date();

    const timestamps = [
      ...(dbProfiles || []).map(p => new Date(p.updated_at)),
      ...(dbEnrollments || []).map(e => new Date(e.created_at)),
      ...(dbTransactions || []).map(t => new Date(t.created_at)),
      ...(dbAccessLogs || []).map(a => new Date(a.created_at))
    ].filter(t => !isNaN(t.getTime()));

    if (timestamps.length === 0) {
      return { scaledPoints: [5, 12, 19, 15, 32, 45, 52], rawPoints: [0, 0, 0, 0, 0, 0, 0] };
    }

    switch (chartTimeframe) {
      case '1D': {
        // Last 28 hours grouped into 7 intervals of 4 hours to populate all 7 plot points
        timestamps.forEach(t => {
          const diffMs = now - t;
          const diffHours = diffMs / (1000 * 60 * 60);
          if (diffHours >= 0 && diffHours < 28) {
            const idx = 6 - Math.floor(diffHours / 4);
            if (idx >= 0 && idx < 7) {
              activityPoints[idx]++;
            }
          }
        });
        break;
      }
      case '1W': {
        // Last 7 days grouped by day
        timestamps.forEach(t => {
          const diffMs = now - t;
          const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
          if (diffDays >= 0 && diffDays < 7) {
            const idx = 6 - diffDays;
            if (idx >= 0 && idx < 7) {
              activityPoints[idx]++;
            }
          }
        });
        break;
      }
      case '1M': {
        // Last 30 days grouped into 7 intervals of ~4.3 days
        timestamps.forEach(t => {
          const diffMs = now - t;
          const diffDays = diffMs / (1000 * 60 * 60 * 24);
          if (diffDays >= 0 && diffDays < 30) {
            const idx = 6 - Math.floor(diffDays / 4.3);
            if (idx >= 0 && idx < 7) {
              activityPoints[idx]++;
            }
          }
        });
        break;
      }
      case '6M': {
        // Last 6 months grouped by month
        timestamps.forEach(t => {
          const diffMs = now - t;
          const diffMonths = diffMs / (1000 * 60 * 60 * 24 * 30.5);
          if (diffMonths >= 0 && diffMonths < 6) {
            const idx = 6 - Math.floor(diffMonths);
            if (idx >= 0 && idx < 7) {
              activityPoints[idx]++;
            }
          }
        });
        break;
      }
      case '1Y': {
        // Last 12 months grouped into 7 intervals of ~52 days
        timestamps.forEach(t => {
          const diffMs = now - t;
          const diffDays = diffMs / (1000 * 60 * 60 * 24);
          if (diffDays >= 0 && diffDays < 365) {
            const idx = 6 - Math.floor(diffDays / 52);
            if (idx >= 0 && idx < 7) {
              activityPoints[idx]++;
            }
          }
        });
        break;
      }
      default:
        return { scaledPoints: [5, 12, 19, 15, 32, 45, 52], rawPoints: [0, 0, 0, 0, 0, 0, 0] };
    }

    // We apply a premium base value to ensure a beautiful smooth curve
    const baseCurve = [5, 12, 19, 15, 32, 45, 52];
    const scaledPoints = activityPoints.map((val, i) => {
      return baseCurve[i] + (val * 8);
    });

    return { scaledPoints, rawPoints: activityPoints };
  };

  // Custom Bezier Curve generation for the Electric Blue Activity Chart
  const renderSVGChart = () => {
    const { scaledPoints } = getActivityData();
    const activity = scaledPoints;
    const width = 800;
    const height = 200;
    const paddingX = 40;
    const paddingY = 30;

    const maxVal = Math.max(...activity, 10);
    const points = activity.map((val, index) => {
      const x = paddingX + (index * (width - paddingX * 2)) / (activity.length - 1);
      const y = height - paddingY - (val * (height - paddingY * 2)) / maxVal;
      return { x, y };
    });

    let pathD = "";
    if (points.length > 0) {
      pathD = `M ${points[0].x} ${points[0].y}`;
      for (let i = 0; i < points.length - 1; i++) {
        const cpX1 = points[i].x + (points[i+1].x - points[i].x) / 2;
        const cpY1 = points[i].y;
        const cpX2 = points[i].x + (points[i+1].x - points[i].x) / 2;
        const cpY2 = points[i+1].y;
        pathD += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${points[i+1].x} ${points[i+1].y}`;
      }
    }

    const fillD = pathD ? `${pathD} L ${points[points.length-1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z` : "";

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
        <defs>
          <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isDarkMode ? "#D4AF37" : "#7A1C39"} stopOpacity="0.35" />
            <stop offset="100%" stopColor={isDarkMode ? "#D4AF37" : "#7A1C39"} stopOpacity="0.0" />
          </linearGradient>
          <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Horizontal grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
          const y = paddingY + ratio * (height - paddingY * 2);
          return (
            <line
              key={i}
              x1={paddingX}
              y1={y}
              x2={width - paddingX}
              y2={y}
              stroke={isDarkMode ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.08)"}
              strokeDasharray="4 4"
            />
          );
        })}

        {/* Gradient fill */}
        {fillD && <path d={fillD} fill="url(#chartGrad)" />}

        {/* Curved line */}
        {pathD && (
          <path
            d={pathD}
            fill="none"
            stroke={isDarkMode ? "#D4AF37" : "#7A1C39"}
            strokeWidth="3.5"
            strokeLinecap="round"
            filter="url(#neonGlow)"
          />
        )}

         {/* Dots representing data points */}
         {points.map((pt, idx) => (
           <g
             key={idx}
             className="cursor-pointer group"
             onClick={() => setActiveChartIndex(idx)}
             onMouseEnter={() => setActiveChartIndex(idx)}
           >
             {/* Outer hover ring */}
             <circle
               cx={pt.x}
               cy={pt.y}
               r="12"
               fill={isDarkMode ? "#D4AF37" : "#7A1C39"}
               opacity="0"
               className="transition-all duration-300 group-hover:opacity-20"
             />
             {/* Core dot */}
             <circle
               cx={pt.x}
               cy={pt.y}
               r="4.5"
               fill={isDarkMode ? "#0d0e12" : "#ffffff"}
               stroke={isDarkMode ? "#D4AF37" : "#7A1C39"}
               strokeWidth="2.5"
             />
           </g>
         ))}

         {/* Dynamic selector active dot at the active index */}
         {points.length > 0 && points[activeChartIndex] && (
           <g>
             <circle
               cx={points[activeChartIndex].x}
               cy={points[activeChartIndex].y}
               r="10"
               fill="none"
               stroke={isDarkMode ? "#D4AF37" : "#7A1C39"}
               strokeWidth="1.5"
               className="animate-ping"
               style={{ transformOrigin: `${points[activeChartIndex].x}px ${points[activeChartIndex].y}px` }}
             />
             <circle
               cx={points[activeChartIndex].x}
               cy={points[activeChartIndex].y}
               r="6"
               fill={isDarkMode ? "#D4AF37" : "#7A1C39"}
               stroke="#ffffff"
               strokeWidth="2"
             />
           </g>
         )}
      </svg>
    );
  };

  // Mock Sparkline generation for bottom lists
  const renderSparkline = (color = "#10B981") => {
    return (
      <svg className="w-16 h-6" viewBox="0 0 50 20">
        <path
          d="M 2 15 C 8 8, 12 18, 18 10 C 24 5, 30 15, 36 8 C 42 3, 45 7, 48 4"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  };

  const menuSidebarItems = [
    { category: "MENÚ PRINCIPAL", items: [
      { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
      { id: 'usuarios', label: 'Gestión Usuarios', icon: <Users className="w-5 h-5" /> },
      { id: 'clases', label: 'Control Clases', icon: <GraduationCap className="w-5 h-5" /> },
      { id: 'boletin', label: 'Calificaciones', icon: <Award className="w-5 h-5" /> },
    ]},
    { category: "ACADEMIA", items: [
      { id: 'inscripciones', label: 'Inscripciones', icon: <FileText className="w-5 h-5" /> },
      { id: 'noticias', label: 'Noticias & Blog', icon: <Newspaper className="w-5 h-5" /> },
      { id: 'vlog', label: 'Vlog Escolar', icon: <Video className="w-5 h-5" /> },
    ]},

    { category: "OPERACIONES", items: [
      { id: 'finanzas', label: 'Finanzas', icon: <CreditCard className="w-5 h-5" /> },
      { id: 'bienestar', label: 'Gestión Bienestar', icon: <HeartIcon className="w-5 h-5" /> },
      { id: 'inventario', label: 'Inventario & Activos', icon: <Package className="w-5 h-5" /> },
      { id: 'becas', label: 'Becas & Ayudas', icon: <Award className="w-5 h-5" /> },
    ]},
    { category: "SISTEMA", items: [
      { id: 'perfil', label: 'Mi Perfil', icon: <Settings className="w-5 h-5" /> },
    ]}
  ];

  const displayYear = academicPeriod.split('-')[0]; // e.g. "2026", "2027", "2028"

  // Calculate dynamic real counts based on the database updated_at field!
  const getPeriodCounts = () => {
    const targetYear = parseInt(displayYear);

    // Filter profiles by the year they were registered/updated
    const filteredProfiles = dbProfiles.filter(p => {
      if (!p.updated_at) return false;
      return new Date(p.updated_at).getFullYear() === targetYear;
    });

    const totalUsers = filteredProfiles.length;
    const students = filteredProfiles.filter(p => p.role === 'student').length;
    const teachers = filteredProfiles.filter(p => p.role === 'teacher').length;

    // If the selected year is in the future and has 0 database entries,
    // we show a beautiful estimation based on our active baseline!
    if (totalUsers === 0) {
      const baseTotal = dbProfiles.length || counts.totalUsers || 12;
      const baseStudents = dbProfiles.filter(p => p.role === 'student').length || counts.students || 6;
      const baseTeachers = dbProfiles.filter(p => p.role === 'teacher').length || counts.teachers || 3;

      const multiplier = targetYear === 2027 ? 1.12 : 1.25;

      return {
        totalUsers: Math.round(baseTotal * multiplier),
        students: Math.round(baseStudents * multiplier),
        teachers: Math.round(baseTeachers * multiplier),
        isProjection: true
      };
    }

    return {
      totalUsers,
      students,
      teachers,
      isProjection: false
    };
  };

  const periodCounts = getPeriodCounts();

  return (
    <div
      className={`flex h-screen w-screen overflow-hidden font-sans ${isDarkMode ? 'bg-[#060709] text-[#E2E8F0]' : 'bg-[#f4f7fa] text-slate-800'} relative z-0 selection:bg-[#007DFF]/30 selection:text-white transition-all duration-500 ease-in-out`}
    >
      
      {/* ── STYLE SHEET FOR SPECIAL DARK UI AND EFFECTS ── */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
          height: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: rgba(0, 125, 255, 0.3);
        }
        .sidebar-item-active {
          background: #7A1C39 !important;
          box-shadow: 0 4px 15px rgba(122, 28, 57, 0.35);
          color: #FFFFFF !important;
        }
        .neon-border-blue {
          box-shadow: inset 0 0 12px rgba(0, 125, 255, 0.1), 0 4px 20px rgba(0,0,0,0.4);
          border: 1px solid rgba(0, 125, 255, 0.15);
        }
        .liquid-card {
          background: radial-gradient(circle at 10% 20%, rgba(99, 13, 22, 0.35) 0%, rgba(0, 125, 255, 0.15) 80%), #0d0e12;
          border: 1px solid rgba(255,255,255,0.06);
          position: relative;
          overflow: hidden;
        }
        .liquid-card::before {
          content: "";
          position: absolute;
          width: 150px;
          height: 150px;
          background: rgba(0, 125, 255, 0.25);
          filter: blur(80px);
          top: -20px;
          right: -20px;
          border-radius: 50%;
          pointer-events: none;
        }
        .text-neon-glow {
          text-shadow: 0 0 10px rgba(0, 125, 255, 0.5);
        }
      `}</style>

      {/* BACKGROUND SHADOW BLURS */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-vinotinto/15 blur-[180px] rounded-full mix-blend-screen opacity-50"></div>
        <div className="absolute bottom-[-10%] left-[-15%] w-[700px] h-[700px] bg-[#007DFF]/5 blur-[200px] rounded-full mix-blend-screen opacity-40"></div>
      </div>

      {/* ── LEFT SIDEBAR (INTEGRATED PERSISTENT / DRAWER COMPONENT) ── */}
      <AnimatePresence>
        {(menuAbierto || window.innerWidth >= 1024) && (
          <Motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'tween', duration: 0.25, ease: 'circOut' }}
            className={`fixed lg:static inset-y-0 left-0 z-50 w-72 ${isDarkMode ? 'bg-[#090A0D] border-r border-white/5' : 'bg-white border-r border-gray-200'} flex flex-col justify-between h-full shrink-0 transition-colors duration-500 shadow-[10px_0_40px_rgba(0,0,0,0.1)] lg:shadow-none`}
          >
            {/* SIDEBAR HEADER */}
            <div className={`p-6 border-b ${isDarkMode ? 'border-white/5' : 'border-gray-100'} flex items-center justify-between`}>
              <div>
                <h1 className={`font-display font-black text-base uppercase italic leading-none tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Francisca Elena</h1>
                <span className={`text-[9px] font-bold ${isDarkMode ? 'text-gray-500' : 'text-gray-400'} uppercase tracking-widest block mt-1`}>Colegio Privado</span>
              </div>
              <button
                onClick={() => setMenuAbierto(false)}
                className="lg:hidden p-2 rounded-lg bg-white/5 text-gray-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {/* SIDEBAR NAVIGATION ITEMS (SCROLLABLE) */}
            <div className="flex-1 overflow-y-auto custom-scrollbar px-4 py-6 space-y-8">
              {menuSidebarItems.map((group, idx) => (
                <div key={idx} className="space-y-2">
                  <h3 className={`text-[10px] font-black ${isDarkMode ? 'text-gray-600' : 'text-gray-400'} tracking-[0.2em] px-4 uppercase`}>{group.category}</h3>
                  <div className="space-y-1">
                    {group.items.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => { setSeccionActiva(item.id); setClaseAuditada(null); setMenuAbierto(false); }}
                        className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 font-display font-black text-xs uppercase tracking-tight italic text-left group
                          ${seccionActiva === item.id
                            ? 'sidebar-item-active text-white'
                            : isDarkMode ? 'text-gray-400 hover:bg-white/5 hover:text-white' : 'text-gray-500 hover:bg-gray-100 hover:text-slate-900'
                          }`}
                      >
                        <span className={`transition-transform duration-300 group-hover:scale-110`}>
                          {item.icon}
                        </span>
                        <span className="flex-1">{item.label}</span>
                        {seccionActiva === item.id && <ChevronRight size={14} className="opacity-70" />}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* SIDEBAR FOOTER (ADMIN INFO & LOGOUT) */}
            <div className={`p-4 border-t ${isDarkMode ? 'border-white/5 bg-[#07080a]' : 'border-gray-100 bg-gray-50'} space-y-4`}>
              {(() => {
                const adminAvatar = getAvatarInfo(infoUsuario.avatar_url || infoUsuario.img);
                return (
                  <button
                    type="button"
                    onClick={() => { setSeccionActiva('perfil'); setMenuAbierto(false); }}
                    title="Ver mi perfil"
                    className={`w-full flex items-center gap-3 p-2 rounded-xl transition-all text-left group ${isDarkMode ? 'hover:bg-white/5' : 'hover:bg-gray-200/70'}`}
                  >
                    <div className={`w-10 h-10 rounded-full border-2 overflow-hidden relative shrink-0 bg-white ${isDarkMode ? 'border-gold/60' : 'border-vinotinto-800/30'}`}>
                      <img
                        src={adminAvatar.src}
                        alt={infoUsuario.nombre}
                        onError={handleAvatarError}
                        className={`w-full h-full ${adminAvatar.imgClass}`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className={`text-xs font-black truncate leading-none group-hover:text-gold transition-colors ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{infoUsuario.nombre}</h4>
                      <p className={`text-[9px] truncate mt-1 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>{infoUsuario.email}</p>
                    </div>
                  </button>
                );
              })()}

              <button
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-3 py-3 rounded-xl bg-red-950/20 hover:bg-red-600 border border-red-900/30 hover:border-red-600 text-red-500 hover:text-white font-display font-black text-xs uppercase tracking-widest italic transition-all shadow-md active:scale-95"
              >
                <LogOut size={14} />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </Motion.aside>
        )}
      </AnimatePresence>

      {/* ── MAIN WORKSPACE CONTAINER ── */}
      <div className="flex-1 flex flex-col overflow-hidden relative z-10">
        
        {/* ── TOP HEADER (PILLS BAR, AI SEARCH & QUICK INFO) ── */}
        <header className={`relative z-[60] h-20 ${isDarkMode ? 'bg-[#090A0D]/60 border-white/5' : 'bg-white/80 border-gray-200'} backdrop-blur-xl border-b px-6 lg:px-8 flex items-center justify-between shrink-0 gap-4 transition-colors duration-500`}>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMenuAbierto(!menuAbierto)}
              className={`lg:hidden p-3 rounded-xl shadow-md border ${isDarkMode ? 'bg-white/5 text-white border-white/5' : 'bg-gray-50 text-slate-900 border-gray-200'}`}
            >
              <Menu size={18} />
            </button>

            {/* QUICK LINK PILLS (Stovest equivalent: Market, Wallets, Tools) */}
            <div className="hidden sm:flex items-center gap-2">
              <button
                onClick={() => setSeccionActiva('inscripciones')}
                className={`px-4 py-2 rounded-full font-display font-black text-[10px] uppercase tracking-widest transition-all ${seccionActiva === 'inscripciones' ? 'bg-[#007DFF] text-white' : isDarkMode ? 'bg-white/5 hover:bg-white/10 text-gray-300' : 'bg-gray-100 hover:bg-gray-200 text-gray-600'}`}
              >
                Inscripciones
              </button>
            </div>
          </div>



          {/* TOP RIGHT: NOTIFICATIONS, SETTINGS & QUICK PROFILE BUTTONS */}
          <div className="flex items-center gap-3 relative">
            {/* LIGHT/DARK MODE TOGGLE */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all border ${isDarkMode ? 'bg-white/5 hover:bg-white/10 border-white/5 hover:border-white/10 text-gray-300 hover:text-white' : 'bg-gray-100 hover:bg-gray-200 border-gray-200 text-gray-600 hover:text-slate-900'}`}
            >
              {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <button
              onClick={() => setShowNotificationsMenu(!showNotificationsMenu)}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all relative border ${isDarkMode ? 'bg-white/5 hover:bg-white/10 border-white/5 hover:border-white/10 text-gray-300 hover:text-white' : 'bg-gray-100 hover:bg-gray-200 border-gray-200 text-gray-600 hover:text-slate-900'}`}
            >
              <Bell size={16} />
              {counts.enrollments + counts.mailbox > 0 && (
                <span className={`absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ${isDarkMode ? 'ring-[#090A0D]' : 'ring-white'}`} />
              )}
            </button>

            {/* NOTIFICATIONS DROPDOWN */}
            <AnimatePresence>
              {showNotificationsMenu && (
                <Motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className={`absolute top-12 right-0 w-80 border rounded-2xl shadow-2xl overflow-hidden z-50 ${isDarkMode ? 'bg-[#0d0e12] border-white/10' : 'bg-white border-gray-200'}`}
                >
                  <div className={`p-4 border-b flex justify-between items-center ${isDarkMode ? 'bg-white/5 border-white/5' : 'bg-gray-50 border-gray-100'}`}>
                    <h3 className={`text-xs font-black uppercase tracking-widest ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Notificaciones</h3>
                    <span className="text-[10px] font-bold bg-[#007DFF]/20 text-[#007DFF] px-2 py-0.5 rounded-full">{counts.enrollments + counts.mailbox} Nuevas</span>
                  </div>
                  <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
                    {recentActivity.length === 0 ? (
                      <div className="p-6 text-center text-gray-500 text-xs italic font-medium">No hay notificaciones recientes</div>
                    ) : (
                      recentActivity.map((act, i) => (
                        <div key={i} className={`p-4 border-b transition-colors cursor-pointer ${isDarkMode ? 'border-white/5 hover:bg-white/5' : 'border-gray-100 hover:bg-gray-50'}`} onClick={() => { setShowNotificationsMenu(false); handleAlertClick(act.type); }}>
                          <div className="flex items-start gap-3">
                            <div className={`w-2 h-2 mt-1.5 rounded-full ${act.color} shrink-0`} />
                            <div>
                              <p className={`text-xs font-bold leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{act.title}</p>
                              <p className={`text-[10px] mt-1 truncate ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{act.user}</p>
                              <p className={`text-[9px] mt-1 uppercase tracking-widest ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>{new Date(act.time).toLocaleDateString()}</p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                </Motion.div>
              )}
            </AnimatePresence>

            <button
              onClick={() => setSeccionActiva('perfil')}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all border ${isDarkMode ? 'bg-white/5 hover:bg-white/10 border-white/5 hover:border-white/10 text-gray-300 hover:text-white' : 'bg-gray-100 hover:bg-gray-200 border-gray-200 text-gray-600 hover:text-slate-900'}`}
            >
              <Settings size={16} />
            </button>

            {/* Profile Avatar detail bubble */}
            {(() => {
              const adminAvatar = getAvatarInfo(infoUsuario.avatar_url || infoUsuario.img);
              return (
                <button
                  type="button"
                  onClick={() => setSeccionActiva('perfil')}
                  title="Ver mi perfil"
                  className={`h-10 border-l pl-3 flex items-center gap-3 group cursor-pointer ${isDarkMode ? 'border-white/5' : 'border-gray-200'}`}
                >
                  <div className={`w-9 h-9 rounded-full border-2 overflow-hidden shrink-0 bg-white transition-transform group-hover:scale-105 ${isDarkMode ? 'border-gold/70' : 'border-vinotinto-800/40'}`}>
                    <img
                      src={adminAvatar.src}
                      alt={infoUsuario.nombre}
                      onError={handleAvatarError}
                      className={`w-full h-full ${adminAvatar.imgClass}`}
                    />
                  </div>
                  <div className="hidden xl:block text-left leading-none">
                    <h5 className={`text-[11px] font-black uppercase italic tracking-tight group-hover:text-[#007DFF] transition-colors ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{infoUsuario.nombre}</h5>
                    <span className={`text-[8px] font-bold uppercase tracking-widest mt-0.5 block ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>{infoUsuario.cargo}</span>
                  </div>
                </button>
              );
            })()}
          </div>
        </header>

        {/* ── SCROLLABLE MAIN CONTENT BODY ── */}
        <main className="flex-1 overflow-y-auto custom-scrollbar relative p-6 lg:p-8">
          <div className="max-w-[1400px] mx-auto space-y-8 min-h-[calc(100vh-12rem)] pb-12">
            
            <AnimatePresence mode="wait">
              {seccionActiva === 'dashboard' && (
                <Motion.div 
                  key="dashboard"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  className="space-y-8"
                >
                  {/* ── TOP ACTION & FILTER BAR (HEADER OF DASHBOARD) ── */}
                  <div className={`flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b gap-4 ${isDarkMode ? 'border-white/5' : 'border-gray-200'}`}>
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowPeriodDropdown(!showPeriodDropdown)}
                          className={`px-4 py-2.5 rounded-full text-xs font-black border flex items-center gap-2 transition-all shadow-sm ${
                            isDarkMode
                              ? 'bg-white/5 hover:bg-white/10 text-white border-white/10'
                              : 'bg-white hover:bg-gray-50 text-slate-900 border-gray-200 shadow-slate-200/50'
                          }`}
                        >
                          <Calendar size={14} className={isDarkMode ? 'text-gold' : 'text-vinotinto-800'} />
                          <span>Período Académico {academicPeriod}</span>
                          <ChevronDown size={14} className="opacity-60" />
                        </button>
                        {showPeriodDropdown && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setShowPeriodDropdown(false)} />
                            <div className={`absolute left-0 top-full mt-2 w-44 border rounded-2xl p-2 shadow-2xl z-50 flex flex-col gap-1 text-left ${isDarkMode ? 'bg-[#090A0D] border-white/10' : 'bg-white border-gray-200'}`}>
                              {['2026-2027', '2027-2028', '2028-2029'].map((period) => (
                                <button
                                  key={period}
                                  type="button"
                                  onClick={() => {
                                    setAcademicPeriod(period);
                                    setShowPeriodDropdown(false);
                                  }}
                                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold uppercase transition-all ${
                                    academicPeriod === period
                                      ? 'bg-vinotinto-800 text-white'
                                      : isDarkMode ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-gray-600 hover:bg-gray-100'
                                  }`}
                                >
                                  {period}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>

                      <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-full border ${isDarkMode ? 'bg-vinotinto-900/30 text-gold border-vinotinto-700/30' : 'bg-vinotinto-50 text-vinotinto-800 border-vinotinto-100'}`}>
                        Panel de Control Institucional
                      </span>
                    </div>

                    {/* ACTIONS: REPORTE & GESTIÓN */}
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setMostrarModalAccesos(true)}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-black transition-all border ${
                          isDarkMode
                            ? 'bg-white/5 hover:bg-white/10 border-white/10 text-gray-200'
                            : 'bg-white hover:bg-gray-50 border-gray-200 text-slate-800 shadow-sm'
                        }`}
                      >
                        <Users size={14} className="text-vinotinto-600" />
                        <span>Ver Usuarios Activos</span>
                      </button>

                      <button
                        onClick={handleGenerateReport}
                        disabled={isGeneratingReport}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-full font-display font-black text-xs uppercase tracking-wider bg-vinotinto-800 text-white shadow-lg shadow-vinotinto-900/30 hover:bg-vinotinto-900 hover:scale-105 active:scale-95 transition-all"
                      >
                        {isGeneratingReport ? (
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent animate-spin rounded-full"></div>
                        ) : (
                          <FileText size={14} />
                        )}
                        <span>{isGeneratingReport ? 'Generando...' : 'Reporte Global'}</span>
                      </button>
                    </div>
                  </div>

                  {/* ── ROW 1: 4 STAT CARDS (REFERENCE LOOK & FEEL) ── */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">

                    {/* CARD 1: MATRÍCULA TOTAL */}
                    <div className={`rounded-[2rem] p-6 flex flex-col justify-between min-h-[170px] shadow-lg border transition-all duration-300 group hover:shadow-2xl ${
                      isDarkMode ? 'bg-[#0d0e12] border-white/10 hover:border-vinotinto-600/40' : 'bg-white border-slate-100 hover:border-vinotinto-100'
                    }`}>
                      <div className="flex justify-between items-start">
                        <span className={`text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-slate-600'}`}>
                          Matrícula General
                        </span>
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 ${
                          isDarkMode ? 'bg-white/5 text-gold border border-white/10' : 'bg-vinotinto-50 text-vinotinto-800 border border-vinotinto-100'
                        }`}>
                          <ArrowUpRight size={18} />
                        </div>
                      </div>

                      <div className="my-2">
                        <div className="flex items-baseline gap-2">
                          <span className={`text-3xl lg:text-4xl font-display font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                            {periodCounts.totalUsers}
                          </span>
                          <span className={`text-xs font-bold ${isDarkMode ? 'text-gray-400' : 'text-slate-400'}`}>Usuarios</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black ${
                          isDarkMode ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                        }`}>
                          <TrendingUp size={12} />
                          <span>+8.2%</span>
                        </span>
                        <span className={`text-[10px] font-medium ${isDarkMode ? 'text-gray-400' : 'text-slate-400'}`}>vs período anterior</span>
                      </div>
                    </div>

                    {/* CARD 2: ESTUDIANTES ACTIVOS */}
                    <div className={`rounded-[2rem] p-6 flex flex-col justify-between min-h-[170px] shadow-lg border transition-all duration-300 group hover:shadow-2xl ${
                      isDarkMode ? 'bg-[#0d0e12] border-white/10 hover:border-vinotinto-600/40' : 'bg-white border-slate-100 hover:border-vinotinto-100'
                    }`}>
                      <div className="flex justify-between items-start">
                        <span className={`text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-slate-600'}`}>
                          Estudiantes Activos
                        </span>
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 ${
                          isDarkMode ? 'bg-white/5 text-gold border border-white/10' : 'bg-vinotinto-50 text-vinotinto-800 border border-vinotinto-100'
                        }`}>
                          <ArrowUpRight size={18} />
                        </div>
                      </div>

                      <div className="my-2">
                        <div className="flex items-baseline gap-2">
                          <span className={`text-3xl lg:text-4xl font-display font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                            {periodCounts.students}
                          </span>
                          <span className={`text-xs font-bold ${isDarkMode ? 'text-gray-400' : 'text-slate-400'}`}>Inscritos</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black ${
                          isDarkMode ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                        }`}>
                          <TrendingUp size={12} />
                          <span>+6.5%</span>
                        </span>
                        <span className={`text-[10px] font-medium ${isDarkMode ? 'text-gray-400' : 'text-slate-400'}`}>este mes</span>
                      </div>
                    </div>

                    {/* CARD 3: PLANTEL DOCENTE */}
                    <div className={`rounded-[2rem] p-6 flex flex-col justify-between min-h-[170px] shadow-lg border transition-all duration-300 group hover:shadow-2xl ${
                      isDarkMode ? 'bg-[#0d0e12] border-white/10 hover:border-vinotinto-600/40' : 'bg-white border-slate-100 hover:border-vinotinto-100'
                    }`}>
                      <div className="flex justify-between items-start">
                        <span className={`text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-slate-600'}`}>
                          Plantel Docente
                        </span>
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 ${
                          isDarkMode ? 'bg-white/5 text-gold border border-white/10' : 'bg-vinotinto-50 text-vinotinto-800 border border-vinotinto-100'
                        }`}>
                          <ArrowUpRight size={18} />
                        </div>
                      </div>

                      <div className="my-2">
                        <div className="flex items-baseline gap-2">
                          <span className={`text-3xl lg:text-4xl font-display font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                            {periodCounts.teachers}
                          </span>
                          <span className={`text-xs font-bold ${isDarkMode ? 'text-gray-400' : 'text-slate-400'}`}>Profesores</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black ${
                          isDarkMode ? 'bg-blue-500/15 text-blue-400' : 'bg-blue-50 text-blue-600 border border-blue-100'
                        }`}>
                          <CheckCircle2 size={12} />
                          <span>100%</span>
                        </span>
                        <span className={`text-[10px] font-medium ${isDarkMode ? 'text-gray-400' : 'text-slate-400'}`}>activos en aulas</span>
                      </div>
                    </div>

                    {/* CARD 4: SOLVENCIA GENERAL */}
                    <div className={`rounded-[2rem] p-6 flex flex-col justify-between min-h-[170px] shadow-lg border transition-all duration-300 group hover:shadow-2xl ${
                      isDarkMode ? 'bg-[#0d0e12] border-white/10 hover:border-vinotinto-600/40' : 'bg-white border-slate-100 hover:border-vinotinto-100'
                    }`}>
                      <div className="flex justify-between items-start">
                        <span className={`text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-slate-600'}`}>
                          Solvencia General
                        </span>
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 ${
                          isDarkMode ? 'bg-white/5 text-gold border border-white/10' : 'bg-vinotinto-50 text-vinotinto-800 border border-vinotinto-100'
                        }`}>
                          <ArrowUpRight size={18} />
                        </div>
                      </div>

                      <div className="my-2">
                        <div className="flex items-baseline gap-2">
                          <span className={`text-3xl lg:text-4xl font-display font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                            {counts.solvencyRate}%
                          </span>
                          <span className={`text-xs font-bold ${isDarkMode ? 'text-gray-400' : 'text-slate-400'}`}>Solventes</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black ${
                          isDarkMode ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                        }`}>
                          <TrendingUp size={12} />
                          <span>+12.1%</span>
                        </span>
                        <span className={`text-[10px] font-medium ${isDarkMode ? 'text-gray-400' : 'text-slate-400'}`}>al día institucional</span>
                      </div>
                    </div>

                  </div>

                  {/* ── ROW 2: MIDDLE SECTION GRID (MONEY FLOW CHART & BUDGET DONUT) ── */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* LEFT CARD (~65%): FLUJO DE ACTIVIDAD Y ACCESOS */}
                    <div className={`lg:col-span-2 rounded-[2.2rem] p-6 lg:p-8 flex flex-col justify-between gap-6 shadow-xl border transition-colors ${
                      isDarkMode ? 'bg-[#0d0e12] border-white/10' : 'bg-white border-slate-100'
                    }`}>

                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                          <h3 className={`font-display font-black text-lg uppercase tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                            Flujo de Actividad y Accesos
                          </h3>
                          <div className="flex items-center gap-4 mt-2">
                            <div className="flex items-center gap-2 text-xs font-bold">
                              <span className="w-3 h-3 rounded-full bg-vinotinto-800 inline-block" />
                              <span className={isDarkMode ? 'text-gray-300' : 'text-slate-600'}>Accesos a Aulas</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs font-bold">
                              <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
                              <span className={isDarkMode ? 'text-gray-300' : 'text-slate-600'}>Consultas & Tareas</span>
                            </div>
                          </div>
                        </div>

                        {/* Selector Controls & Timeframe Pills */}
                        <div className="flex items-center gap-2 self-end sm:self-center flex-wrap">
                          <select className={`px-3 py-1.5 rounded-full text-xs font-bold border outline-none cursor-pointer ${
                            isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-gray-200 text-slate-800'
                          }`}>
                            <option value="all">Todos los Niveles</option>
                            <option value="primaria">Primaria</option>
                            <option value="bachillerato">Bachillerato</option>
                          </select>

                          <div className={`flex rounded-full p-1 border ${isDarkMode ? 'bg-[#050608] border-white/5' : 'bg-gray-100 border-gray-200'}`}>
                            {['1D', '1W', '1M', '6M', '1Y'].map((tf) => (
                              <button
                                key={tf}
                                onClick={() => setChartTimeframe(tf)}
                                className={`w-8 h-8 rounded-full font-display font-black text-[10px] uppercase transition-all flex items-center justify-center ${
                                  chartTimeframe === tf
                                    ? 'bg-vinotinto-800 text-white shadow-md'
                                    : isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-slate-900'
                                }`}
                              >
                                {tf}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Main Bar / Column Graphic */}
                      <div className="h-64 relative w-full flex items-end justify-between pt-8 px-2">
                        {renderSVGChart()}
                      </div>

                      {/* Timeline labels */}
                      <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest pt-2 border-t border-gray-100 dark:border-white/5 text-gray-400">
                        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((day, idx) => (
                          <span key={idx} className={idx === 6 ? 'text-vinotinto-800 font-black' : ''}>{day}</span>
                        ))}
                      </div>
                    </div>

                    {/* RIGHT CARD (~35%): DISTRIBUCIÓN ACADÉMICA (DONUT CHART) */}
                    <div className={`rounded-[2.2rem] p-6 lg:p-8 flex flex-col justify-between gap-6 shadow-xl border transition-colors ${
                      isDarkMode ? 'bg-[#0d0e12] border-white/10' : 'bg-white border-slate-100'
                    }`}>
                      <div className="flex justify-between items-center">
                        <h3 className={`font-display font-black text-lg uppercase tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          Distribución Académica
                        </h3>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          isDarkMode ? 'bg-white/5 text-gold' : 'bg-vinotinto-50 text-vinotinto-800'
                        }`}>
                          <ArrowUpRight size={16} />
                        </div>
                      </div>

                      {/* Donut Graphic */}
                      <div className="relative w-44 h-44 mx-auto my-2 flex items-center justify-center">
                        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                          {/* Background Track */}
                          <circle cx="50" cy="50" r="38" stroke={isDarkMode ? '#1e2028' : '#f1f5f9'} strokeWidth="12" fill="transparent" />

                          {/* Segment 1: Bachillerato (55%) - Vinotinto */}
                          <circle cx="50" cy="50" r="38" stroke="#7A1C39" strokeWidth="12" fill="transparent"
                            strokeDasharray="131 238" strokeDashoffset="0" strokeLinecap="round" />

                          {/* Segment 2: Primaria (30%) - Gold/Amber */}
                          <circle cx="50" cy="50" r="38" stroke="#F59E0B" strokeWidth="12" fill="transparent"
                            strokeDasharray="71 238" strokeDashoffset="-135" strokeLinecap="round" />

                          {/* Segment 3: Docentes (10%) - Emerald */}
                          <circle cx="50" cy="50" r="38" stroke="#10B981" strokeWidth="12" fill="transparent"
                            strokeDasharray="24 238" strokeDashoffset="-210" strokeLinecap="round" />

                          {/* Segment 4: Admin (5%) - Blue */}
                          <circle cx="50" cy="50" r="38" stroke="#3B82F6" strokeWidth="12" fill="transparent"
                            strokeDasharray="12 238" strokeDashoffset="-236" strokeLinecap="round" />
                        </svg>

                        <div className="absolute flex flex-col items-center justify-center text-center">
                          <span className={`text-2xl font-display font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                            {periodCounts.totalUsers}
                          </span>
                          <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Total</span>
                        </div>
                      </div>

                      {/* Legend List */}
                      <div className="space-y-2.5 text-xs font-bold">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-vinotinto-800" />
                            <span className={isDarkMode ? 'text-gray-300' : 'text-slate-700'}>Estudiantes (Bachillerato)</span>
                          </div>
                          <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>55%</span>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-amber-500" />
                            <span className={isDarkMode ? 'text-gray-300' : 'text-slate-700'}>Estudiantes (Primaria)</span>
                          </div>
                          <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>30%</span>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-emerald-500" />
                            <span className={isDarkMode ? 'text-gray-300' : 'text-slate-700'}>Personal Docente</span>
                          </div>
                          <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>10%</span>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-blue-500" />
                            <span className={isDarkMode ? 'text-gray-300' : 'text-slate-700'}>Personal Administrativo</span>
                          </div>
                          <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>5%</span>
                        </div>
                      </div>

                    </div>

                  </div>

                  {/* ── ROW 3: BOTTOM SECTION GRID (RECENT TRANSACTIONS & GOALS) ── */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* LEFT CARD (~65%): AUDITORÍA DE ACCESOS RECIENTES */}
                    <div className={`lg:col-span-2 rounded-[2.2rem] p-6 lg:p-8 flex flex-col justify-between gap-6 shadow-xl border transition-colors ${
                      isDarkMode ? 'bg-[#0d0e12] border-white/10' : 'bg-white border-slate-100'
                    }`}>

                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <h3 className={`font-display font-black text-lg uppercase tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          Auditoría de Accesos Recientes
                        </h3>

                        <div className="flex items-center gap-3">
                          <div className={`flex rounded-full p-1 border ${isDarkMode ? 'bg-[#050608] border-white/5' : 'bg-gray-100 border-gray-200'}`}>
                            {['Todos', 'Docentes', 'Estudiantes'].map((tab) => (
                              <button
                                key={tab}
                                onClick={() => setTableFilter(tab)}
                                className={`px-3 py-1.5 rounded-full font-display font-black text-[9px] uppercase tracking-wider transition-all ${
                                  tableFilter === tab
                                    ? 'bg-vinotinto-800 text-white shadow-md'
                                    : isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-slate-900'
                                }`}
                              >
                                {tab}
                              </button>
                            ))}
                          </div>

                          <button
                            onClick={() => setMostrarModalAccesos(true)}
                            className="text-xs font-bold text-vinotinto-800 hover:underline flex items-center gap-1"
                          >
                            <span>Ver Todo</span>
                            <ArrowUpRight size={12} />
                          </button>
                        </div>
                      </div>

                      {/* DATA TABLE */}
                      <div className="overflow-x-auto custom-scrollbar">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className={`border-b ${isDarkMode ? 'border-white/5 text-gray-500' : 'border-gray-200 text-gray-400'} text-[9px] font-black uppercase tracking-[0.2em] pb-3`}>
                              <th className="py-3 px-2">FECHA / HORA</th>
                              <th className="py-3 px-2">USUARIO</th>
                              <th className="py-3 px-2">CÉDULA / ID</th>
                              <th className="py-3 px-2">ACTIVIDAD</th>
                              <th className="py-3 px-2 text-right">ESTADO</th>
                            </tr>
                          </thead>
                          <tbody className={`divide-y text-xs font-bold ${isDarkMode ? 'divide-white/5' : 'divide-gray-100'}`}>
                            {(dbAccessLogs || []).filter(log => tableFilter === 'Todos' ? true : tableFilter === 'Docentes' ? (log.profiles?.role === 'teacher' || log.profiles?.role === 'admin') : log.profiles?.role === 'student').slice(0, 8).map((log, idx) => {
                              const p = log.profiles || {};
                              const isTeacher = p.role === 'teacher' || p.role === 'admin';
                              const formatRelTime = (dateStr) => {
                                if (!dateStr) return 'Reciente';
                                const diffMin = Math.floor((new Date() - new Date(dateStr)) / 60000);
                                if (diffMin < 1) return 'Hace un momento';
                                if (diffMin < 60) return `Hace ${diffMin}m`;
                                return `Hace ${Math.floor(diffMin / 60)}h`;
                              };

                              return (
                                <tr key={idx} onClick={() => setSelectedAuditUser({
                                  name: p.full_name || 'Usuario',
                                  role: p.role === 'admin' || p.role === 'director' ? 'Administrador' : isTeacher ? 'Docente' : 'Estudiante',
                                  status: isTeacher ? 'Activo' : 'Solvente',
                                  card: p.id_card || 'S/N',
                                  time: formatRelTime(log.created_at),
                                  activity: log.item_title || 'Aula Virtual',
                                  device: log.device || 'Navegador Web'
                                })} className={`group transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-gray-50'}`}>
                                  <td className={`py-3.5 px-2 ${isDarkMode ? 'text-gray-400' : 'text-slate-500'}`}>
                                    {formatRelTime(log.created_at)}
                                  </td>
                                  <td className="py-3.5 px-2 flex items-center gap-3">
                                    <div className="w-7 h-7 rounded-full bg-vinotinto-800/10 text-vinotinto-800 flex items-center justify-center font-black text-xs">
                                      {(p.full_name || 'U').charAt(0)}
                                    </div>
                                    <span className={`font-black uppercase italic tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                      {p.full_name || 'Estudiante'}
                                    </span>
                                  </td>
                                  <td className={`py-3.5 px-2 ${isDarkMode ? 'text-gray-400' : 'text-slate-500'}`}>
                                    {p.id_card || 'V-00000000'}
                                  </td>
                                  <td className={`py-3.5 px-2 ${isDarkMode ? 'text-gray-300' : 'text-slate-700'}`}>
                                    {log.item_title || 'Aula Virtual'}
                                  </td>
                                  <td className="py-3.5 px-2 text-right">
                                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                                      isTeacher
                                        ? 'bg-blue-500/15 text-blue-500'
                                        : 'bg-emerald-500/15 text-emerald-500'
                                    }`}>
                                      {isTeacher ? 'Docente' : 'Solvente'}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* RIGHT CARD (~35%): METAS INSTITUCIONALES (PROGRESS BARS) */}
                    <div className={`rounded-[2.2rem] p-6 lg:p-8 flex flex-col justify-between gap-6 shadow-xl border transition-colors ${
                      isDarkMode ? 'bg-[#0d0e12] border-white/10' : 'bg-white border-slate-100'
                    }`}>
                      <div className="flex justify-between items-center">
                        <h3 className={`font-display font-black text-lg uppercase tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          Metas Institucionales
                        </h3>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          isDarkMode ? 'bg-white/5 text-gold' : 'bg-vinotinto-50 text-vinotinto-800'
                        }`}>
                          <ArrowUpRight size={16} />
                        </div>
                      </div>

                      <div className="space-y-5 my-auto">

                        {/* Meta 1 */}
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-xs font-bold">
                            <span className={isDarkMode ? 'text-gray-300' : 'text-slate-700'}>Matrícula Objetivo 2026-2027</span>
                            <span className="text-vinotinto-800 font-black">85%</span>
                          </div>
                          <div className={`w-full h-3 rounded-full overflow-hidden ${isDarkMode ? 'bg-white/5' : 'bg-gray-100'}`}>
                            <div className="h-full bg-gradient-to-r from-vinotinto-800 to-vinotinto-600 rounded-full transition-all duration-1000" style={{ width: '85%' }} />
                          </div>
                        </div>

                        {/* Meta 2 */}
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-xs font-bold">
                            <span className={isDarkMode ? 'text-gray-300' : 'text-slate-700'}>Boletines Digitales Cargados</span>
                            <span className="text-amber-500 font-black">92%</span>
                          </div>
                          <div className={`w-full h-3 rounded-full overflow-hidden ${isDarkMode ? 'bg-white/5' : 'bg-gray-100'}`}>
                            <div className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-1000" style={{ width: '92%' }} />
                          </div>
                        </div>

                        {/* Meta 3 */}
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-xs font-bold">
                            <span className={isDarkMode ? 'text-gray-300' : 'text-slate-700'}>Actividad Docente en Vlog</span>
                            <span className="text-vinotinto-800 font-black">78%</span>
                          </div>
                          <div className={`w-full h-3 rounded-full overflow-hidden ${isDarkMode ? 'bg-white/5' : 'bg-gray-100'}`}>
                            <div className="h-full bg-gradient-to-r from-vinotinto-700 to-amber-500 rounded-full transition-all duration-1000" style={{ width: '78%' }} />
                          </div>
                        </div>

                        {/* Meta 4 */}
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-xs font-bold">
                            <span className={isDarkMode ? 'text-gray-300' : 'text-slate-700'}>Solvencia de Colegiatura</span>
                            <span className="text-emerald-500 font-black">94%</span>
                          </div>
                          <div className={`w-full h-3 rounded-full overflow-hidden ${isDarkMode ? 'bg-white/5' : 'bg-gray-100'}`}>
                            <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-1000" style={{ width: '94%' }} />
                          </div>
                        </div>

                      </div>
                    </div>

                  </div>

                  {/* Audit User Detail Modal */}
                  <AnimatePresence>
                    {selectedAuditUser && (
                      <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
                        <Motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          onClick={() => setSelectedAuditUser(null)}
                          className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl"
                        />
                        <Motion.div
                          initial={{ scale: 0.9, opacity: 0, y: 20 }}
                          animate={{ scale: 1, opacity: 1, y: 0 }}
                          exit={{ scale: 0.9, opacity: 0, y: 20 }}
                          className={`relative w-full max-w-md border rounded-[3rem] p-8 md:p-10 shadow-2xl flex flex-col z-10 ${isDarkMode ? 'bg-[#090A0D] border-white/10' : 'bg-white border-gray-200'}`}
                        >
                          <div className="flex justify-between items-center mb-6">
                            <div className="text-left">
                              <h3 className={`text-xl font-display font-black italic uppercase tracking-tighter ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Detalle de Auditoría</h3>
                              <p className="text-[9px] text-[#007DFF] font-black uppercase tracking-widest mt-1">Monitoreo de Plataforma</p>
                            </div>
                            <button
                              onClick={() => setSelectedAuditUser(null)}
                              className={`transition-colors ${isDarkMode ? 'text-gray-500 hover:text-white' : 'text-gray-400 hover:text-slate-900'}`}
                            >
                              <X size={20} />
                            </button>
                          </div>

                          <div className="space-y-6">
                            <div className={`flex items-center gap-4 p-4 rounded-2xl border ${isDarkMode ? 'bg-white/5 border-white/5' : 'bg-gray-50 border-gray-100'}`}>
                              <div className="w-12 h-12 bg-vinotinto-800/15 text-vinotinto-800 flex items-center justify-center font-display font-black text-lg rounded-2xl shrink-0">
                                {(selectedAuditUser.name || 'U').charAt(0)}
                              </div>
                              <div className="text-left">
                                <h4 className={`text-sm font-display font-black uppercase italic tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{selectedAuditUser.name}</h4>
                                <p className={`text-[9px] font-bold mt-1 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>ID: {selectedAuditUser.card}</p>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 text-left">
                              <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-white/[0.02] border-white/5' : 'bg-white border-gray-100 shadow-sm'}`}>
                                <span className={`text-[8px] font-black uppercase tracking-widest ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>Rol</span>
                                <p className={`text-xs font-black mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{selectedAuditUser.role}</p>
                              </div>
                              <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-white/[0.02] border-white/5' : 'bg-white border-gray-100 shadow-sm'}`}>
                                <span className={`text-[8px] font-black uppercase tracking-widest ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                                  {selectedAuditUser.role === 'Docente' ? 'Condición Laboral' : 'Estado de Pago'}
                                </span>
                                <p className={`text-xs font-black mt-1 ${selectedAuditUser.status === 'Pendiente' ? 'text-red-500' : 'text-emerald-500'}`}>
                                  {selectedAuditUser.status}
                                </p>
                              </div>
                              <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-white/[0.02] border-white/5' : 'bg-white border-gray-100 shadow-sm'}`}>
                                <span className={`text-[8px] font-black uppercase tracking-widest ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>Último Acceso</span>
                                <p className={`text-xs font-black mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{selectedAuditUser.time}</p>
                              </div>
                              <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-white/[0.02] border-white/5' : 'bg-white border-gray-100 shadow-sm'}`}>
                                <span className={`text-[8px] font-black uppercase tracking-widest ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>Dispositivo</span>
                                <p className={`text-xs font-black mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{selectedAuditUser.device || 'Navegador Web'}</p>
                              </div>
                            </div>

                            <div className={`p-4 rounded-2xl border text-center text-[10px] font-bold leading-relaxed italic ${isDarkMode ? 'bg-white/5 border-white/5 text-gray-400' : 'bg-gray-50 border-gray-100 text-gray-500'}`}>
                              "Evento registrado en auditoría: {selectedAuditUser.activity}."
                            </div>

                            <button
                              onClick={() => setSelectedAuditUser(null)}
                              className="w-full py-4 bg-vinotinto-800 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-vinotinto-900/25 hover:scale-[1.02] active:scale-95 transition-all"
                            >
                              Cerrar Detalle
                            </button>
                          </div>
                        </Motion.div>
                      </div>
                    )}
                  </AnimatePresence>

                </Motion.div>
              )}

              {seccionActiva === 'usuarios' && (
                <Motion.div key="usuarios" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <GestionUsuarios isDarkMode={isDarkMode} />
                </Motion.div>
              )}

              {(seccionActiva === 'blog' || seccionActiva === 'noticias') && (
                <Motion.div key="contenido" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <GestionContenido initialTab="news" tabsFilter="news" isDarkMode={isDarkMode} />
                </Motion.div>
              )}

              {seccionActiva === 'apoyo' && (
                <Motion.div key="apoyo" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <CentroMensajes isDarkMode={isDarkMode} />
                </Motion.div>
              )}

              {seccionActiva === 'inscripciones' && (
                <Motion.div key="inscripciones" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                   <GestorInscripciones isDarkMode={isDarkMode} />
                </Motion.div>
              )}

              {seccionActiva === 'clases' && (
                <Motion.div key="clases" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                   {claseAuditada ? (
                     <div className="animate-fade-in space-y-6">
                       {/* BARRA DE CONTROL ADMINISTRATIVA DEL AULA VIRTUAL */}
                       <div className={`p-6 rounded-[2.2rem] border shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5 ${tabAulaAdmin === 'editar' ? 'bg-gradient-to-r from-amber-950 via-vinotinto-900 to-slate-900 border-amber-500/40 text-white' : 'bg-gradient-to-r from-vinotinto-900 via-vinotinto-800 to-slate-900 border-white/15 text-white'}`}>
                          <div className="flex items-center gap-4 min-w-0">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${tabAulaAdmin === 'editar' ? 'bg-amber-500/20 border-amber-400/40 text-amber-300' : 'bg-white/15 border-white/20 text-gold'}`}>
                              {tabAulaAdmin === 'editar' ? <Edit2 size={22} /> : tabAulaAdmin === 'estudiantes' ? <Users size={22} /> : tabAulaAdmin === 'seguimiento' ? <Activity size={22} /> : <Eye size={22} />}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full border ${tabAulaAdmin === 'editar' ? 'bg-amber-500/20 text-amber-300 border-amber-400/40' : 'bg-white/10 text-gold border-white/15'}`}>
                                  {tabAulaAdmin === 'editar' ? 'Modo Edición Activo' : tabAulaAdmin === 'estudiantes' ? 'Matrícula del Aula' : tabAulaAdmin === 'seguimiento' ? 'Seguimiento de Estudiantes' : 'Vista y Auditoría del Aula'}
                                </span>
                                <span className="text-[10px] font-bold text-white/70">
                                  Prof. {(claseAuditada.profiles?.full_name || 'Sin asignar').replace(/^prof\.?\s+/i, '')} • {claseAuditada.enrolledStudents?.length || 0} Alumnos
                                </span>
                              </div>
                              <h3 className="text-xl md:text-2xl font-black uppercase italic tracking-tight truncate">{claseAuditada.title}</h3>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            {/* BOTÓN PRINCIPAL: ACTIVAR / DESACTIVAR MODO EDICIÓN DE CONTENIDO */}
                            <button
                              type="button"
                              onClick={() => setTabAulaAdmin(tabAulaAdmin === 'editar' ? 'ver' : 'editar')}
                              className={`px-5 py-3 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all shadow-lg active:scale-95 flex items-center gap-2 ${
                                tabAulaAdmin === 'editar'
                                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                                  : 'bg-gold hover:bg-yellow-400 text-slate-950'
                              }`}
                            >
                              {tabAulaAdmin === 'editar' ? (
                                <><Eye size={15} /> Volver a Vista Aula</>
                              ) : (
                                <><Edit2 size={15} /> Activar Modo Edición</>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => setTabAulaAdmin(tabAulaAdmin === 'seguimiento' ? 'ver' : 'seguimiento')}
                              className={`px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all border flex items-center gap-2 ${
                                tabAulaAdmin === 'seguimiento'
                                  ? 'bg-emerald-500 text-white border-emerald-400 shadow-lg'
                                  : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                              }`}
                            >
                              <Activity size={15} /> Seguimiento Estudiantes
                            </button>

                            <button
                              type="button"
                              onClick={() => setTabAulaAdmin(tabAulaAdmin === 'estudiantes' ? 'ver' : 'estudiantes')}
                              className={`px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all border flex items-center gap-2 ${
                                tabAulaAdmin === 'estudiantes'
                                  ? 'bg-white text-vinotinto-900 border-white shadow-lg'
                                  : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                              }`}
                            >
                              <Users size={15} /> Estudiantes ({claseAuditada.enrolledStudents?.length || 0})
                            </button>

                            <button
                              type="button"
                              onClick={() => { setClaseAuditada(null); setTabAulaAdmin('ver'); }}
                              className="px-5 py-3 bg-white/10 hover:bg-white text-white hover:text-vinotinto-900 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all border border-white/20 active:scale-95"
                            >
                              Volver a Materias
                            </button>
                          </div>
                       </div>

                       {tabAulaAdmin === 'editar' ? (
                         <GestorMateriales
                           key={`edit-${claseAuditada.id}`}
                           clase={claseAuditada}
                           isDarkMode={isDarkMode}
                         />
                       ) : tabAulaAdmin === 'seguimiento' ? (
                         <SeguimientoEstudiantes
                           key={`track-${claseAuditada.id}`}
                           clase={claseAuditada}
                           isDarkMode={isDarkMode}
                         />
                       ) : tabAulaAdmin === 'estudiantes' ? (
                         <GestorEstudiantes
                           key={`students-${claseAuditada.id}`}
                           clase={claseAuditada}
                           isDarkMode={isDarkMode}
                         />
                       ) : (
                         <VistaInteriorClase
                           key={`view-${claseAuditada.id}`}
                           curso={claseAuditada}
                           volver={() => { setClaseAuditada(null); setTabAulaAdmin('ver'); }}
                           isDarkMode={isDarkMode}
                           rol="admin"
                           ocultarVolver={true}
                         />
                       )}
                     </div>
                   ) : (
                     <GestionClases
                       isDarkMode={isDarkMode}
                       onAuditClass={(cls, initialMode = 'ver') => {
                         setClaseAuditada(cls);
                         setTabAulaAdmin(initialMode);
                       }}
                     />
                   )}
                </Motion.div>
              )}

               {seccionActiva === 'bienestar' && (
                <Motion.div key="bienestar" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                   <GestionBienestar isDarkMode={isDarkMode} />
                </Motion.div>
              )}

              {seccionActiva === 'boletin' && (
                <Motion.div key="boletin" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                   <GestionCalificaciones rol="admin" isDarkMode={isDarkMode} />
                </Motion.div>
              )}



              {seccionActiva === 'vlog' && (
                <Motion.div key="vlog" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                   <GestionContenido initialTab="vlog" tabsFilter="vlog" isDarkMode={isDarkMode} />
                </Motion.div>
              )}

              {seccionActiva === 'perfil' && (
                <Motion.div key="perfil" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                   <GestionPerfil 
                     infoUsuario={infoUsuario} 
                     rol={rol}
                     isDarkMode={isDarkMode}
                     onVolver={() => setSeccionActiva('dashboard')}
                     alActualizar={(nuevosDatos) => setInfoUsuario(prev => ({
                       ...prev,
                       nombre: nuevosDatos.full_name || nuevosDatos.nombre || prev.nombre,
                       img: getAvatarInfo(nuevosDatos.avatar_url ?? nuevosDatos.img).src,
                       avatar_url: nuevosDatos.avatar_url ?? null,
                       email: nuevosDatos.email || prev.email,
                       cedula: nuevosDatos.cedula ?? prev.cedula,
                       telefono: nuevosDatos.telefono ?? prev.telefono,
                     }))}
                   />
                </Motion.div>
              )}

              {seccionActiva === 'finanzas' && (
                <Motion.div key="finanzas" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                   <GestionFinanzas isDarkMode={isDarkMode} />
                </Motion.div>
              )}

              {seccionActiva === 'inventario' && (
                <Motion.div key="inventario" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                   <GestionInventario isDarkMode={isDarkMode} />
                </Motion.div>
              )}

              {seccionActiva === 'becas' && (
                <Motion.div key="becas" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                   <GestionBecas isDarkMode={isDarkMode} />
                </Motion.div>
              )}

              {!['dashboard', 'usuarios', 'blog', 'noticias', 'apoyo', 'inscripciones', 'clases', 'perfil', 'vlog', 'bienestar', 'boletin', 'finanzas', 'inventario', 'becas'].includes(seccionActiva) && (
                <Motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-40 bg-white/5 rounded-[3rem] border border-dashed border-white/10"
                >
                   <Settings className="w-16 h-16 text-white/20 animate-spin-slow mb-6" />
                   <h4 className="text-xl font-black uppercase tracking-widest text-white/40">Módulo en Configuración</h4>
                   <p className="text-sm text-white/20 font-medium mt-2">Estamos ajustando los últimos detalles de este módulo institucional.</p>
                </Motion.div>
              )}
            </AnimatePresence>

          </div>
        </main>
        <AIAssistantBubble rol="admin" />
      </div>

      {/* ── GLOBAL REPORT MODAL ── */}
      <AnimatePresence>
        {showReportModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 print:p-0 print:static print:block">
            <Motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setShowReportModal(false)} 
              className="absolute inset-0 bg-black/90 backdrop-blur-xl no-print" 
            />
            <Motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }} 
              animate={{ scale: 1, opacity: 1, y: 0 }} 
              exit={{ scale: 0.9, opacity: 0, y: 20 }} 
              className="relative w-full max-w-xl rounded-[3rem] border p-8 overflow-hidden shadow-[0_50px_100px_rgba(0,0,0,0.5)] modal-report bg-[#0f1115] border-white/10 print:max-w-full print:rounded-none print:border-none print:shadow-none print:p-0 print:m-0"
            >
              <div className="absolute top-0 right-0 w-48 h-48 bg-vinotinto-500/10 blur-[80px] rounded-full -mr-16 -mt-16 no-print"></div>
              
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-8">
                  <div className="flex gap-4 items-center">
                    <div className="w-12 h-12 bg-vinotinto-600 rounded-2xl flex items-center justify-center text-white shadow-lg print:border print:border-slate-300">
                       <FileText size={24} />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white print:text-black">Reporte <span className="text-[#007DFF]">Ejecutivo</span></h3>
                      <p className="text-[8px] text-gray-500 font-black uppercase tracking-[0.2em] mt-0.5 print:text-slate-600">Snapshot • {new Date().toLocaleDateString()}</p>
                    </div>
                  </div>
                  <button onClick={() => setShowReportModal(false)} className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 text-white transition-all no-print">
                    <X size={20} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8 print:grid-cols-2">
                  {[
                    { label: 'Usuarios', val: counts.totalUsers, icon: <Users size={16} />, color: 'text-blue-500' },
                    { label: 'Asistencia', val: '98.5%', icon: <CheckCircle2 size={16} />, color: 'text-emerald-500' },
                    { label: 'Ingresos', val: `$${counts.totalIncome.toLocaleString()}`, icon: <TrendingUp size={16} />, color: 'text-amber-500' },
                    { label: 'Solvencia', val: `${counts.solvencyRate}%`, icon: <FileText size={16} />, color: 'text-rose-500' }
                  ].map((item, i) => (
                    <div key={i} className="p-5 rounded-[2rem] border bg-white/5 border-white/10 print:border-slate-300 print:bg-white">
                      <div className={`w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center mb-3 ${item.color} print:bg-slate-100`}>
                        {item.icon}
                      </div>
                      <p className="text-2xl font-black tracking-tighter mb-0.5 text-white print:text-black">{item.val}</p>
                      <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest print:text-slate-600">{item.label}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 print:gap-12">
                  <div className="p-6 rounded-[2.5rem] border bg-white/5 border-white/10 print:border-slate-300 print:bg-white">
                    <h4 className="text-[9px] font-black uppercase tracking-widest text-gray-500 mb-4 flex items-center gap-2 print:text-black">
                      <Users size={12} /> Distribución
                    </h4>
                    <div className="space-y-3">
                      {[
                        { label: 'Estudiantes', count: counts.students, color: 'bg-[#007DFF]' },
                        { label: 'Docentes', count: counts.teachers, color: 'bg-gold' },
                        { label: 'Admin', count: counts.admins, color: 'bg-slate-500' }
                      ].map((role, idx) => (
                        <div key={idx} className="space-y-1.5">
                          <div className="flex justify-between text-[8px] font-black uppercase">
                            <span className="text-white/70">{role.label}</span>
                            <span className="text-[#007DFF]">{role.count}</span>
                          </div>
                          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden p-0.5">
                            <Motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${(role.count / (counts.totalUsers || 1)) * 100}%` }}
                              className={`h-full ${role.color} rounded-full`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-6 rounded-[2.5rem] border bg-white/5 border-white/10 print:border-slate-300 print:bg-white">
                    <h4 className="text-[9px] font-black uppercase tracking-widest text-gray-500 mb-4 flex items-center gap-2 print:text-black">
                      <TrendingUp size={12} /> Actividad
                    </h4>
                    <div className="flex items-end justify-between h-20 gap-1.5 print:h-32">
                       {(counts.activity || [10, 20, 15, 30, 25, 40, 50]).map((count, i) => {
                         const max = Math.max(...(counts.activity || [1]), 1);
                         const h = (count / max) * 100;
                         return (
                           <Motion.div 
                             key={i}
                             initial={{ height: 0 }}
                             animate={{ height: `${h || 5}%` }}
                             className={`flex-1 rounded-t-md ${i === 6 ? 'bg-[#007DFF]' : 'bg-gray-500/20'} print:bg-slate-400`}
                           />
                         );
                       })}
                    </div>
                    <div className="flex justify-between mt-3 text-[7px] font-black text-gray-400 uppercase tracking-widest print:text-slate-600">
                       <span>Lun</span><span>Mar</span><span>Mié</span><span>Jue</span><span>Vie</span><span>Sáb</span><span className="text-[#007DFF]">Hoy</span>
                    </div>
                  </div>
                </div>

                <style>{`
                  @media print {
                    aside, header, nav, footer, .no-print, button { display: none !important; }
                    body, html { 
                      background: white !important; 
                      color: black !important; 
                      margin: 0 !important; 
                      padding: 0 !important;
                      overflow: visible !important;
                    }
                    #root > div, main { 
                      display: block !important; 
                      position: static !important; 
                      padding: 0 !important; 
                      margin: 0 !important;
                    }
                    .modal-report { 
                      position: absolute !important;
                      top: 0 !important;
                      left: 0 !important;
                      width: 100% !important;
                      height: auto !important;
                      display: block !important;
                      background: white !important;
                    }
                    .bg-[#007DFF], .bg-gold, .bg-slate-500 {
                      -webkit-print-color-adjust: exact !important;
                      print-color-adjust: exact !important;
                    }
                  }
                `}</style>

                <div className="p-6 rounded-[2rem] border mb-8 flex items-center justify-between bg-white/5 border-white/5 no-print">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-white">
                        <Save size={18} />
                      </div>
                      <div>
                        <p className="text-xs font-black uppercase tracking-widest text-white">Exportación</p>
                        <p className="text-[9px] text-gray-500 font-medium">Formato CSV compatible.</p>
                      </div>
                   </div>
                   <button 
                    onClick={exportToCSV}
                    className="px-6 py-3 bg-[#007DFF] hover:bg-[#007DFF]/80 text-white rounded-xl font-black uppercase tracking-widest text-[9px] shadow-lg transition-all"
                  >
                    CSV
                  </button>
                </div>

                <div className="flex gap-4 no-print">
                  <button 
                    onClick={() => window.print()}
                    className="flex-1 py-5 rounded-2xl font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-3 transition-all bg-white/5 text-white hover:bg-white/10"
                  >
                    <FileText size={18} /> Vista de Impresión
                  </button>
                  <button 
                    onClick={() => setShowReportModal(false)}
                    className="flex-1 py-5 bg-gold text-vinotinto-950 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl hover:scale-[1.02] transition-all"
                  >
                    Cerrar Reporte
                  </button>
                </div>

                <p className="text-[9px] text-gray-500 font-medium text-center mt-10 uppercase tracking-[0.3em] opacity-50 print:text-black">
                  Documento generado por el sistema de auditoría interna de Francisca Elena
                </p>
              </div>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── DRAWER DE ESTUDIANTES ACTIVO (HISTORIAL DE ACCESOS A AULAS VIRTUALES) ── */}
      <AnimatePresence>
        {mostrarModalAccesos && (
          <div className="fixed inset-0 z-[250] flex justify-end no-print">
            {/* Backdrop Blur Overlay */}
            <Motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMostrarModalAccesos(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            {/* Sliding Panel */}
            <Motion.div
              initial={{ x: '100%', opacity: 0.9 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0.9 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-md h-full bg-[#090A0D]/95 border-l border-white/5 shadow-2xl flex flex-col justify-between z-10 overflow-hidden"
            >
              {/* Left Neon Border accent line */}
              <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-gradient-to-b from-[#007DFF] via-[#007DFF]/50 to-transparent"></div>

              {/* Header */}
              <div className="p-6 border-b border-white/5 flex justify-between items-center bg-[#07080a]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#007DFF]/15 border border-[#007DFF]/30 flex items-center justify-center text-[#007DFF] shadow-lg shadow-[#007DFF]/5">
                    <Users size={18} />
                  </div>
                  <div>
                    <h3 className="font-display font-black text-base uppercase italic tracking-tighter text-white leading-none">Accesos a Aula Virtual</h3>
                    <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest mt-1">Estudiantes activos en la plataforma</p>
                  </div>
                </div>
                <button
                  onClick={() => setMostrarModalAccesos(false)}
                  className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Scrollable list */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                {dbAccessLogs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 opacity-40">
                    <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-slate-400">
                      <GraduationCap size={32} />
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Sin accesos registrados aún</p>
                  </div>
                ) : (
                  dbAccessLogs.map((log, idx) => {
                    const studentName = log.profiles?.full_name || 'Estudiante Desconocido';
                    const grade = log.profiles?.grade_level || 'Grado no asignado';
                    const avatarInfo = getAvatarInfo(log.profiles?.avatar_url);
                    const itemTitle = log.item_title || 'Aula Virtual';
                    const timeAgo = (() => {
                      const diffMs = new Date() - new Date(log.created_at);
                      const diffMin = Math.floor(diffMs / 60000);
                      const diffHr = Math.floor(diffMin / 60);
                      const diffDays = Math.floor(diffHr / 24);

                      if (diffMin < 1) return 'Hace un momento';
                      if (diffMin < 60) return `Hace ${diffMin} min`;
                      if (diffHr < 24) return `Hace ${diffHr} hora${diffHr > 1 ? 's' : ''}`;
                      return `Hace ${diffDays} día${diffDays > 1 ? 's' : ''}`;
                    })();

                    return (
                      <Motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="flex gap-4 items-center p-4 bg-[#0b0c10]/80 border border-white/5 rounded-2xl hover:border-white/10 transition-all shadow-sm relative group overflow-hidden"
                      >
                        {/* Avatar bubble */}
                        <div className="w-10 h-10 rounded-full border border-white/10 overflow-hidden relative shrink-0 bg-white">
                          <img
                            src={avatarInfo.src}
                            alt={studentName}
                            onError={handleAvatarError}
                            className={`w-full h-full ${avatarInfo.imgClass}`}
                          />
                          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-[#090A0D]"></span>
                        </div>

                        {/* Name and class */}
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-display font-black text-white uppercase italic tracking-tight truncate leading-none">
                            {studentName}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-1.5 text-gray-500 font-medium text-[10px]">
                            <BookOpen size={10} className="text-[#007DFF]" />
                            <span className="truncate text-gray-400 font-bold">{itemTitle}</span>
                          </div>
                          <span className="text-[8px] text-gray-500 font-black uppercase tracking-wider block mt-1">
                            {grade}
                          </span>
                        </div>

                        {/* Time tag */}
                        <div className="shrink-0 text-right space-y-1">
                          <span className="inline-block px-2 py-0.5 rounded-full bg-[#007DFF]/10 text-[#007DFF] text-[8px] font-black uppercase tracking-wider">
                            Aula
                          </span>
                          <p className="text-[8px] text-gray-500 font-bold">{timeAgo}</p>
                        </div>
                      </Motion.div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div className="p-6 border-t border-white/5 bg-[#07080a] flex items-center justify-between text-[10px] font-black uppercase text-gray-500 tracking-wider">
                <span>Total de accesos</span>
                <span className="text-[#007DFF] font-display text-sm italic">{dbAccessLogs.length}</span>
              </div>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PanelAdmin;
