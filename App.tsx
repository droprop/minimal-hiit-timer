import { StatusBar } from 'expo-status-bar';
import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, Dimensions } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { Play, Pause, Square, Volume2, VolumeX, Minus, Plus } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TimerCircle } from './src/components/TimerCircle';
import { useTimer, Phase } from './src/hooks/useTimer';
import { useSound } from './src/hooks/useSound';

const { width } = Dimensions.get('window');

const CONFIG = {
  setup: { label: 'HIIT TIMER', color: '#ffffff' },
  prepare: { label: 'GET READY', color: '#fbbf24' }, // Amber 400
  work: { label: 'WORK OUT', color: '#ec4899' },     // Pink 500
  rest: { label: 'REST', color: '#22d3ee' },         // Cyan 400
  done: { label: 'FINISHED!', color: '#34d399' }     // Emerald 400
};

const SoftInput = ({ label, value, onChange, min, max, step = 1 }: any) => (
  <View style={styles.inputContainer}>
    <Text style={styles.inputLabel}>{label}</Text>
    <View style={styles.inputControls}>
      <TouchableOpacity 
        onPress={() => onChange(Math.max(min, value - step))} 
        style={styles.softIconBtn}
      >
        <Minus strokeWidth={2} size={18} color="rgba(255,255,255,0.7)" />
      </TouchableOpacity>
      <Text style={styles.inputValue}>{value}</Text>
      <TouchableOpacity 
        onPress={() => onChange(Math.min(max, value + step))} 
        style={styles.softIconBtn}
      >
        <Plus strokeWidth={2} size={18} color="rgba(255,255,255,0.7)" />
      </TouchableOpacity>
    </View>
  </View>
);

export default function App() {
  useKeepAwake();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);

  const [settings, setSettings] = useState({
    prepare: 5,
    work: 20,
    rest: 10,
    sets: 8
  });

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const stored = await AsyncStorage.getItem('HIIT_SETTINGS');
        if (stored) {
          const parsed = JSON.parse(stored);
          setSettings({
            prepare: parsed.prepare ?? parsed.warmUp ?? 5,
            work: parsed.work ?? 20,
            rest: parsed.rest ?? 10,
            sets: parsed.sets ?? parsed.rounds ?? 8
          });
        }
      } catch (e) {
      } finally {
        setIsLoaded(true);
      }
    };
    loadSettings();
  }, []);

  const { playSound } = useSound();

  const handleSoundPlay = useCallback((type: string) => {
    if (soundEnabled) playSound(type as any);
  }, [soundEnabled, playSound]);

  const {
    phase,
    timeLeftMs,
    displaySec,
    currentSet,
    isRunning,
    start,
    pause,
    reset,
    totalTimeMs
  } = useTimer(
    settings,
    undefined,
    handleSoundPlay
  );

  const current = CONFIG[phase];
  
  // Realtime millisecond progress calculation
  const progress = (phase !== 'setup' && phase !== 'done' && totalTimeMs > 0) 
    ? timeLeftMs / totalTimeMs 
    : 1;

  const isUrgent = (phase === 'work' || phase === 'rest') && displaySec <= 3 && displaySec > 0 && isRunning;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}:${s.toString().padStart(2, '0')}` : s.toString();
  };

  const updateSetting = async (key: keyof typeof settings, val: number) => {
    const nextSettings = { ...settings, [key]: val };
    setSettings(nextSettings);
    try {
      await AsyncStorage.setItem('HIIT_SETTINGS', JSON.stringify(nextSettings));
    } catch (e) {
    }
  };

  if (!isLoaded) return <View style={styles.container} />;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Text style={styles.topBarText}>HIIT TIMER</Text>
        <TouchableOpacity onPress={() => setSoundEnabled(!soundEnabled)}>
          {soundEnabled ? (
            <Volume2 strokeWidth={2} size={20} color="rgba(255,255,255,0.4)" />
          ) : (
            <VolumeX strokeWidth={2} size={20} color="rgba(255,255,255,0.4)" />
          )}
        </TouchableOpacity>
      </View>

      {phase === 'setup' ? (
        // --- Setup View ---
        <View style={styles.setupView}>
          <View style={styles.setupHeader}>
            <Text style={styles.setupTitle}>Configure</Text>
            <Text style={styles.setupSubtitle}>Set your intervals.</Text>
          </View>
          
          <View style={styles.inputsWrapper}>
            <SoftInput label="WORK (SEC)" value={settings.work} onChange={(v:number) => updateSetting('work', v)} min={5} max={300} step={5} />
            <SoftInput label="REST (SEC)" value={settings.rest} onChange={(v:number) => updateSetting('rest', v)} min={5} max={300} step={5} />
            <SoftInput label="ROUNDS" value={settings.sets} onChange={(v:number) => updateSetting('sets', v)} min={1} max={50} step={1} />
          </View>

          <TouchableOpacity style={styles.startButtonWrapper} onPress={start} activeOpacity={0.8}>
            <View style={styles.startButton}>
              <Play size={18} color="#fff" fill="#fff" />
              <Text style={styles.startButtonText}>START SESSION</Text>
            </View>
          </TouchableOpacity>
        </View>
      ) : (
        // --- Timer View ---
        <View style={styles.timerView}>
          
          {phase === 'done' ? (
            <View style={styles.doneWrapper}>
              <Text style={styles.doneTitle}>WORKOUT COMPLETE!</Text>
              <Text style={styles.doneSubtitle}>Incredible job pushing your limits.</Text>
              
              <TouchableOpacity style={styles.newSessionBtn} onPress={reset} activeOpacity={0.8}>
                <Text style={styles.newSessionBtnText}>NEW SESSION</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.timerHeader}>
                <Text style={[styles.timerPhaseLabel, { color: current.color }]}>
                  {current.label}
                </Text>
                <View style={styles.roundBadge}>
                  <Text style={styles.roundBadgeText}>
                    ROUND <Text style={{color: '#fff', fontWeight: 'bold'}}>{currentSet}</Text> / {settings.sets}
                  </Text>
                </View>
              </View>

              <View style={styles.circleWrapper}>
                <TimerCircle 
                  radius={width * 0.38} 
                  strokeWidth={8}
                  progress={progress} 
                  color={current.color} 
                />
                
                <View style={styles.timeTextWrapper}>
                  <Text style={[
                    styles.timeText, 
                    { color: current.color }, 
                    isUrgent && { transform: [{scale: 1.1}] }
                  ]}>
                    {formatTime(displaySec)}
                  </Text>
                </View>
              </View>

              {/* Controls */}
              <View style={styles.controls}>
                <TouchableOpacity onPress={pause} style={[styles.controlIconBtn, isRunning ? styles.pauseBtn : styles.resumeBtn]} activeOpacity={0.8}>
                  {isRunning ? (
                    <Pause strokeWidth={2} size={28} color="#fff" fill="#fff" />
                  ) : (
                    <Play strokeWidth={2} size={28} color="#fff" fill="#fff" />
                  )}
                </TouchableOpacity>
                <TouchableOpacity onPress={reset} style={[styles.controlIconBtn, styles.stopBtn]} activeOpacity={0.8}>
                  <Square strokeWidth={2} size={28} color="#fff" fill="#fff" />
                </TouchableOpacity>
              </View>
            </>
          )}

        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a', // slate-900 equivalent
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 24,
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 40,
    zIndex: 10,
  },
  topBarText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 4,
    color: 'rgba(255,255,255,0.3)',
  },

  // Setup View
  setupView: {
    flex: 1,
    width: '100%',
    maxWidth: 400,
    justifyContent: 'center',
  },
  setupHeader: {
    marginBottom: 40,
    alignItems: 'center',
  },
  setupTitle: {
    fontSize: 38,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -1,
    marginBottom: 8,
  },
  setupSubtitle: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    fontWeight: '500',
  },
  inputsWrapper: {
    marginBottom: 40,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 10,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  inputLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    letterSpacing: 1.5,
    fontWeight: 'bold',
  },
  inputControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  inputValue: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '600',
    width: 50,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  softIconBtn: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
  },
  startButtonWrapper: {
    width: '100%',
    marginTop: 8,
  },
  startButton: {
    backgroundColor: '#6366f1', // indigo-500
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 10,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 2,
  },

  // Timer View
  timerView: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerHeader: {
    alignItems: 'center',
    marginBottom: 40,
  },
  timerPhaseLabel: {
    fontSize: 22,
    letterSpacing: 4,
    fontWeight: '800',
    marginBottom: 8,
  },
  roundBadge: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: 8,
  },
  roundBadgeText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    letterSpacing: 2,
    fontWeight: '700',
    textTransform: 'uppercase'
  },
  circleWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    aspectRatio: 1,
  },
  timeTextWrapper: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeText: {
    fontSize: 120, 
    fontWeight: '200',
    fontVariant: ['tabular-nums'],
    letterSpacing: -4,
  },
  controls: {
    flexDirection: 'row',
    gap: 24,
    marginTop: 64,
  },
  controlIconBtn: {
    padding: 20,
    borderRadius: 16,
  },
  pauseBtn: {
    backgroundColor: '#6366f1',
  },
  resumeBtn: {
    backgroundColor: '#6366f1',
  },
  stopBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  
  // Done View
  doneWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  doneTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#34d399',
    letterSpacing: -1,
    marginBottom: 16,
    textAlign: 'center',
  },
  doneSubtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 48,
    fontWeight: '500',
  },
  newSessionBtn: {
    backgroundColor: '#6366f1',
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 12,
  },
  newSessionBtnText: {
    color: '#fff',
    fontWeight: '800',
    letterSpacing: 2,
  }
});
