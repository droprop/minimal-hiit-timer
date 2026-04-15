import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface TimerCircleProps {
  radius?: number;
  strokeWidth?: number;
  progress: number; // 0 to 1
  color: string;
}

export const TimerCircle: React.FC<TimerCircleProps> = ({
  radius = 120,
  strokeWidth = 6, // Returned to a sleeker, sharper thickness
  progress,
  color,
}) => {
  const safeProgress = Math.max(0, Math.min(1, progress));
  const animatedProgress = useRef(new Animated.Value(safeProgress)).current;

  useEffect(() => {
    // 30ms間の超高速な補間アニメーションでExpoでも滑らか（ヌルヌル）に繋ぐ
    Animated.timing(animatedProgress, {
      toValue: safeProgress,
      duration: 35, // slightly higher than 30ms to prevent stop-start judder
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();
  }, [safeProgress, animatedProgress]);

  const center = radius + strokeWidth;
  const size = center * 2;
  const circumference = 2 * Math.PI * radius;
  
  const strokeDashoffset = animatedProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0]
  });

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${center}, ${center}`}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke="rgba(255,255,255,0.05)"
            strokeWidth={Math.max(1, strokeWidth * 0.3)}
            fill="transparent"
          />
          <AnimatedCircle
            cx={center}
            cy={center}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </G>
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
