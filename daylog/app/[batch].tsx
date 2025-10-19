import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import FloatingHomeButton from '../components/ui/FloatingHomeButton';
import { ToggleSwitch } from '../components/ui/ToggleSwitch';
import type { Student } from '../lib/utils';
import { testBatchStudentMapping } from '../utils/firestore-utils';
import { usePreventMultipleClicks } from '../utils/usePreventMultipleClicks';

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
  doneButton: {
    backgroundColor: '#4F46E5',
    borderRadius: 24,
    paddingVertical: 8,
    paddingHorizontal: 20,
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
  doneButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
    fontFamily: 'Poppins',
  },
  batchDetailsBlock: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    width: '100%',
    elevation: 4,
    shadowColor: 'rgba(0, 0, 0, 0.86)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  batchDetailsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4F46E5',
    marginBottom: 6,
    fontFamily: 'Poppins',
  },
  batchDetailsText: {
    fontSize: 15,
    color: '#6B7280',
    opacity: 0.9,
    fontFamily: 'Roboto',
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
  emptyStateSubtext: {
    color: '#6B7280',
    fontSize: 14,
    opacity: 0.7,
    fontFamily: 'Roboto',
  },
  switchContainer: {
    width: '100%',
    alignItems: 'flex-start',
    marginTop: 'auto',
  },
  loading: { 
    fontSize: 18, 
    color: '#6B7280', 
    textAlign: 'center', 
    marginTop: 40 
  },
});

export default function BatchPage() {
  const { batch } = useLocalSearchParams();
  const [batchData, setBatchData] = useState<any>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const router = useRouter();
  const preventMultipleClicks = usePreventMultipleClicks(1500);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedSession, setSelectedSession] = useState('FN');
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    if (batch) {
      const fetchBatchAndStudents = async () => {
        const volunteerBatchesData = await AsyncStorage.getItem('volunteerBatches');
        if (volunteerBatchesData) {
          const volunteerBatches = JSON.parse(volunteerBatchesData);
          const volunteerBatchNumbers = Object.keys(volunteerBatches);
          if (!volunteerBatchNumbers.includes(String(batch))) {
            Alert.alert('Access Denied', 'You do not have access to this batch.', [
              { text: 'OK', onPress: () => router.back() }
            ]);
            return;
          }
          setHasAccess(true);
        }
        const batchesStr = await AsyncStorage.getItem('batches');
        let batchData = null;
        if (batchesStr) {
          const batches = JSON.parse(batchesStr);
          const found = batches.find((b: any) => b.id === String(batch));
          if (found) batchData = found;
        }
        setBatchData(batchData);

        const mappingStr = await AsyncStorage.getItem('studentsMapping');
        let batchStudents: Student[] = [];
        if (mappingStr) {
          const mapping = JSON.parse(mappingStr);
          batchStudents = mapping.filter((student: any) =>
            Array.isArray(student.assignedBatches) && student.assignedBatches.includes(String(batch))
          );
        }
        const studentsWithAttendance = batchStudents.map(student => ({
          ...student,
          present: true
        }));
        setStudents(studentsWithAttendance);
        setLoading(false);
      };
      fetchBatchAndStudents();
    }
  }, [batch, router]);

  const handleTogglePresent = (studentId: string) => {
    setStudents((prev) =>
      prev.map((student) => {
        if (student.id !== studentId) return student;
        if (student.present === undefined) return { ...student, present: false };
        if (student.present === false) return { ...student, present: undefined };
        return student;
      })
    );
  };

  const handleDone = () => {
    const absentees = students.filter(student => student.present === false);
    router.push({
      pathname: '/absentees',
      params: {
        absentees: JSON.stringify(absentees),
        fromBatch: `batch${batch}`,
        students: JSON.stringify(students),
        date: selectedDate.toISOString().split('T')[0],
        session: selectedSession
      }
    });
  };

  const handleTestMapping = async () => {
    if (batch) {
      console.log('Testing mapping...');
      const result = await testBatchStudentMapping(String(batch));
      if (result) {
        Alert.alert(
          'Mapping Test Results',
          `Batch: ${batch}\nTotal Students: ${result.totalStudents}\nMapped Students: ${result.mappedStudents}\n\nCheck console for details.`
        );
      } else {
        Alert.alert('Test Failed', 'Check console for error details.');
      }
    }
  };

  // Add session label helper
  const getSessionLabel = () => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Forenoon' : 'Afternoon';
  };

  // Filter students by roll number (id) or name
  const filteredStudents = students.filter(student =>
    student.id.toLowerCase().includes(searchText.toLowerCase()) ||
    (student.name && student.name.toLowerCase().includes(searchText.toLowerCase()))
  );

  if (loading) return (
    <LinearGradient colors={["#F9FAFB", "#E0F2FF", "#D0E8FF"]} style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 32, alignItems: 'center', elevation: 8, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 20 }}>
        <ActivityIndicator size="large" color="#4F46E5" style={{ marginBottom: 18 }} />
        <Text style={{ fontSize: 22, color: '#1F2937', fontWeight: '700', fontFamily: 'Poppins', marginBottom: 8 }}>Loading...</Text>
        <Text style={{ fontSize: 14, color: '#6B7280', fontFamily: 'Roboto', textAlign: 'center' }}>Fetching batch and students data. Please wait.</Text>
      </View>
    </LinearGradient>
  );
  if (!hasAccess) return <Text style={styles.loading}>Checking access...</Text>;
  if (!batchData) return <Text style={styles.loading}>Batch not found.</Text>;

  return (
    <LinearGradient
      colors={["#F9FAFB", "#E0F2FF", "#D0E8FF"]}
      style={styles.container}
    >
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.push("/")}>
          <Ionicons name="arrow-back" size={28} color="#1F2937" />
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity style={styles.doneButton} onPress={handleDone}>
            <Text style={styles.doneButtonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
      {/* Date and Session Pickers */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 20, marginBottom: 10 }}>
        <TouchableOpacity onPress={() => setShowDatePicker(true)} style={{ padding: 10, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB' }}>
          <Text style={{ color: '#1F2937', fontWeight: 'bold' }}>Date: {selectedDate.toISOString().split('T')[0]}</Text>
        </TouchableOpacity>
        <View style={{ width: 16 }} />
        <View style={{ backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', paddingHorizontal: 10 }}>
          <Picker
            selectedValue={selectedSession}
            style={{ height: 40, width: 120 }}
            onValueChange={(itemValue) => setSelectedSession(itemValue)}
            dropdownIconColor="#4F46E5"
          >
            <Picker.Item label="FN" value="FN" />
            <Picker.Item label="AN" value="AN" />
          </Picker>
        </View>
      </View>
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={(event: any, date?: Date) => {
            setShowDatePicker(false);
            if (date) setSelectedDate(date);
          }}
        />
      )}
      {/* Search Bar */}
      <View style={{ marginHorizontal: 20, marginBottom: 10 }}>
        <TextInput
          placeholder="Search by Roll Number or Name"
          value={searchText}
          onChangeText={setSearchText}
          style={{ backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', paddingHorizontal: 12, paddingVertical: 8, fontSize: 16 }}
        />
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.batchDetailsBlock}>
          <Text style={styles.batchDetailsTitle}>Batch {batch} Details</Text>
          <Text style={styles.batchDetailsText}>Tap Present/Absent for each student</Text>
          <Text style={{ color: '#1F2937', fontWeight: 'bold', fontSize: 18, marginTop: 8, fontFamily: 'Poppins' }}>{getSessionLabel()}</Text>
          {batchData.venue && (
            <Text style={[styles.batchDetailsText, { marginTop: 4 }]}>Venue: {batchData.venue}</Text>
          )}
          {batchData.time && (
            <Text style={[styles.batchDetailsText, { marginTop: 2 }]}>Time: {batchData.time}</Text>
          )}
          <Text style={[styles.batchDetailsText, { marginTop: 8, color: '#10B981', fontWeight: 'bold' }]}>
            Students: {students.length}
          </Text>
        </View>
        {filteredStudents.map((student, idx) => {
          const isAbsent = student.present === false;
          return (
            <View
              key={student.id}
              style={[styles.studentBlock, { marginRight: (idx % 2 === 0) ? '4%' : 0 }, isAbsent && { backgroundColor: '#F3F4F6', opacity: 0.7, borderColor: '#E5E7EB' }]}
            >
              <View style={styles.info}>
                <Text style={[styles.name, isAbsent && { color: '#9CA3AF' }]}>{student.name}</Text>
                <Text style={[styles.id, isAbsent && { color: '#9CA3AF' }]}>{student.id}</Text>
                <Text style={[styles.course, isAbsent && { color: '#9CA3AF' }]}>{student.course}</Text>
                <Text style={[styles.department, isAbsent && { color: '#9CA3AF' }]}>{student.department}</Text>
              </View>
              <View style={styles.switchContainer}>
                <ToggleSwitch
                  value={!!student.present}
                  onToggle={() => setStudents(prev => prev.map(s => s.id === student.id ? { ...s, present: !s.present } : s))}
                />
              </View>
            </View>
          );
        })}
        {students.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No students found for this batch</Text>
            <Text style={styles.emptyStateSubtext}>Check if the batch has assigned students</Text>
            {batchData && (
              <Text style={[styles.emptyStateSubtext, { marginTop: 8, fontSize: 12 }]}>
                Batch data: {JSON.stringify(batchData, null, 2)}
              </Text>
            )}
          </View>
        )}
      </ScrollView>
      <FloatingHomeButton />
    </LinearGradient>
  );
} 