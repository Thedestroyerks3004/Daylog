import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

export default function FloatingHomeButton({ position }: { position?: 'top-right' | 'bottom-left' }) {
  const router = useRouter();
  return (
    <View style={[
      styles.fabContainer,
      position === 'top-right' ? styles.topRight : position === 'bottom-left' ? styles.bottomLeft : styles.bottomRight
    ]} pointerEvents="box-none">
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={() => router.push('/')}
      >
        <Ionicons name="home" size={28} color="#4F46E5" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  fabContainer: {
    position: 'absolute',
    zIndex: 100,
    pointerEvents: 'box-none',
  },
  bottomRight: {
    bottom: 32,
    right: 24,
  },
  topRight: {
    top: 32,
    right: 24,
  },
  bottomLeft: {
    bottom: 32,
    left: 24,
  },
  fab: {
    backgroundColor: '#fff',
    borderRadius: 32,
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: 'rgba(0, 0, 0, 0.73)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 16,
  },
}); 