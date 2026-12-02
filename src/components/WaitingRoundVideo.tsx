import React, { useEffect, useMemo, useRef, useState } from 'react';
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

interface WaitingRoundVideoProps {
  /** Unique key per waiting moment so each wait picks a fresh non-repeating random video */
  roundKey: string;
  /** Optional subtle action button (used only on host screen, e.g. skip) */
  hostAction?: React.ReactNode;
}

export const WaitingRoundVideo: React.FC<WaitingRoundVideoProps> = ({
  roundKey,
  hostAction,
}) => {
  const videoSrc = useMemo(() => {
    const idx = pickRandomNonRepeatingVideoIndex(roundKey);
    return WAITING_ROUND_VIDEOS[idx];
  }, [roundKey]);

  const [attempt,setAttempt]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [blocked,setBlocked]=useState(false);
  const ref=useRef<HTMLVideoElement>(null);
  const current=WAITING_ROUND_VIDEOS[(WAITING_ROUND_VIDEOS.indexOf(videoSrc)+attempt)%WAITING_ROUND_VIDEOS.length];
  useEffect(()=>{setAttempt(0);setPlaying(false);setBlocked(false)},[roundKey]);
  useEffect(()=>{
    const v=ref.current;if(!v||attempt>=WAITING_ROUND_VIDEOS.length)return;
    setPlaying(false);setBlocked(false);v.muted=true;v.defaultMuted=true;v.playsInline=true;
    const play=()=>{void v.play().catch(()=>setBlocked(true))};
    play();
    v.addEventListener('canplay',play,{once:true});
    return ()=>{v.removeEventListener('canplay',play);v.pause()};
  },[current,attempt]);
  const retry=()=>{if(ref.current){ref.current.muted=true;void ref.current.play().then(()=>setBlocked(false)).catch(()=>setBlocked(true))}};
  return createPortal(
    <motion.div
      role="status"
      aria-label="Aguardando"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[100] bg-[#090D0B] overflow-hidden"
    >
      {attempt<WAITING_ROUND_VIDEOS.length && <video
        ref={ref}
        key={current}
        src={current}
        onPlaying={()=>{setPlaying(true);setBlocked(false)}}
        onError={()=>{setPlaying(false);setAttempt(n=>n+1)}}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className="w-full h-full object-cover object-center pointer-events-none select-none"
      />}
      {!playing && <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-[#102E24] via-[#235C41] to-[#090D0B]"/>}
      {blocked && attempt<WAITING_ROUND_VIDEOS.length && <button type="button" onClick={retry} className="absolute z-20 bottom-20 left-1/2 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#102E24]">Reproduzir vídeo</button>}

      {/* Subtle atmospheric vignette for contrast across sky, snow, and forest frames */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-radial from-black/35 via-black/10 to-black/30 pointer-events-none"
      />

      {/* Centered 3 animated dots — unmistakable waiting pulse with zero waiting text */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="px-6 py-4 rounded-full bg-[#090D0B]/60 backdrop-blur-md border border-white/25 shadow-2xl flex items-center gap-3">
          {[0, 1, 2].map((dotIdx) => (
            <motion.span
              key={dotIdx}
              className="w-3.5 h-3.5 rounded-full bg-[#C5E5A0] shadow-[0_0_12px_rgba(197,229,160,0.85)]"
              animate={{
                y: [0, -10, 0],
                scale: [0.82, 1.24, 0.82],
                opacity: [0.4, 1, 0.4],
              }}
              transition={{
                duration: 1.08,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: dotIdx * 0.18,
              }}
            />
          ))}
        </div>
      </div>

      {hostAction && (
        <div className="absolute bottom-8 left-0 right-0 flex justify-center z-10 px-4">
          {hostAction}
        </div>
      )}
    </motion.div>, document.body
  );
};
