import React from 'react';
import {X} from 'lucide-react';
import {HERO_IMAGES,NewsItem} from '../../constants';

export default function NewsModal({news,onClose}:{news:NewsItem|null;onClose:()=>void}){
  const ref=React.useRef<HTMLDialogElement>(null);
  React.useEffect(()=>{
    const dialog=ref.current;
    if(!dialog||!news)return;
    dialog.showModal();
    const previous=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{dialog.close();document.body.style.overflow=previous};
  },[news]);
  if(!news)return null;
  return <dialog ref={ref} className="school-story" aria-labelledby="story-title" onCancel={onClose} onClick={e=>{if(e.target===ref.current)onClose()}}>
    <article><button aria-label="Cerrar noticia" onClick={onClose}><X/></button>
      <img src={news.image} alt="" onError={e=>{if(e.currentTarget.getAttribute('src')!==HERO_IMAGES[0])e.currentTarget.src=HERO_IMAGES[0]}}/><div><p className="school-label">{news.category} · {news.date}</p>
      <h2 id="story-title">{news.title}</h2><p>{news.fullDesc}</p>
      {news.link_url && /^https?:\/\//i.test(news.link_url) && <a className="school-more" href={news.link_url} target="_blank" rel="noreferrer">Más información ↗</a>}</div>
    </article>
  </dialog>;
}
