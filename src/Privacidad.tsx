import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Lock, Eye, CheckCircle2, Mail } from 'lucide-react';

const Privacidad = () => {
  return (
    <>
      <section className="py-24 px-8 bg-white">
        <div className="max-w-4xl mx-auto">
          <div className="prose prose-slate max-w-none space-y-12">
            
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-4"
            >
              <h3 className="text-3xl font-display font-black text-slate-900 tracking-tight flex items-center gap-4">
                <Shield className="text-vinotinto" size={32} />
                Protección de Datos Personales
              </h3>
              <p className="text-slate-600 leading-relaxed font-medium">
                En la U.E.P. Francisca Elena Burgos D., la privacidad de nuestros estudiantes y representantes es fundamental. Recopilamos información únicamente con fines académicos, administrativos y de comunicación institucional.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-4"
            >
              <h3 className="text-3xl font-display font-black text-slate-900 tracking-tight flex items-center gap-4">
                <Eye className="text-gold" size={32} />
                Información Recopilada
              </h3>
              <p className="text-slate-600 leading-relaxed font-medium">
                A través de este portal, podemos recopilar:
              </p>
              <ul className="space-y-3">
                {[
                  'Datos de contacto (email, teléfono, dirección).',
                  'Información académica y boletines de calificaciones.',
                  'Registros de asistencia y participación en el portal.',
                  'Comprobantes de pago y datos de facturación.'
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-slate-600 font-medium">
                    <CheckCircle2 size={18} className="text-vinotinto shrink-0 mt-0.5" />
                    {item}
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-4"
            >
              <h3 className="text-3xl font-display font-black text-slate-900 tracking-tight flex items-center gap-4">
                <Lock className="text-vinotinto" size={32} />
                Seguridad de la Información
              </h3>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-4"
            >
              <h3 className="text-3xl font-display font-black text-slate-900 tracking-tight flex items-center gap-4">
                <Mail className="text-gold" size={32} />
                Contacto Legal
              </h3>
              <p className="text-slate-600 leading-relaxed font-medium">
                Si desea ejercer sus derechos de acceso, rectificación o supresión de sus datos personales, puede ponerse en contacto con nuestra coordinación administrativa a través de <span className="text-vinotinto font-bold">privacidad@febd.edu.ve</span>.
              </p>
            </motion.div>

            <div className="pt-12 border-t border-slate-100">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">
                Cumplimos con las regulaciones de protección de datos vigentes en la República Bolivariana de Venezuela.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Privacidad;
