import React, { useRef, useState } from 'react';
import { motion as Motion } from 'framer-motion';
import { Download, Loader2 } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { supabase } from '../../lib/supabaseClient';
import BoletinVistaOficial from './BoletinVistaOficial';

const BoletinDigital = () => {
  const [descargando, setDescargando] = useState(false);
  const [loading, setLoading] = useState(true);
  const [perfil, setPerfil] = useState(null);
  const [rawGrades, setRawGrades] = useState([]);
  const boletinRef = useRef(null);

  React.useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          // 1. Obtener Perfil
          const { data: prof } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();
          setPerfil(prof);

          // 2. Obtener Calificaciones existentes
          const { data: grades } = await supabase
            .from('grades')
            .select('*')
            .eq('student_id', user.id);
          setRawGrades(grades || []);
        }
      } catch (error) {
        console.error("Error fetching grades:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const descargarPDF = async () => {
    const element = boletinRef.current;
    if (!element) return;
    setDescargando(true);
    try {
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      pdf.save(`Boletin_${perfil?.full_name?.replace(/ /g, '_') || 'Estudiante'}.pdf`);
    } catch (err) {
      console.error('Error PDF:', err);
    } finally {
      setDescargando(false);
    }
  };

  return (
    <Motion.div 
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto space-y-8 pb-20 animate-fade-in"
    >
      <div className="report-tools flex flex-wrap gap-4 justify-between items-center bg-white p-6 rounded-[2.5rem] shadow-xl border border-gray-100">
        <div>
          <h2 className="text-2xl font-black text-vinotinto-800 uppercase italic leading-none">Mi Boletín</h2>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-2">Consulta y descarga tu expediente escolar</p>
        </div>
        <button 
          onClick={descargarPDF}
          disabled={descargando || loading}
          className="flex items-center gap-3 px-8 py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl hover:scale-105 active:scale-95 transition-all"
        >
          {descargando ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download size={18} />}
          Descargar PDF
        </button>
      </div>

      <div className="bg-white rounded-[3.5rem] border-2 border-gray-100 shadow-2xl p-4 md:p-8 overflow-x-auto">
        {loading ? (
          <div className="py-20 text-center font-black uppercase text-gray-300 text-[10px] tracking-[0.3em] flex items-center justify-center gap-3">
            <Loader2 className="animate-spin text-vinotinto-800" />
            Cargando expediente...
          </div>
        ) : (
          <div ref={boletinRef} className="report-paper bg-white">
            <BoletinVistaOficial student={perfil} grades={rawGrades} />
          </div>
        )}
      </div>
    </Motion.div>
  );
};

export default BoletinDigital;
