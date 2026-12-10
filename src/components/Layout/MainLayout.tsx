import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import campus from '../../imagenes/hero-1.jpg';
import patio from '../../imagenes/campus/recreo.jpg';
import encuentro from '../../imagenes/hero-3.jpg';
import './public.css';

const pages: Record<string, [string,string,string,string,string?,string?]> = {
  '/nosotros':['El colegio','Quiénes somos','Conoce a las personas y los valores que dan vida a nuestra comunidad educativa en Dabajuro.',campus],
  '/academia':['Formación','Propuesta educativa','Conoce los niveles de enseñanza y cómo acompañamos a los estudiantes en cada etapa.',encuentro,'Ver niveles','#niveles'],
  '/admisiones':['Para las familias','Admisiones','Consulta los pasos y los requisitos para solicitar un cupo en el colegio.',patio,'Solicitar información','#formulario'],
  '/contacto':['Atención a las familias','Contacto','Escríbenos, llámanos o consulta cómo llegar al plantel.',campus],
  '/terminos':['Información legal','Términos y condiciones','Condiciones de uso de los servicios del colegio.',campus],
  '/privacidad':['Información legal','Política de privacidad','Cómo se trata la información de la comunidad educativa.',campus]
};

export default function MainLayout({children}:{children:React.ReactNode}) {
  const {pathname,hash}=useLocation();
  const page=pages[pathname];
  React.useEffect(()=>{
    if(hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    document.title=(page?.[1] || (pathname==='/portal'?'Aula virtual':pathname==='/inscripcion'?'Inscripción':'Inicio'))+' | Colegio Francisca Elena Burgos';
  },[pathname,hash,page]);
  return <div className={'school-site '+(page?'school-inner ':'')+(pathname==='/inscripcion'?'school-registration':'')}>
    <a className="school-skip" href="#contenido">Saltar al contenido</a>
    <Navbar/>
    <main id="contenido" tabIndex={-1}>
      {page && <header className="school-banner">
        <img src={page[3]} alt=""/>
        <div className="school-wrap"><p className="school-label">{page[0]}</p><h1>{page[1]}</h1><p>{page[2]}</p>
        {page[4] && <Link className="school-btn gold" to={page[5]!}>{page[4]} <ArrowRight size={17}/></Link>}</div>
      </header>}
      {children}
    </main>
    <Footer/>
  </div>;
}
