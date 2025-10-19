import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

export default function BatchesPage() {
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBatches = async () => {
      const batchesStr = await AsyncStorage.getItem('batches');
      let allBatches = [];
      if (batchesStr) {
        allBatches = JSON.parse(batchesStr);
      }
      setBatches(allBatches);
      setLoading(false);
    };
    fetchBatches();
  }, []);

  if (loading) return <Text style={styles.loading}>Loading...</Text>;

  return (
    <View style={styles.scrollContainer}>
      <ScrollView 
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={true}
        indicatorStyle="default"
        persistentScrollbar={true}
      >
        <Text style={styles.title}>Your Batches</Text>
        {batches.length === 0 ? (
          <Text style={styles.noBatches}>No batches assigned to you</Text>
        ) : (
          batches.map(batch => (
            <View key={batch.id} style={styles.batchBlock}>
              <Text style={styles.batchName}>Batch {batch.id}</Text>
              {Object.entries(batch).map(([key, value]) => (
                key !== 'id' && (
                  <Text key={key} style={styles.batchDetail}>
                    {key}: {String(value)}
                  </Text>
                )
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: { 
    padding: 24, 
    alignItems: 'center',
    minHeight: '100%',
  },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 24, color: '#4F46E5' },
  batchBlock: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, width: '100%', maxWidth: 400, elevation: 2 },
  batchName: { fontSize: 20, fontWeight: 'bold', color: '#1E3A8A', marginBottom: 8 },
  batchDetail: { fontSize: 16, color: '#1F2937', marginBottom: 2 },
  loading: { fontSize: 18, color: '#6B7280', textAlign: 'center', marginTop: 40 },
  noBatches: { fontSize: 18, color: '#6B7280', textAlign: 'center', marginTop: 40 },
}); 