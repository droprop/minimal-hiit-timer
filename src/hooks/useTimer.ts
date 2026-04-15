import { useState, useEffect, useRef, useCallback } from 'react';

export type Phase = 'setup' | 'prepare' | 'work' | 'rest' | 'done';

export interface TimerSettings {
  prepare: number;
  work: number;
  rest: number;
  sets: number;
}

export const useTimer = (
  settings: TimerSettings,
  onPhaseChange?: (newPhase: Phase) => void,
  playSound?: (type: string) => void
) => {
  const [phase, setPhase] = useState<Phase>('setup');
  const [currentSet, setCurrentSet] = useState(1);
  const [isRunning, setIsRunning] = useState(false);
  const [timeLeftMs, setTimeLeftMs] = useState(0);

  const endTimeRef = useRef<number | null>(null);
  const totalMsRef = useRef<number>(0);
  const lastBeepSecRef = useRef<number | null>(null);

  const playSoundRef = useRef(playSound);
  useEffect(() => {
    playSoundRef.current = playSound;
  }, [playSound]);

  const startNextPhase = useCallback((nextPhase: Phase, nextSet: number) => {
    let nextTimeSec = 0;
    if (nextPhase === 'prepare') nextTimeSec = settings.prepare;
    else if (nextPhase === 'work') nextTimeSec = settings.work;
    else if (nextPhase === 'rest') nextTimeSec = settings.rest;

    if (nextPhase === 'done') {
      setIsRunning(false);
      setPhase('done');
      setTimeLeftMs(0);
      return;
    }

    setPhase(nextPhase);
    setCurrentSet(nextSet);

    const totalMs = nextTimeSec * 1000;
    totalMsRef.current = totalMs;
    endTimeRef.current = Date.now() + totalMs;
    setTimeLeftMs(totalMs);
    lastBeepSecRef.current = null;
    
    if (onPhaseChange) onPhaseChange(nextPhase);
  }, [settings, onPhaseChange]);

  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    const tick = () => {
      if (!isRunning || phase === 'setup' || phase === 'done') return;

      const now = Date.now();
      const remain = Math.max(0, (endTimeRef.current || 0) - now);
      setTimeLeftMs(remain);

      const remainSec = Math.ceil(remain / 1000);

      // 3, 2, 1 Countdown Beeps
      if (remainSec <= 3 && remainSec > 0 && remainSec !== lastBeepSecRef.current) {
        if (playSoundRef.current) playSoundRef.current('countdown');
        lastBeepSecRef.current = remainSec;
      }

      // Phase Transition
      if (remain <= 0) {
        let nextPhase = phase;
        let nextSet = currentSet;

        if (phase === 'prepare') {
          nextPhase = 'work';
          if (playSoundRef.current) playSoundRef.current('work');
        } else if (phase === 'work') {
          if (currentSet >= settings.sets) {
            nextPhase = 'done';
            if (playSoundRef.current) playSoundRef.current('finish');
          } else {
            nextPhase = 'rest';
            if (playSoundRef.current) playSoundRef.current('rest');
          }
        } else if (phase === 'rest') {
          nextPhase = 'work';
          nextSet = currentSet + 1;
          if (playSoundRef.current) playSoundRef.current('work');
        }

        startNextPhase(nextPhase, nextSet);
      }
    };

    if (isRunning) {
      if (!endTimeRef.current) {
        endTimeRef.current = Date.now() + timeLeftMs;
      }
      intervalId = setInterval(tick, 30);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isRunning, phase, currentSet, settings, startNextPhase, timeLeftMs]);

  const start = () => {
    if (phase === 'setup' || phase === 'done') {
      startNextPhase('prepare', 1);
    } else {
      endTimeRef.current = Date.now() + timeLeftMs;
    }
    setIsRunning(true);
  };

  const pause = () => {
    setIsRunning(false);
    endTimeRef.current = null;
  };

  const reset = () => {
    setIsRunning(false);
    setPhase('setup');
    setTimeLeftMs(0);
    endTimeRef.current = null;
    lastBeepSecRef.current = null;
  };

  const displaySec = phase === 'done' ? 0 : Math.ceil(timeLeftMs / 1000);

  return {
    phase,
    timeLeftMs,
    displaySec,
    currentSet,
    isRunning,
    start,
    pause,
    reset,
    totalTimeMs: totalMsRef.current,
  };
};
