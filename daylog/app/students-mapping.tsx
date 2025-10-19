import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from "expo-router";
import { collection, getDocs } from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import FloatingHomeButton from '../components/ui/FloatingHomeButton';
import type { Student as BaseStudent } from '../lib/utils';
import { db } from '../utils/firebase';
import { analyzeStudentsDocumentMapping } from '../utils/firestore-utils';

type Student = BaseStudent & { documentId?: string };

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  backButton: {
    backgroundColor: '#fff',
    borderRadius: 24,
    paddingVertical: 8,
    paddingHorizontal: 14,
    minWidth: 64,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: 'rgba(0, 0, 0, 0.86)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4F46E5',
    marginBottom: 16,
    fontFamily: 'Poppins',
  },
  scrollContent: {
    padding: 20,
    paddingTop: 0,
  },
  statsContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    elevation: 4,
    shadowColor: 'rgba(0, 0, 0, 0.53)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
    fontFamily: 'Poppins',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statsLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontFamily: 'Roboto',
  },
  statsValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1F2937',
    fontFamily: 'Roboto',
  },
  studentCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 4,
    borderColor: '#E5E7EB',
    borderWidth: 1,
    shadowColor: 'rgba(0, 0, 0, 0.76)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
  },
  studentName: {
    fontWeight: 'bold',
    fontSize: 18,
    color: '#1F2937',
    marginBottom: 4,
    fontFamily: 'Poppins',
  },
  studentId: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: 'bold',
    marginBottom: 2,
    fontFamily: 'Roboto',
  },
  studentCourse: {
    color: '#6B7280',
    fontSize: 13,
    marginBottom: 2,
    fontWeight: 'bold',
    fontFamily: 'Roboto',
  },
  studentDepartment: {
    color: '#6B7280',
    fontSize: 13,
    marginBottom: 8,
    fontWeight: 'bold',
    fontFamily: 'Roboto',
  },
  documentId: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: 'bold',
    fontFamily: 'Roboto',
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  loading: { 
    fontSize: 18, 
    color: '#6B7280', 
    textAlign: 'center', 
    marginTop: 40 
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
  emptyStateSubtext: {
    color: '#6B7280',
    fontSize: 14,
    opacity: 0.7,
    fontFamily: 'Roboto',
  },
});

export default function StudentsMappingPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalStudents: 0,
    assignedStudents: 0,
    unassignedStudents: 0,
    totalBatches: 0,
  });
  const [batchFilter, setBatchFilter] = useState<string>('');
  const [batchOptions, setBatchOptions] = useState<string[]>([]);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    const fetchAndMapStudents = async () => {
      try {
        const netState = await NetInfo.fetch();
        if (!netState.isConnected) {
          const mappingStr = await AsyncStorage.getItem('studentsMapping');
          if (mappingStr) {
            const assignedStudents = JSON.parse(mappingStr);
            setStudents(assignedStudents);
            setStats({
              totalStudents: 0,
              assignedStudents: assignedStudents.length,
              unassignedStudents: 0,
              totalBatches: 0,
            });
            setBatchOptions(
              Array.from(
                new Set(
                  assignedStudents.flatMap((s: any) => s.assignedBatches)
                )
              )
            );
          } else {
            setStudents([]);
            setStats({
              totalStudents: 0,
              assignedStudents: 0,
              unassignedStudents: 0,
              totalBatches: 0,
            });
            setBatchOptions([]);
          }
          return;
        }
        console.log('Fetching students and volunteer batch assignments...');
        
        const volunteerBatchesData = await AsyncStorage.getItem('volunteerBatches');
        let volunteerBatchNumbers: string[] = [];
        
        if (volunteerBatchesData) {
          const volunteerBatches = JSON.parse(volunteerBatchesData);
          volunteerBatchNumbers = Object.keys(volunteerBatches);
          console.log('Volunteer batch numbers:', volunteerBatchNumbers);
        }
        
        const studentsSnapshot = await getDocs(collection(db, 'Students'));
        const allStudents = studentsSnapshot.docs.map(docSnap => {
          const data = docSnap.data();
          return {
            id: docSnap.id, 
            name: data['Name'] || '',
            course: data['Degree'] || '',
            department: data['Branch'] || '',
            documentId: docSnap.id,
            assignedBatches: [] as string[],
          } as Student & { documentId: string; assignedBatches: string[] };
        });

        console.log(`Total students fetched: ${allStudents.length}`);

        const batchesSnapshot = await getDocs(collection(db, 'Batchs'));
        const allBatches = batchesSnapshot.docs.map(docSnap => ({
          id: docSnap.id,
          data: docSnap.data(),
        }));

        const volunteerBatches = allBatches.filter(batch => 
          volunteerBatchNumbers.includes(batch.id)
        );

        console.log(`Total batches: ${allBatches.length}`);
        console.log(`Volunteer accessible batches: ${volunteerBatches.length}`);
        console.log('Volunteer batches:', volunteerBatches.map(b => b.id));

        const studentsWithBatches = allStudents.map(student => {
          const assignedBatches: string[] = [];
          
          volunteerBatches.forEach(batch => {
            const batchData = batch.data;
            let userIds: string[] = [];
            
            if (batchData.userIds && Array.isArray(batchData.userIds)) {
              userIds = batchData.userIds.map(id => String(id).trim());
            } else if (batchData.userIds && typeof batchData.userIds === 'string') {
              userIds = batchData.userIds.split(',').map(id => id.trim());
            } else {
              Object.keys(batchData).forEach(key => {
                if (key.toLowerCase().includes('user') || key.toLowerCase().includes('student') || key.toLowerCase().includes('id')) {
                  const value = batchData[key];
                  if (Array.isArray(value)) {
                    userIds = [...userIds, ...value.map(id => String(id).trim())];
                  } else if (typeof value === 'string') {
                    userIds.push(value.trim());
                  } else if (typeof value === 'number') {
                    userIds.push(String(value));
                  }
                }
              });
            }
            
            if (userIds.includes(student.documentId)) {
              assignedBatches.push(batch.id);
              console.log(`✅ Student "${student.name}" (${student.documentId}) assigned to batch ${batch.id}`);
            }
          });
          
          return {
            ...student,
            assignedBatches,
          };
        });

        const assignedStudents = studentsWithBatches.filter(student => student.assignedBatches.length > 0);
        const unassignedStudents = studentsWithBatches.filter(student => student.assignedBatches.length === 0);

        console.log(`Assigned students (volunteer batches): ${assignedStudents.length}`);
        console.log(`Unassigned students (volunteer batches): ${unassignedStudents.length}`);

        setStudents(assignedStudents);
        setStats({
          totalStudents: allStudents.length,
          assignedStudents: assignedStudents.length,
          unassignedStudents: unassignedStudents.length,
          totalBatches: volunteerBatches.length,
        });
        setBatchOptions(volunteerBatches.map(b => b.id));
        await AsyncStorage.setItem('studentsMapping', JSON.stringify(assignedStudents));

      } catch (error) {
        console.error('Error fetching students and batches:', error);
        Alert.alert('Error', 'Failed to fetch students and batch data.');
      } finally {
        setLoading(false);
      }
    };

    fetchAndMapStudents();
  }, []);

  let filteredStudents = batchFilter
    ? students.filter(student => Array.isArray(student.assignedBatches) && student.assignedBatches?.includes(batchFilter))
    : students;
  if (searchQuery.trim() !== '') {
    const q = searchQuery.trim().toLowerCase();
    filteredStudents = filteredStudents.filter(student =>
      student.name.toLowerCase().includes(q) ||
      student.id.toLowerCase().includes(q)
    );
  }

  const handleAnalyzeMapping = async () => {
    try {
      console.log('Running students mapping analysis...');
      const result = await analyzeStudentsDocumentMapping();
      if (result) {
        Alert.alert(
          'Batch Assignment Analysis Results',
          `Total Students: ${result.totalStudents}\n` +
          `Assigned: ${result.assignedStudents}\n` +
          `Unassigned: ${result.unassignedStudents}\n` +
          `Total Batches: ${result.totalBatches}\n` +
          `Assignment Rate: ${result.assignmentRate.toFixed(1)}%\n\n` +
          'Check console for detailed analysis.'
        );
      } else {
        Alert.alert('Analysis Failed', 'Check console for error details.');
      }
    } catch (error) {
      console.error('Error running analysis:', error);
      Alert.alert('Error', 'Failed to run analysis.');
    }
  };

  if (loading) return (
    <LinearGradient colors={["#F9FAFB", "#E0F2FF", "#D0E8FF"]} style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{
        backgroundColor: '#fff',
        borderRadius: 16,
        paddingVertical: 28,
        paddingHorizontal: 24,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 8,
        shadowColor: '#000',
        shadowOpacity: 0.10,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        minWidth: 260,
        maxWidth: 340,
      }}>
        <ActivityIndicator size="large" color="#6366F1" style={{ marginBottom: 22, opacity: 0.85 }} />
        <Text style={{
          fontSize: 18,
          color: '#1E293B',
          fontWeight: '600',
          fontFamily: 'Poppins',
          textAlign: 'center',
          letterSpacing: 0.1,
          marginTop: 0,
        }}>
          Loading students mapping, please wait...
        </Text>
      </View>
    </LinearGradient>
  );

  return (
    <LinearGradient
      colors={["#F9FAFB", "#E0F2FF", "#D0E8FF"]}
      style={styles.container}
    >
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.push("/")}>
          <Ionicons name="arrow-back" size={28} color="#1F3C88" />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.backButton, { backgroundColor: '#fff', marginLeft: 'auto', marginRight: 8 }]} onPress={() => setSearchModalVisible(true)}>
          <Ionicons name="search" size={24} color="#4F46E5" />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.backButton, { backgroundColor: '#fff' }]} onPress={() => setFilterModalVisible(true)}>
          <Ionicons name="filter" size={24} color="#4F46E5" />
        </TouchableOpacity>
      </View>
      <Modal
        visible={filterModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.2)' }} onPress={() => setFilterModalVisible(false)}>
          <View style={{ position: 'absolute', top: 80, right: 24, backgroundColor: '#fff', borderRadius: 12, padding: 16, elevation: 8, minWidth: 160 }}>
            <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 10, color: '#4F46E5' }}>Filter by Batch</Text>
            <TouchableOpacity onPress={() => { setBatchFilter(''); setFilterModalVisible(false); }} style={{ paddingVertical: 8 }}>
              <Text style={{ color: batchFilter === '' ? '#4F46E5' : '#1F2937', fontWeight: batchFilter === '' ? 'bold' : 'normal' }}>Show All</Text>
            </TouchableOpacity>
            {batchOptions.map(batchId => (
              <TouchableOpacity key={batchId} onPress={() => { setBatchFilter(batchId); setFilterModalVisible(false); }} style={{ paddingVertical: 8 }}>
                <Text style={{ color: batchFilter === batchId ? '#4F46E5' : '#1F2937', fontWeight: batchFilter === batchId ? 'bold' : 'normal' }}>{`Batch ${batchId}`}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>
      <Modal
        visible={searchModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSearchModalVisible(false)}
      >
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.2)' }} onPress={() => setSearchModalVisible(false)}>
          <View style={{ position: 'absolute', top: 80, left: 24, right: 24, backgroundColor: '#fff', borderRadius: 12, padding: 16, elevation: 8 }}>
            <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 10, color: '#4F46E5' }}>Search Students</Text>
            <TextInput
              placeholder="Enter name or roll number"
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={{ borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, padding: 10, marginBottom: 10, fontSize: 16 }}
              autoFocus
            />
            <TouchableOpacity onPress={() => setSearchModalVisible(false)} style={{ alignSelf: 'flex-end', marginTop: 4 }}>
              <Text style={{ color: '#4F46E5', fontWeight: 'bold', fontSize: 16 }}>Close</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
      <View style={{ position: 'absolute', top: 100, left: 0, right: 0, zIndex: 10, paddingHorizontal: 20 }}>
        <View style={[styles.statsContainer, scrolled && {
          borderBottomWidth: 2,
          borderBottomColor: '#A78BFA',
          borderWidth: 2,
          borderColor: '#A78BFA',
          shadowColor: '#A78BFA',
          shadowOpacity: 0.15,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 4 },
        }]}> 
          <Text style={styles.statsTitle}>Your Assignment Statistics</Text>
          <View style={styles.statsRow}>
            <Text style={styles.statsLabel}>Assigned:</Text>
            <Text style={[styles.statsValue, { color: '#10B981' }]}>{stats.assignedStudents}</Text>
          </View>
          <View style={styles.statsRow}>
            <Text style={styles.statsLabel}>Total Batches:</Text>
            <Text style={styles.statsValue}>{stats.totalBatches}</Text>
          </View>
        </View>
      </View>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.scrollContent, { paddingTop: 170 }]}
        onScroll={e => {
          setScrolled(e.nativeEvent.contentOffset.y > 10);
        }}
        scrollEventThrottle={16}
      >
        <Text style={styles.title}>Your Students Batch Assignment</Text>
        
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <Text style={[styles.statsTitle, { marginBottom: 0 }]}> 
            Students ({filteredStudents.length})
          </Text>
        </View>

        {filteredStudents.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No assigned students found</Text>
            <Text style={styles.emptyStateSubtext}>
              No students are assigned to any batches
            </Text>
          </View>
        ) : (
          filteredStudents.map((student, index) => (
            <View key={student.documentId || index} style={styles.studentCard}>
              <Text style={styles.studentName}>{student.name}</Text>
              <Text style={styles.studentId}>Roll Number: {student.id}</Text>
              <Text style={styles.studentCourse}>Course: {student.course}</Text>
              <Text style={styles.studentDepartment}>Department: {student.department}</Text>
              <View style={{ marginTop: 8 }}>
                
                {student.assignedBatches?.map((batchId, idx) => (
                  <Text key={idx} style={[styles.documentId, { marginTop: 2 }]}>
                    Batch {batchId}
                  </Text>
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
      <FloatingHomeButton />
    </LinearGradient>
  );
} 