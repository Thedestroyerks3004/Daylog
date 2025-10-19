import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from "expo-router";
import React from 'react';
import { ActivityIndicator, Alert, BackHandler, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAttendance } from "../lib/utils";
import { usePreventMultipleClicks } from '../utils/usePreventMultipleClicks';

export default function Absentees() {
  const router = useRouter();
  const { absentees, fromBatch, students: studentsParam, date, session } = useLocalSearchParams();
  const { batch1, setBatch1, batch2, setBatch2, batch3, setBatch3 } = useAttendance();
  const [loading, setLoading] = React.useState(false);

  const absenteesList = absentees ? JSON.parse(absentees as string) : [];
  const students = studentsParam ? JSON.parse(studentsParam as string) : [];

  const preventMultipleClicks = usePreventMultipleClicks(1500);

  const handleUpload = () => {
    preventMultipleClicks(async () => {
      try {
        setLoading(true);
        const absenteesDir = FileSystem.documentDirectory + 'absentees/';
        const dirInfo = await FileSystem.getInfoAsync(absenteesDir);
        if (!dirInfo.exists) {
          await FileSystem.makeDirectoryAsync(absenteesDir, { intermediates: true });
        }
        let batchNumber = fromBatch;
        if (typeof fromBatch === 'string' && fromBatch.startsWith('batch')) {
          batchNumber = fromBatch.replace('batch', '');
        }
        const dateString = typeof date === 'string' ? date : new Date().toISOString().split('T')[0];
        const sessionString = typeof session === 'string' ? session : 'FN';
        const fileName = `batch${batchNumber}_${dateString}_${sessionString}.json`;
        const fileUri = absenteesDir + fileName;
        const absenteesData = {
          absentees: absenteesList,
          totalStudents: students.length,
          totalAbsents: absenteesList.length,
          date: dateString,
          session: sessionString
        };
        await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(absenteesData, null, 2));
        setLoading(false);
        Alert.alert('Success', 'Absentees saved successfully!', [
          { text: 'OK', onPress: () => router.push('/') }
        ]);
      } catch (error) {
        setLoading(false);
        Alert.alert('Error', 'Failed to save absentees data.');
      }
    });
  };

  const testFileSystem = async () => {
    try {
      console.log('Testing FileSystem...');
      console.log('Document directory:', FileSystem.documentDirectory);
      
      const testFile = FileSystem.documentDirectory + 'test.txt';
      await FileSystem.writeAsStringAsync(testFile, 'Test content');
      console.log('Test file written successfully');
      
      const content = await FileSystem.readAsStringAsync(testFile);
      console.log('Test file content:', content);
      
      await FileSystem.deleteAsync(testFile);
      console.log('Test file deleted');
      
      Alert.alert('Test Success', 'FileSystem is working correctly!');
    } catch (e) {
      console.error('FileSystem test failed:', e);
      Alert.alert('Test Failed', `FileSystem test failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => true; 
      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [])
  );

  if (loading) return (
    <LinearGradient colors={["#F9FAFB", "#E0F2FF", "#D0E8FF"]} style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 32, alignItems: 'center', elevation: 8, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 20 }}>
        <ActivityIndicator size="large" color="#4F46E5" style={{ marginBottom: 18 }} />
        <Text style={{ fontSize: 22, color: '#1F2937', fontWeight: '700', fontFamily: 'Poppins', marginBottom: 8 }}>Loading absentees, please wait...</Text>
      </View>
    </LinearGradient>
  );

  return (
    <LinearGradient
      colors={["#F9FAFB", "#E0F2FF", "#D0E8FF"]}
      style={styles.container}
    >
      <View style={styles.topBar}>
        <Text style={[styles.topBarTitle, { textAlign: 'center', flex: 1, marginLeft: 24 }]}>Absentees List</Text>
        <View style={{ width: 64 }} />
      </View>
      <View style={styles.fabContainer}>
        <TouchableOpacity style={styles.fabButton} onPress={handleUpload} disabled={absenteesList.length === 0}>
          <Ionicons name="save-outline" size={32} color="#4F46E5" />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {absenteesList.map((student: any, idx: any) => (
          <View key={student.id || idx} style={[styles.studentBlock, { marginRight: (idx % 2 === 0) ? '4%' : 0 }]}> 
            <View className="info">
              <Text style={styles.name}>{student.name}</Text>
              <Text style={styles.id}>{student.id}</Text>
              {student.course && (
                <Text style={styles.course}>{student.course}</Text>
              )}
              {student.department && (
                <Text style={styles.department}>{student.department}</Text>
              )}
            </View>
          </View>
        ))}
        {absenteesList.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No absent students</Text>
          </View>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 40,
    marginHorizontal: 20,
    marginBottom: 16,
    zIndex: 10,
    height: 56,
  },
  topBarTitle: {
    color: '#4F46E5',
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Poppins',
  },
  scrollContent: {
    padding: 20,
    paddingTop: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  studentBlock: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 16,
    marginBottom: 20,
    marginRight: 0,
    marginLeft: 0,
    width: '48%',
    minWidth: 160,
    maxWidth: '48%',
    elevation: 4,
    borderColor: '#E5E7EB',
    borderWidth: 1,
    shadowColor: 'rgba(0, 0, 0, 0.68)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    flexDirection: 'column',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    position: 'relative',
  },
  info: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    width: '100%',
    marginBottom: 16,
  },
  name: {
    fontWeight: 'bold',
    fontSize: 18,
    color: '#1F2937',
    marginBottom: 4,
    fontFamily: 'Poppins',
  },
  id: {
    fontSize: 14,
    marginTop: 2,
    color: '#6B7280',
    fontWeight: 'bold',
    marginBottom: 2,
    fontFamily: 'Roboto',
  },
  course: {
    color: '#6B7280',
    fontSize: 13,
    marginBottom: 2,
    fontWeight: 'bold',
    fontFamily: 'Roboto',
  },
  department: {
    color: '#6B7280',
    fontSize: 13,
    marginBottom: 12,
    fontWeight: 'bold',
    fontFamily: 'Roboto',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: '#fff',
    borderRadius: 30,
    borderColor: '#E5E7EB',
    borderWidth: 2,
  },
  emptyStateText: {
    color: '#1F2937',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    fontFamily: 'Poppins',
  },
  fabContainer: {
    position: 'absolute',
    top: 48,
    right: 32,
    zIndex: 100,
  },
  fabButton: {
    backgroundColor: '#fff',
    borderRadius: 32,
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: 'rgba(0, 0, 0, 0.83)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 16,
  },
}); 