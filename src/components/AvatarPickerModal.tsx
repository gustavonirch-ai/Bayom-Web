import React, { useEffect, useState } from 'react';
import { Search, X, Check, Lock } from 'lucide-react';
import { BAYOM_AVATARS, EXCLUSIVE_AVATARS, normalizeAvatarSearch as norm, type BayomAvatar } from '../data/avatars';

type Props = { open: boolean; selectedId: string; allowExclusive?: boolean; onSelect: (id: string, customDataUrl?: string | null) => void; onClose: () => void };
export const AvatarPickerModal: React.FC<Props> = ({open, selectedId, allowExclusive=false, onSelect, onClose}) => {
  const [query,setQuery]=useState(''), [animal,setAnimal]=useState(''), [theme,setTheme]=useState(''), [selected,setSelected]=useState('');
  const [available,setAvailable]=useState<BayomAvatar[]>([]);
  useEffect(()=>{
    if(!open){setAvailable([]);return;}
    if(!allowExclusive){setAvailable([]);return;}
    let cancelled=false;
    // Do not expose broken choices before the media is deployed.
    const check=EXCLUSIVE_AVATARS.map(a=>new Promise<BayomAvatar|null>(resolve=>{
      const img=new Image();img.onload=()=>resolve(a);img.onerror=()=>resolve(null);img.src=a.imageUrl;
    }));
    void Promise.all(check).then(rows=>{if(!cancelled)setAvailable(rows.filter((a):a is BayomAvatar=>a!==null))});
    return ()=>{cancelled=true};
  },[open,allowExclusive]);
  useEffect(()=>{if(open){setSelected(selectedId);setQuery('');setAnimal('');setTheme('');}},[open,selectedId]);
  useEffect(()=>{if(!open)return;const fn=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',fn);return()=>window.removeEventListener('keydown',fn)},[open,onClose]);
  if(!open)return null;
  const catalog=allowExclusive?[...available,...BAYOM_AVATARS]:BAYOM_AVATARS;
  const list=catalog.filter(a=>(!animal||a.animal===animal)&&(!theme||a.theme===theme)&&norm(a.name+' '+a.animal+' '+a.theme).includes(norm(query.trim())));
  const animals=[...new Set(catalog.map(a=>a.animal))].sort();
  const themes=[...new Set(catalog.map(a=>a.theme))];
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-label="Biblioteca Bayom">
    <section className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90dvh] flex flex-col overflow-hidden">
      <header className="p-4 border-b flex justify-between items-center"><div><h2 className="font-bold text-lg">Biblioteca Bayom</h2><p className="text-sm text-gray-600">{catalog.length} avatares · escolha sua foto</p></div><button type="button" aria-label="Fechar" onClick={onClose}><X/></button></header>
      {allowExclusive&&<div className="px-4 py-2 bg-[#F5F5EB] text-[#235C41] text-xs flex items-center gap-2"><Lock size={14}/>{available.length===4?'4 personagens exclusivos desta conta':'Personagens exclusivos disponíveis quando as imagens forem publicadas.'}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-4 border-b">
        <label className="flex items-center gap-2 border rounded-lg px-3"><Search size={16}/><input autoFocus aria-label="Buscar avatar" placeholder="Buscar avatar" className="min-w-0 w-full py-2 outline-none" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <select aria-label="Animal ou personagem" className="border rounded-lg p-2" value={animal} onChange={e=>setAnimal(e.target.value)}><option value="">Todos os personagens</option>{animals.map(a=><option key={a}>{a}</option>)}</select>
        <select aria-label="Categoria" className="border rounded-lg p-2" value={theme} onChange={e=>setTheme(e.target.value)}><option value="">Todas as categorias</option>{themes.map(a=><option key={a}>{a}</option>)}</select>
      </div>
      <div className="p-4 overflow-y-auto"><p className="text-xs mb-3">{list.length} resultados</p><div className="grid grid-cols-3 sm:grid-cols-5 gap-2">{list.map(a=><button type="button" key={a.id} aria-pressed={selected===a.id} onClick={()=>setSelected(a.id)} className={'border rounded-xl p-2 text-left '+(selected===a.id?'ring-2 ring-[#235C41]':'')}><img loading="lazy" src={a.imageUrl} alt={a.name} className="aspect-square w-full object-cover rounded-lg"/><span className="block text-xs mt-1 font-semibold">{a.theme==='Exclusivos'?a.name:a.animal}</span><span className="block text-xs text-gray-600">{a.theme}</span></button>)}</div>{!list.length&&<p>Nenhuma imagem encontrada.</p>}</div>
      <footer className="p-4 border-t flex justify-end gap-2"><button type="button" onClick={onClose} className="border rounded-lg px-4 py-2">Cancelar</button><button type="button" disabled={!catalog.some(a=>a.id===selected)} onClick={()=>{onSelect(selected,null);onClose()}} className="bg-[#235C41] text-white rounded-lg px-4 py-2 disabled:opacity-40 flex gap-2 items-center"><Check size={16}/> Confirmar foto</button></footer>
    </section>
  </div>;
};
