import { useState, useEffect, useRef, useCallback } from 'react';

export type TimerPhase = 'IDLE' | 'WARM_UP' | 'WORK' | 'REST' | 'FINISHED';

export interface TimerSettings {
  warmUp: number;
  work: number;
  rest: number;
  sets: number;
}

export interface UseTimerReturn {
  phase: TimerPhase;
  timeLeft: number;
  currentSet: number;
  isRunning: boolean;
  start: () => void;
  pause: () => void;
  reset: () => void;
  totalTimeForPhase: number;
}

export const useTimer = (
  settings: TimerSettings,
  onPhaseChange?: (newPhase: TimerPhase) => void,
  onTick?: (timeLeft: number) => void
): UseTimerReturn => {
  const [phase, setPhase] = useState<TimerPhase>('IDLE');
  const [timeLeft, setTimeLeft] = useState<number>(settings.warmUp || settings.work);
  const [currentSet, setCurrentSet] = useState<number>(1);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  const targetEndTimeRef = useRef<number | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastTickRemainingRef = useRef<number | null>(null);

  const phaseRef = useRef(phase);
  const currentSetRef = useRef(currentSet);
  const settingsRef = useRef(settings);

  useEffect(() => {
    phaseRef.current = phase;
    currentSetRef.current = currentSet;
    settingsRef.current = settings;
  }, [phase, currentSet, settings]);

  const goToNextPhase = useCallback(() => {
    const p = phaseRef.current;
    const s = settingsRef.current;
    const cSet = currentSetRef.current;

    let nextPhase: TimerPhase = 'IDLE';
    let nextTime = 0;

    if (p === 'WARM_UP') {
      nextPhase = 'WORK';
      nextTime = s.work;
    } else if (p === 'WORK') {
      if (cSet >= s.sets) {
        nextPhase = 'FINISHED';
        nextTime = 0;
      } else {
        nextPhase = 'REST';
        nextTime = s.rest;
      }
    } else if (p === 'REST') {
      setCurrentSet(c => c + 1);
      nextPhase = 'WORK';
      nextTime = s.work;
    }

    setPhase(nextPhase);
    setTimeLeft(nextTime);
    if (onPhaseChange) onPhaseChange(nextPhase);

    if (nextPhase === 'FINISHED') {
      setIsRunning(false);
      targetEndTimeRef.current = null;
    } else {
      targetEndTimeRef.current = Date.now() + nextTime * 1000;
    }
  }, [onPhaseChange]);

  const tick = useCallback(() => {
    if (!targetEndTimeRef.current) return;
    const now = Date.now();
    const remaining = Math.ceil((targetEndTimeRef.current - now) / 1000);

    if (remaining <= 0) {
      goToNextPhase();
    } else {
      if (lastTickRemainingRef.current !== remaining) {
        lastTickRemainingRef.current = remaining;
        setTimeLeft(remaining);
        if (onTick) onTick(remaining);
      }
    }
  }, [goToNextPhase, onTick]);

  useEffect(() => {
    if (isRunning) {
      if (!targetEndTimeRef.current) {
        targetEndTimeRef.current = Date.now() + timeLeft * 1000;
      }
      intervalRef.current = setInterval(tick, 100);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
      targetEndTimeRef.current = null;
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, timeLeft, tick]);

  const start = () => {
    if (phase === 'IDLE' || phase === 'FINISHED') {
      const initialPhase = settings.warmUp > 0 ? 'WARM_UP' : 'WORK';
      setPhase(initialPhase);
      setCurrentSet(1);
      setTimeLeft(initialPhase === 'WARM_UP' ? settings.warmUp : settings.work);
      if (onPhaseChange) onPhaseChange(initialPhase);
    }
    setIsRunning(true);
  };

  const pause = () => {
    setIsRunning(false);
  };

  const reset = () => {
    setIsRunning(false);
    setPhase('IDLE');
    setCurrentSet(1);
    setTimeLeft(settings.warmUp > 0 ? settings.warmUp : settings.work);
    targetEndTimeRef.current = null;
    lastTickRemainingRef.current = null;
  };

  let totalTimeForPhase = 0;
  if (phase === 'WARM_UP') totalTimeForPhase = settings.warmUp;
  if (phase === 'WORK') totalTimeForPhase = settings.work;
  if (phase === 'REST') totalTimeForPhase = settings.rest;
  if (phase === 'IDLE') totalTimeForPhase = settings.warmUp > 0 ? settings.warmUp : settings.work;
  if (phase === 'FINISHED') totalTimeForPhase = 1;

  return {
    phase,
    timeLeft,
    currentSet,
    isRunning,
    start,
    pause,
    reset,
    totalTimeForPhase
  };
};
