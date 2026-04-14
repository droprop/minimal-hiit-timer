import { StatusBar } from 'expo-status-bar';
import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, Dimensions } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { Play, Pause, Square, Volume2, VolumeX, Minus, Plus } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TimerCircle } from './src/components/TimerCircle';
import { useTimer, TimerPhase } from './src/hooks/useTimer';
import { useSound } from './src/hooks/useSound';

const { width } = Dimensions.get('window');

const CONFIG = {
  IDLE: { label: 'HIIT', color: '#FFFFFF' },
  WARM_UP: { label: 'READY', color: '#f59e0b' },
  WORK: { label: 'WORK', color: '#f43f5e' },
  REST: { label: 'REST', color: '#3b82f6' },
  FINISHED: { label: 'DONE', color: '#10b981' }
};

const MinimalInput = ({ label, value, onChange, min, max, step = 1 }: any) => (
  <View style={styles.inputContainer}>
    <Text style={styles.inputLabel}>{label}</Text>
    <View style={styles.inputControls}>
      <TouchableOpacity onPress={() => onChange(Math.max(min, value - step))} style={styles.iconBtn}>
        <Minus strokeWidth={2.5} size={24} color="rgba(255,255,255,0.6)" />
      </TouchableOpacity>
      <Text style={styles.inputValue}>{value}</Text>
      <TouchableOpacity onPress={() => onChange(Math.min(max, value + step))} style={styles.iconBtn}>
        <Plus strokeWidth={2.5} size={24} color="rgba(255,255,255,0.6)" />
      </TouchableOpacity>
    </View>
  </View>
);

export default function App() {
  useKeepAwake();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);

  const [settings, setSettings] = useState({
    warmUp: 5,
    work: 20,
    rest: 10,
    sets: 8
  });

  // Load saved settings
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const stored = await AsyncStorage.getItem('HIIT_SETTINGS');
        if (stored) {
          setSettings(JSON.parse(stored));
        }
      } catch (e) {
        console.warn('Failed to load settings', e);
      } finally {
        setIsLoaded(true);
      }
    };
    loadSettings();
  }, []);

  const { playSound } = useSound();

  const {
    phase,
    timeLeft,
    currentSet,
    isRunning,
    start,
    pause,
    reset,
    totalTimeForPhase
  } = useTimer(
    settings,
    (newPhase) => {
      if (!soundEnabled) return;
      if (newPhase === 'FINISHED') playSound('finish');
      else if (newPhase === 'WORK') playSound('work');
      else if (newPhase === 'REST') playSound('rest');
    },
    (remain) => {
      if (!soundEnabled) return;
      if (remain > 0 && remain <= 3) playSound('countdown');
    }
  );

  const current = CONFIG[phase];
  const progress = totalTimeForPhase > 0 ? (totalTimeForPhase - timeLeft) / totalTimeForPhase : 1;
  const isUrgent = (phase === 'WORK' || phase === 'REST') && timeLeft <= 3 && timeLeft > 0 && isRunning;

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
      console.warn('Failed to save setting', e);
    }
  };

  // Wait until AsyncStorage is parsed
  if (!isLoaded) return <View style={styles.container} />;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Text style={styles.topBarText}>HIIT TIMER</Text>
        <TouchableOpacity onPress={() => setSoundEnabled(!soundEnabled)}>
          {soundEnabled ? (
            <Volume2 strokeWidth={2} size={24} color="rgba(255,255,255,0.6)" />
          ) : (
            <VolumeX strokeWidth={2} size={24} color="rgba(255,255,255,0.6)" />
          )}
        </TouchableOpacity>
      </View>

      {phase === 'IDLE' || phase === 'FINISHED' ? (
        // --- Setup View ---
        <View style={styles.setupView}>
          <View style={styles.setupHeader}>
            <Text style={styles.setupTitle}>Configure</Text>
            <Text style={styles.setupSubtitle}>Set your intervals.</Text>
          </View>
          
          <View style={styles.inputsWrapper}>
            {/* Step=5 for Workout and Rest seconds */}
            <MinimalInput label="WORK (SEC)" value={settings.work} onChange={(v:number) => updateSetting('work', v)} min={5} max={300} step={5} />
            <MinimalInput label="REST (SEC)" value={settings.rest} onChange={(v:number) => updateSetting('rest', v)} min={5} max={300} step={5} />
            <MinimalInput label="ROUNDS" value={settings.sets} onChange={(v:number) => updateSetting('sets', v)} min={1} max={50} step={1} />
          </View>

          <TouchableOpacity style={styles.startButtonWrapper} onPress={start}>
            <View style={styles.startButton}>
              <Play size={20} color="#09090b" fill="#09090b" />
              <Text style={styles.startButtonText}>START SESSION</Text>
            </View>
          </TouchableOpacity>
        </View>
      ) : (
        // --- Timer View ---
        <View style={styles.timerView}>
          
          {phase !== 'FINISHED' && (
            <View style={styles.timerHeader}>
              <Text style={[styles.timerPhaseLabel, { color: current.color }]}>
                {current.label}
              </Text>
              <Text style={styles.timerRoundLabel}>
                ROUND <Text style={{color: '#fff'}}>{currentSet}</Text> / {settings.sets}
              </Text>
            </View>
          )}

          <View style={styles.circleWrapper}>
            {/* Much bolder progress ring -> strokeWidth 10 */}
            <TimerCircle 
              radius={width * 0.38} 
              strokeWidth={10} 
              progress={1 - progress} 
              color={current.color} 
            />
            
            {/* Massive Time Display */}
            <View style={styles.timeTextWrapper}>
              <Text style={[
                styles.timeText, 
                { color: current.color }, 
                isUrgent && { transform: [{scale: 1.1}] }
              ]}>
                {phase === 'FINISHED' ? '0' : formatTime(timeLeft)}
              </Text>
            </View>
          </View>

          {/* Controls */}
          <View style={styles.controls}>
            {phase !== 'FINISHED' && (
              <TouchableOpacity onPress={pause} style={styles.controlIconBtn}>
                {isRunning ? (
                  <Pause strokeWidth={2.5} size={48} color="#fff" />
                ) : (
                  <Play strokeWidth={2.5} size={48} color="#fff" />
                )}
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={reset} style={styles.controlIconBtn}>
              <Square strokeWidth={2.5} size={48} color="#fff" />
            </TouchableOpacity>
          </View>

        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090b',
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
    fontWeight: '800', // Made bold
    letterSpacing: 4,
    color: 'rgba(255,255,255,0.5)',
  },

  // Setup View
  setupView: {
    flex: 1,
    width: '100%',
    maxWidth: 400,
    justifyContent: 'center',
  },
  setupHeader: {
    marginBottom: 48,
  },
  setupTitle: {
    fontSize: 48,
    fontWeight: '400', // Increased from 200
    color: '#fff',
    letterSpacing: -1,
    marginBottom: 8,
  },
  setupSubtitle: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
    letterSpacing: 1,
    fontWeight: '500',
  },
  inputsWrapper: {
    marginBottom: 64,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.2)',
  },
  inputLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    letterSpacing: 2,
    fontWeight: '700', // Increased
  },
  inputControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  inputValue: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '600', // Increased from 300
    width: 65,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  iconBtn: {
    padding: 8,
  },
  startButtonWrapper: {
    width: '100%',
  },
  startButton: {
    backgroundColor: '#fff',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 12,
  },
  startButtonText: {
    color: '#09090b',
    fontSize: 15,
    fontWeight: '900', // Increased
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
    marginBottom: 48,
  },
  timerPhaseLabel: {
    fontSize: 20,
    letterSpacing: 4,
    fontWeight: '900', // Increased
    marginBottom: 8,
  },
  timerRoundLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    letterSpacing: 3,
    fontWeight: '700', // Increased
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
    fontSize: 120, // Huge Display
    fontWeight: '500', // Increased from 200
    fontVariant: ['tabular-nums'],
    letterSpacing: -4,
  },
  controls: {
    flexDirection: 'row',
    gap: 40,
    marginTop: 64,
  },
  controlIconBtn: {
    padding: 16,
  }
});
