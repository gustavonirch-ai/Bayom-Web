import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';

export const WAITING_ROUND_VIDEOS = [
  '/assets/aistudio/Xandrary07_pindown.io_1796144592_15a0ad54.mp4',
  '/assets/aistudio/The_Honored1_pindown.io_1796144565_717ab01c.mp4',
  '/assets/aistudio/Murasaki_Akiyama_pindown.io_1796144494_2ad7edb2.mp4',
] as const;

let lastPickedVideoIdx: number | null = null;
const roundSelectionCache = new Map<string, number>();

function pickRandomNonRepeatingVideoIndex(roundKey: string): number {
  const cached = roundSelectionCache.get(roundKey);
  if (cached !== undefined) {
    return cached;
  }

  const candidates = WAITING_ROUND_VIDEOS.map((_, idx) => idx).filter(
    (idx) => idx !== lastPickedVideoIdx,
  );
  const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? 0;

  lastPickedVideoIdx = chosen;
  roundSelectionCache.set(roundKey, chosen);

  if (roundSelectionCache.size > 60) {
    const oldestKey = roundSelectionCache.keys().next().value;
    if (oldestKey !== undefined) {
      roundSelectionCache.delete(oldestKey);
    }
  }

  return chosen;
}

export interface WaitingVideoHandle { play: () => void; stop: () => void }
interface WaitingRoundVideoProps {
  roundKey: string;
  active: boolean;
}
export const WaitingRoundVideo = React.forwardRef<WaitingVideoHandle, WaitingRoundVideoProps>(
  function WaitingRoundVideo({roundKey,active}, handle) {
    const selected=useMemo(()=>pickRandomNonRepeatingVideoIndex(roundKey),[roundKey]);
    const [attempt,setAttempt]=useState(0);
    const [blocked,setBlocked]=useState(false);
    const [failed,setFailed]=useState(false);
    const [playing,setPlaying]=useState(false);
    const element=useRef<HTMLVideoElement>(null);
    const activeRef=useRef(active);
    activeRef.current=active;
    const started=useRef(false);
    const source=WAITING_ROUND_VIDEOS[(selected+attempt)%WAITING_ROUND_VIDEOS.length];
    const play=()=>{
      const v=element.current;
      if(!v||failed)return;
      started.current=true;
      v.muted=true;v.defaultMuted=true;v.playsInline=true;
      const result=v.play();
      if(result)void result.catch((error:unknown)=>{
        if(!started.current)return;
        if(error instanceof DOMException && error.name==='AbortError')return;
        if(error instanceof DOMException && error.name==='NotSupportedError'){
          setAttempt(n=>Math.min(n+1,WAITING_ROUND_VIDEOS.length));return;
        }
        setBlocked(true);
      });
    };
    useImperativeHandle(handle,()=>({play,stop:()=>{started.current=false;element.current?.pause();setPlaying(false)}}),[source,failed]);
    useEffect(()=>{
      setPlaying(false);setBlocked(false);
      if(attempt>=WAITING_ROUND_VIDEOS.length){setFailed(true);return;}
      if(started.current||activeRef.current)play();
    },[source,attempt]);
    useEffect(()=>{
      if(active){play();}
      else {started.current=false;element.current?.pause();setPlaying(false);}
    },[active]);
    useEffect(()=>()=>{started.current=false;element.current?.pause()},[]);
    const nextSource=()=>{setPlaying(false);setBlocked(false);setAttempt(n=>Math.min(n+1,WAITING_ROUND_VIDEOS.length))};
    return createPortal(
      <div
        aria-hidden={!active}
        role={active?'status':undefined}
        aria-label={active?'Resposta enviada. Aguardando a próxima etapa.':undefined}
        style={{visibility:active?'visible':'hidden',pointerEvents:active?'auto':'none'}}
        className="fixed inset-0 z-[100] overflow-hidden bg-[#090D0B]"
      >
        {attempt<WAITING_ROUND_VIDEOS.length && <video
          ref={element}
          key={source}
          src={source}
          muted
          playsInline
          loop
          preload="auto"
          disablePictureInPicture
          onCanPlay={()=>{if(started.current||activeRef.current)play()}}
          onPlaying={()=>{setPlaying(true);setBlocked(false)}}
          onError={nextSource}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />}
        {active&&!playing&&<div className="absolute inset-0 bg-gradient-to-br from-[#102E24] via-[#235C41] to-[#090D0B]" aria-hidden="true"/>}
        {active&&<div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="px-6 py-4 rounded-full bg-[#090D0B]/60 backdrop-blur-md border border-white/25 shadow-2xl flex items-center gap-3">
            {[0,1,2].map(i=><motion.span key={i} className="w-3.5 h-3.5 rounded-full bg-[#C5E5A0]" animate={{y:[0,-10,0],opacity:[0.4,1,0.4]}} transition={{duration:1.08,repeat:Infinity,ease:'easeInOut',delay:i*0.18}}/>)}
          </div>
        </div>}
        {active&&blocked&&!failed&&<button type="button" onClick={play} className="absolute bottom-12 left-1/2 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#102E24]">Reproduzir vídeo</button>}
        {active&&failed&&<p className="absolute bottom-12 left-0 right-0 text-center text-xs text-white/80">Aguardando a próxima etapa.</p>}
      </div>,document.body
    );
  }
);
