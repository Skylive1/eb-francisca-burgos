import React from 'react';
import {Link} from 'react-router-dom';
import crest from '../../escudo.webp';

export default function Footer(){
  return <footer className="school-foot"><div className="school-wrap">
    <div className="school-foot-grid">
      <Link className="school-brand" to="/"><img src={crest} alt=""/><span><small>Unidad Educativa Privada</small>Francisca Elena Burgos</span></Link>
      <div><strong>El colegio</strong><Link to="/nosotros">Nuestra historia</Link><Link to="/academia">Propuesta educativa</Link><Link to="/#noticias">Noticias y eventos</Link></div>
      <div><strong>Familias</strong><Link to="/admisiones">Admisiones</Link><Link to="/inscripcion">Inscripción escolar</Link><Link to="/portal">Aula virtual</Link></div>
      <div><strong>Contacto</strong><span>Dabajuro, Falcón, Venezuela</span><a href="tel:+584245833511">+58 424 583 3511</a><Link to="/contacto#ubicacion">Cómo llegar</Link></div>
    </div>
    <div className="school-legal"><span>© {new Date().getFullYear()} U.E.P. Francisca Elena Burgos</span><Link to="/terminos">Términos de uso</Link><Link to="/privacidad">Privacidad</Link></div>
  </div></footer>;
}
