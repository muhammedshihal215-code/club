import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';
import { ASSETS } from '../data/seedData';
import { DragonParticles, DragonSilhouetteSVG, SafeImage } from './ClubVisuals';
import { soundEngine } from '../lib/audio';

interface CinematicIntroProps {
  onComplete: () => void;
}

export function CinematicIntro({ onComplete }: CinematicIntroProps) {
  const [stage, setStage] = useState(0);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setStage(1), 650); // smoke + embers
    const t2 = window.setTimeout(() => setStage(2), 1600); // dragon silhouette
    const t3 = window.setTimeout(() => setStage(3), 2650); // stadium appears
    const t4 = window.setTimeout(() => {
      setStage(4); // crest reveal
      soundEngine.playCrestReveal();
    }, 3650);
    const t5 = window.setTimeout(() => setStage(5), 4550); // BORN IN FIRE
    const t6 = window.setTimeout(() => onComplete(), 5800);

    return () => {
      [t1, t2, t3, t4, t5, t6].forEach(clearTimeout);
    };
  }, [onComplete]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.setEnabled(next);
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } }}
      className="fixed inset-0 z-50 bg-[#030305] overflow-hidden flex items-center justify-center"
      role="dialog"
      aria-label="NEXORA FC Cinematic Intro"
    >
      {/* Top-right controls */}
      <div className="absolute top-6 right-6 z-40 flex items-center gap-3">
        <button
          onClick={toggleSound}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#c8cdd6] bg-white/5 hover:bg-white/10 border border-white/15 rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
        >
          {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{soundOn ? 'Audio On' : 'Audio Off'}</span>
        </button>
        <button
          onClick={onComplete}
          className="px-4 py-2 text-xs font-semibold tracking-wider uppercase text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Skip Intro
        </button>
      </div>

      {/* Stage 1: Atmospheric Smoke Glow */}
      <motion.div
        animate={{ opacity: stage >= 1 ? 0.85 : 0 }}
        transition={{ duration: 1.4 }}
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 30% 60%, rgba(217,30,54,0.22) 0%, transparent 50%), radial-gradient(circle at 72% 45%, rgba(124,58,237,0.24) 0%, transparent 52%), radial-gradient(circle at 50% 85%, rgba(200,205,214,0.08) 0%, transparent 40%)',
        }}
      />

      {/* Stage 1+: Floating Red & Purple Particles */}
      {stage >= 1 && (
        <DragonParticles density={56} className="absolute inset-0 w-full h-full z-10" />
      )}

      {/* Stage 3: Cinematic Stadium Background */}
      <motion.div
        animate={{
          opacity: stage >= 3 ? (stage >= 4 ? 0.42 : 0.65) : 0,
          scale: stage >= 3 ? 1 : 1.08,
        }}
        transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0 z-0"
      >
        <SafeImage
          src={ASSETS.introStadium}
          alt="NEXORA DOME night reveal"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#030305] via-[#030305]/45 to-[#030305]/70" />
      </motion.div>

      {/* Center Stage */}
      <div className="relative z-20 flex flex-col items-center justify-center px-6 text-center max-w-2xl">
        {/* Stage 2: Giant Fire Dragon Silhouette */}
        <AnimatePresence>
          {stage >= 2 && stage < 4 && (
            <motion.div
              key="dragon"
              initial={{ opacity: 0, scale: 0.78 }}
              animate={{ opacity: 1, scale: 1.02 }}
              exit={{ opacity: 0, scale: 1.18 }}
              transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
              className="w-[320px] sm:w-[460px] md:w-[560px]"
            >
              <DragonSilhouetteSVG className="w-full h-auto drop-shadow-[0_0_40px_rgba(217,30,54,0.45)]" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stage 4: Crest Reveal */}
        <AnimatePresence>
          {stage >= 4 && (
            <motion.div
              key="crest"
              initial={{ opacity: 0, scale: 0.8, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center"
            >
              <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full overflow-hidden border border-white/15 bg-black shadow-[0_0_70px_rgba(217,30,54,0.35)] mb-7">
                <SafeImage
                  src={ASSETS.crest}
                  alt="NEXORA FC Crest"
                  className="w-full h-full object-cover"
                />
              </div>

              <p className="text-xs sm:text-sm tracking-[0.28em] text-[#c8cdd6] uppercase font-medium mb-3">
                NEXORA FC · Spain
              </p>

              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: stage >= 5 ? 1 : 0.15, y: stage >= 5 ? 0 : 12 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-5xl sm:text-7xl font-bold tracking-tight text-white"
              >
                Born in Fire
              </motion.h1>

              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: stage >= 5 ? 1 : 0 }}
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                className="mt-5 h-[2px] w-40 bg-gradient-to-r from-transparent via-[#d91e36] to-[#7c3aed]"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Subtle bottom progress line */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-48 h-[2px] bg-white/10 overflow-hidden z-30">
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 5.6, ease: 'linear' }}
          style={{ transformOrigin: '0% 50%' }}
          className="h-full w-full bg-gradient-to-r from-[#d91e36] via-[#ef2e48] to-[#7c3aed]"
        />
      </div>
    </motion.div>
  );
}
