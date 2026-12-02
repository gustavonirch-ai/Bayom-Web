import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Trophy, ArrowUp, ArrowDown } from 'lucide-react';
import { AvatarIllustration } from './AvatarIllustration';
import { DUCK_AVATAR_ID, DUCK_RANKING_VIDEO } from '../data/avatars';
import type { LiveSessionPublicState } from '../types/bayom';
type Entry = LiveSessionPublicState['leaderboard'][number];

function RankingAvatar({entry,size}:{entry:Entry;size:number}){
  const [failed,setFailed]=useState(false);
  const reduced=useReducedMotion();
  if(entry.avatarId===DUCK_AVATAR_ID&&!failed&&!reduced){
    return <video src={DUCK_RANKING_VIDEO} autoPlay muted playsInline loop preload="metadata" disablePictureInPicture onError={()=>setFailed(true)} aria-label={'Vídeo de '+entry.name} className="rounded-2xl object-cover border border-[#14251E]/10 bg-[#F5F5EB]" style={{width:size,height:size}}/>;
  }
  return <AvatarIllustration avatarId={entry.avatarId} customDataUrl={entry.customAvatarDataUrl} size={size}/>;
}
const shades=['from-[#C5E5A0] to-[#F0F5E4]','from-[#DCE7E0] to-[#F5F5EB]','from-[#E6D1AD] to-[#F5F5EB]'];
const heights=['h-32 sm:h-40','h-24 sm:h-32','h-20 sm:h-24'];
export function RoundLeaderboard({entries,round,mine,final=false}:{entries:Entry[];round:number;mine?:string;final?:boolean}){
  const reduced=useReducedMotion();
  const ordered=[...entries].sort((a,b)=>a.rank-b.rank);
  if(!ordered.length)return null;
  return <section aria-label="Placar das equipes" className="rounded-3xl bg-[#F5F5EB] border border-[#14251E]/10 p-3.5 sm:p-6 overflow-hidden">
    <header className="flex items-center justify-between mb-4"><div><p className="text-xs uppercase tracking-widest font-semibold text-[#235C41]">{final?'Resultado final':'Rodada '+round}</p><h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#102E24]">Placar das equipes</h3></div><div className="rounded-2xl p-3 bg-[#C5E5A0] text-[#102E24]"><Trophy size={22}/></div></header>
    <div className="grid grid-cols-3 items-end gap-1.5 sm:gap-3 pt-2" aria-label="Pódio">
      {[1,0,2].map(index=>{
        const entry=ordered[index];
        if(!entry)return <div key={'empty-'+index}/>;
        return <motion.div layout={!reduced} key={entry.id} initial={reduced?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{duration:reduced?0:.3,delay:reduced?0:index*.06}} className="min-w-0 text-center">
          <div className="flex justify-center mb-2"><RankingAvatar entry={entry} size={index===0?76:58}/></div>
          <p className="text-xs sm:text-sm font-bold text-[#102E24] break-words leading-tight min-h-8">{entry.name}</p>
          <p className="text-xs font-mono font-semibold tabular-nums text-[#235C41] mt-1 mb-3">{entry.score.toLocaleString('pt-BR')} pts</p>
          <div className={'relative rounded-t-2xl bg-gradient-to-b border border-[#14251E]/10 flex items-center justify-center '+shades[index]+' '+heights[index]}>
            <span className="absolute inset-x-0 top-0 h-3 rounded-t-2xl bg-white/30 border-b border-white/60"/>
            <span className="font-display text-4xl sm:text-5xl font-extrabold text-[#102E24]">{entry.rank}</span>
          </div>
        </motion.div>
      })}
    </div>
    <div className="mt-3 space-y-1.5" aria-label="Classificação completa">
      {ordered.slice(3).map(entry=><motion.div layout={!reduced} key={entry.id} className={'flex items-center gap-2.5 rounded-xl px-2.5 py-2 bg-white/85 border '+(entry.id===mine?'border-[#235C41]':'border-[#14251E]/5')}>
        <span className="w-6 shrink-0 text-center text-xs font-mono font-bold text-[#235C41]">{entry.rank}</span>
        <RankingAvatar entry={entry} size={40}/>
        <div className="flex-1 min-w-0"><p className="text-sm font-bold text-[#102E24] break-words">{entry.name}</p>{entry.id===mine&&<p className="text-[10px] font-semibold text-[#235C41]">Sua equipe</p>}</div>
        {!!entry.deltaRank&&<span className="inline-flex items-center text-[10px] text-[#235C41]">{entry.deltaRank>0?<ArrowUp size={12}/>:<ArrowDown size={12}/>} {Math.abs(entry.deltaRank)}</span>}
        <span className="text-xs sm:text-sm font-mono font-bold tabular-nums text-[#102E24] shrink-0">{entry.score.toLocaleString('pt-BR')} pts</span>
      </motion.div>)}
    </div>
    <p className="mt-4 text-[11px] text-center text-[#14251E]/65">Pontuação acumulada · {ordered.length} {ordered.length===1?'equipe':'equipes'}</p>
  </section>;
}
