import React, { Suspense, lazy } from 'react';
import {
  BrowserRouter as Router,
  Navigate,
  Routes,
  Route,
  useLocation
} from 'react-router-dom';

import { supabase } from './lib/supabaseClient';

// Core sync components (immediate render for initial paint)
import MainLayout from './components/Layout/MainLayout';
import Home from './components/Home/Home';
import ScrollToTop from './components/Shared/ScrollToTop';
import WhatsAppButton from './WhatsAppButton';

// Lazy-loaded heavy components for code-splitting
const PanelProfesor = lazy(() => import('./components/Profesor/PanelProfesor'));
const PanelAdmin = lazy(() => import('./components/Admin/PanelAdmin'));
const PantallaPrincipal = lazy(() => import('./components/Dashboard/PantallaPrincipal'));
const Admisiones = lazy(() => import('./Admisiones'));
const Academia = lazy(() => import('./Academia'));
const FormularioInscripcion = lazy(() => import('./FormularioInscripcion'));
const Portal = lazy(() => import('./components/Auth/Portal'));
const AdminPortal = lazy(() => import('./components/Auth/AdminPortal'));
const Nosotros = lazy(() => import('./Nosotros'));
const Contacto = lazy(() => import('./Contacto'));
const Terminos = lazy(() => import('./Terminos'));
const Privacidad = lazy(() => import('./Privacidad'));

// Loading Fallback Component
const RouteLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-[#faf7f1] text-[#701c36]">
    <div className="w-12 h-12 border-4 border-gold border-t-transparent animate-spin rounded-full"></div>
    <span className="mt-4 text-xs font-black uppercase tracking-widest text-vinotinto" role="status">Cargando…</span>
  </div>
);

function SchoolWarning() {
  const [warning,setWarning]=React.useState('');
  React.useEffect(()=>{
    const onWarning=(event:Event)=>setWarning((event as CustomEvent<string>).detail);
    window.addEventListener('school-warning',onWarning);
    return ()=>window.removeEventListener('school-warning',onWarning);
  },[]);
  return warning ? <div role="alert" className="fixed bottom-4 left-4 right-4 z-[99999] rounded bg-amber-100 p-4 text-center text-amber-950">{warning} <button className="underline" onClick={()=>setWarning('')}>Cerrar</button></div> : null;
}

const AppContent = () => {
  const { pathname } = useLocation();

  const hideHelpTools = pathname.startsWith('/profesor') || pathname.startsWith('/admin') || pathname.startsWith('/dashboard') || pathname.startsWith('/portal') || pathname.startsWith('/admin-login');

  return (
    <div className="min-h-screen bg-[#fafafa] font-sans text-slate-900 selection:bg-gold/30 selection:text-black">
        <SchoolWarning />
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<MainLayout><Home /></MainLayout>} />
            <Route path="/portal" element={<MainLayout><Portal /></MainLayout>} />
            <Route path="/admin-login" element={<AdminPortal />} />
            <Route path="/admisiones" element={<MainLayout><Admisiones /></MainLayout>} />
            <Route path="/academia" element={<MainLayout><Academia /></MainLayout>} />
            <Route path="/nosotros" element={<MainLayout><Nosotros /></MainLayout>} />
            <Route path="/contacto" element={<MainLayout><Contacto /></MainLayout>} />
            <Route path="/terminos" element={<MainLayout><Terminos /></MainLayout>} />
            <Route path="/privacidad" element={<MainLayout><Privacidad /></MainLayout>} />
            <Route path="/inscripcion" element={<MainLayout><FormularioInscripcion /></MainLayout>} />

            <Route path="/dashboard/*" element={<PantallaPrincipal rol="estudiante" onLogout={async () => {
                const {error}=await supabase.auth.signOut();
                if(error){window.alert('No se pudo cerrar la sesión. Comprueba la conexión y vuelve a intentarlo.');return;}
                window.location.replace('/portal');
            }} />} />

            <Route path="/profesor/*" element={<PanelProfesor rol="profesor" onLogout={async () => {
                const {error}=await supabase.auth.signOut();
                if(error){window.alert('No se pudo cerrar la sesión. Comprueba la conexión y vuelve a intentarlo.');return;}
                window.location.replace('/portal');
            }} />} />

            <Route path="/admin/*" element={<PanelAdmin rol="admin" onLogout={async () => {
                const {error}=await supabase.auth.signOut();
                if(error){window.alert('No se pudo cerrar la sesión. Comprueba la conexión y vuelve a intentarlo.');return;}
                window.location.replace('/admin-login');
            }} />} />
            <Route path="*" element={<Navigate to="/portal" replace />} />
          </Routes>
        </Suspense>
        
        {!hideHelpTools && <WhatsAppButton />}
    </div>
  );
};

const App = () => {
  return (
    <Router>
      <ScrollToTop />
      <AppContent />
    </Router>
  );
};

export default App;