import escudoLogo from '../escudo.webp';
import directorCardImg from '../imagenes/director_card.webp';
import hero1 from '../imagenes/hero-1.jpg';
import hero2 from '../imagenes/hero-2.jpg';
import hero3 from '../imagenes/hero-3.jpg';
import op1 from '../imagenes/oportunidad_1.webp';
import op2 from '../imagenes/oportunidad_2.webp';
import op3 from '../imagenes/oportunidad_3.webp';
import op4 from '../imagenes/oportunidad_4.webp';
import noticiaFeria from '../imagenes/noticias/feria_2026.jpg';
import noticiaPromo from '../imagenes/noticias/promo1.jpg';
import noticiaBeisbol from '../imagenes/noticias/beisbol.jpg';

export const LOGO_URL = escudoLogo;
export const DIRECTOR_CARD_IMG = directorCardImg;
export const HERO_IMAGES = [hero1, hero2, hero3];
export const OPPORTUNITY_IMAGES = [op1, op2, op3, op4];

export const NEWS_IMAGE_MAP: Record<string, string> = {
  feria: noticiaFeria,
  promo: noticiaPromo,
  beisbol: noticiaBeisbol,
};

export interface NewsItem {
  id: string;
  title: string;
  desc: string;
  fullDesc: string;
  date: string;
  category: string;
  image: string;
  imageKey?: string;
  link_url?: string;
}

export const NEWS_DATA: NewsItem[] = [
  {
    id: '1',
    title: 'Feria de Ciencias e Innovación Tecnológica 2026',
    category: 'Innovación',
    date: '15 MAY',
    image: noticiaFeria,
    imageKey: 'feria',
    desc: 'Estudiantes de bachillerato presentan proyectos enfocados en energías renovables y robótica educativa.',
    fullDesc: 'La comunidad educativa del Colegio Francisca Elena Burgos D. celebró con éxito la edición 2026 de la Feria de Ciencias. Durante la jornada, más de 30 proyectos estudiantiles fueron evaluados por un jurado de especialistas, destacando desarrollos en automatización sustentable, purificación de agua y aplicaciones móviles de apoyo comunitario. Felicitamos a todos los participantes por su dedicación y creatividad.'
  },
  {
    id: '2',
    title: 'Apertura de Preinscripciones para el Año Escolar 2026-2027',
    category: 'Institucional',
    date: '02 MAY',
    image: noticiaPromo,
    imageKey: 'promo',
    desc: 'Inicia el proceso de selección y admisión para nuevos estudiantes de Educación Media General.',
    fullDesc: 'Informamos a toda la comunidad de Dabajuro y zonas vecinas que ha quedado formalmente abierto el proceso de preinscripción para el nuevo ciclo académico. Las planillas digitales se encuentran disponibles en nuestro portal oficial. Recordamos a los representantes formalizar la entrega de recaudos a la brevedad para garantizar el cupo institucional.'
  },
  {
    id: '3',
    title: 'Campeonato Intercolegial de Béisbol y Atletismo',
    category: 'Deportes',
    date: '28 ABR',
    image: noticiaBeisbol,
    imageKey: 'beisbol',
    desc: 'Nuestros equipos de la selección escolar obtienen destacados triunfos en el torneo municipal.',
    fullDesc: 'Gran jornada deportiva para la delegación del Colegio Francisca Elena Burgos D., logrando el primer lugar en la categoría juvenil de béisbol y tres medallas de oro en las pruebas de atletismo. Agradecemos el esfuerzo del cuerpo técnico y el valioso respaldo de los padres y representantes en cada encuentro.'
  }
];
