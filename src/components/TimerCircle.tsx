import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Easing, Animated } from 'react-native';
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
  strokeWidth = 2, // Minimalist thin stroke
  progress,
  color,
}) => {
  const animatedProgress = useRef(new Animated.Value(progress)).current;

  useEffect(() => {
    // 完全に等速 (linear) で 1000ms かけて止まることなく滑らかに削られ続ける
    Animated.timing(animatedProgress, {
      toValue: progress,
      duration: 1000,
      easing: Easing.linear, 
      useNativeDriver: false,
    }).start();
  }, [progress, animatedProgress]);

  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = animatedProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0]
  });

  const center = radius + strokeWidth;
  const size = center * 2;

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${center}, ${center}`}>
          {/* Subtle background ring */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke="rgba(255,255,255,0.1)"
            strokeWidth={Math.max(1, strokeWidth * 0.3)}
            fill="transparent"
          />
          {/* Extremely smooth linear progress ring */}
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
