import { useEffect, useState } from 'react';
import { Audio } from 'expo-av';

export type SoundType = 'countdown' | 'work' | 'rest' | 'finish';

export const useSound = () => {
  const [sounds, setSounds] = useState<Record<SoundType, Audio.Sound | null>>({ 
    countdown: null, 
    work: null, 
    rest: null, 
    finish: null 
  });

  useEffect(() => {
    let countdownSound: Audio.Sound;
    let workSound: Audio.Sound;
    let restSound: Audio.Sound;
    let finishSound: Audio.Sound;

    async function loadSounds() {
      try {
        const { sound: c } = await Audio.Sound.createAsync(require('../../assets/countdown3.wav'));
        const { sound: w } = await Audio.Sound.createAsync(require('../../assets/work3.wav'));
        const { sound: r } = await Audio.Sound.createAsync(require('../../assets/rest3.wav'));
        const { sound: f } = await Audio.Sound.createAsync(require('../../assets/finish3.wav'));
        countdownSound = c;
        workSound = w;
        restSound = r;
        finishSound = f;
        setSounds({ countdown: c, work: w, rest: r, finish: f });
      } catch (e) {
        console.warn('Failed to load sounds', e);
      }
    }
    
    Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
      shouldDuckAndroid: true,
    });

    loadSounds();

    return () => {
      if (countdownSound) countdownSound.unloadAsync();
      if (workSound) workSound.unloadAsync();
      if (restSound) restSound.unloadAsync();
      if (finishSound) finishSound.unloadAsync();
    };
  }, []);

  const playSound = async (type: SoundType) => {
    const sound = sounds[type];
    if (sound) {
      try {
        await sound.replayAsync();
      } catch (e) {
        console.warn('Playback failed', e);
      }
    }
  };

  return { playSound };
};
