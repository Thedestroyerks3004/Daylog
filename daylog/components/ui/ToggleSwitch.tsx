import React from 'react';
import { Animated, StyleSheet, TouchableOpacity, View } from 'react-native';

export function ToggleSwitch({ value, onToggle }: { value: boolean; onToggle: () => void }) {
  const translateX = React.useRef(new Animated.Value(value ? 24 : 0)).current;
  React.useEffect(() => {
    Animated.timing(translateX, {
      toValue: value ? 24 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [value, translateX]);
  return (
    <TouchableOpacity
      style={[styles.switch, value ? styles.switchOn : styles.switchOff]}
      onPress={onToggle}
      activeOpacity={0.8}
    >
      <Animated.View style={[styles.thumb, { transform: [{ translateX }] }]}>
        <View style={styles.lineContainer}>
          <View style={styles.line} />
          <View style={styles.line} />
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  switch: {
    width: 48,
    height: 28,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 2,
    marginVertical: 4,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    borderWidth: 2,
    borderColor: 'rgba(193, 234, 236, 0.76)',
  },
  switchOn: {
    backgroundColor: '#5BBE8A',
  },
  switchOff: {
    backgroundColor: '#E2E8F0',
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lineContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: 8,
  },
  line: {
    width: 2,
    height: 8,
    backgroundColor: '#9CA3AF',
    borderRadius: 1,
    opacity: 0.6,
  },
}); 