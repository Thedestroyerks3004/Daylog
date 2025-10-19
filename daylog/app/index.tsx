import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import React, { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    TouchableOpacityProps,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from '../utils/firebase';
import { usePreventMultipleClicks } from '../utils/usePreventMultipleClicks';

interface AnimatedButtonProps extends TouchableOpacityProps {
  style?: any;
  children: React.ReactNode;
}

function AnimatedButton({ children, style, ...props }: AnimatedButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <TouchableOpacity
        activeOpacity={0.8}
        {...props}
        onPressIn={() => Animated.spring(scale, { toValue: 0.95, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start()}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
}

const COLORS = {
  background: '#F9FAFB',
  card: '#FFFFFF',
  primaryText: '#1F2937',
  secondaryText: '#6B7280',
  accent: '#1E3A8A',
  accentHover: '#172B63',
  border: '#E5E7EB',
  muted: '#F3F4F6',
};

const STUDENTS_MAPPING_FILE = FileSystem.documentDirectory + 'students-mapping.json';

async function mapAndSaveStudents() {
  const volunteerBatchesStr = await AsyncStorage.getItem('volunteerBatches');
  if (!volunteerBatchesStr) throw new Error('No volunteer batches found');
  const batches = JSON.parse(volunteerBatchesStr);
  const batchIds = Object.keys(batches);
  const batchDocs: any[] = [];
  for (const batchId of batchIds) {
    const docRef = doc(db, 'Batchs', batchId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      batchDocs.push({ id: docSnap.id, ...docSnap.data() });
    }
  }
  let allUserIds: any[] = [];
  batchDocs.forEach((batch) => {
    let userIds: any[] = [];
    if (batch.userIds && Array.isArray(batch.userIds)) {
      userIds = batch.userIds.map((id: any) => String(id).trim());
    } else if (batch.userIds && typeof batch.userIds === 'string') {
      userIds = batch.userIds.split(',').map((id: string) => id.trim());
    } else {
      Object.keys(batch).forEach((key) => {
        if (key.toLowerCase().includes('user') || key.toLowerCase().includes('student') || key.toLowerCase().includes('id')) {
          const value = batch[key];
          if (Array.isArray(value)) {
            userIds = [...userIds, ...value.map((id: any) => String(id).trim())];
          } else if (typeof value === 'string') {
            userIds.push(value.trim());
          } else if (typeof value === 'number') {
            userIds.push(String(value));
          }
        }
      });
    }
    allUserIds = [...allUserIds, ...userIds];
  });
  allUserIds = Array.from(new Set(allUserIds));
  const studentsSnapshot = await getDocs(collection(db, 'Students'));
  const matchedStudents = studentsSnapshot.docs
    .filter((docSnap) => allUserIds.includes(docSnap.id))
    .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
  const studentsMapping = matchedStudents.map((student) => {
    const assignedBatches = batchDocs.filter((batch) => {
      let userIds: any[] = [];
      if (batch.userIds && Array.isArray(batch.userIds)) {
        userIds = batch.userIds.map((id: any) => String(id).trim());
      } else if (batch.userIds && typeof batch.userIds === 'string') {
        userIds = batch.userIds.split(',').map((id: string) => id.trim());
      } else {
        Object.keys(batch).forEach((key) => {
          if (key.toLowerCase().includes('user') || key.toLowerCase().includes('student') || key.toLowerCase().includes('id')) {
            const value = batch[key];
            if (Array.isArray(value)) {
              userIds = [...userIds, ...value.map((id: any) => String(id).trim())];
            } else if (typeof value === 'string') {
              userIds.push(value.trim());
            } else if (typeof value === 'number') {
              userIds.push(String(value));
            }
          }
        });
      }
      return userIds.includes(student.id);
    }).map((batch) => batch.id);
    return {
      ...student,
      assignedBatches,
    };
  });
  await FileSystem.writeAsStringAsync(STUDENTS_MAPPING_FILE, JSON.stringify(studentsMapping));
}

async function fetchStudentsDetails(router: any) {
  try {
    const fileInfo = await FileSystem.getInfoAsync(STUDENTS_MAPPING_FILE);
    if (fileInfo.exists) {
      router.push('/students-mapping');
      return;
    }
    await mapAndSaveStudents();
    router.push('/students-mapping');
  } catch (e) {
    Alert.alert('Error', 'Failed to fetch students details.');
  }
}

export default function Home() {
  const router = useRouter();
  const getGreeting = () => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Good morning,' : 'Good afternoon,';
  };

  const [currentTime, setCurrentTime] = useState(() => {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  });

  const [currentDate, setCurrentDate] = useState(() => {
    const now = new Date();
    return now.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  });

  const [volunteerName, setVolunteerName] = useState('');
  const [volunteerBatch, setVolunteerBatch] = useState('');
  const [volunteerBatches, setVolunteerBatches] = useState<Record<string, any>>({});
  const preventMultipleClicks = usePreventMultipleClicks(1500);
  const [studentsDetailsFetched, setStudentsDetailsFetched] = useState(false);
  const [attendanceFileExists, setAttendanceFileExists] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setCurrentDate(now.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    (async () => {
      const name = await AsyncStorage.getItem('volunteerName');
      const batch = await AsyncStorage.getItem('volunteerBatch');
      if (name) setVolunteerName(name);
      if (batch) setVolunteerBatch(batch);
      const batchesStr = await AsyncStorage.getItem('volunteerBatches');
      if (batchesStr) {
        const parsed = JSON.parse(batchesStr);
        setVolunteerBatches(parsed);
      }
      const fileInfo = await FileSystem.getInfoAsync(STUDENTS_MAPPING_FILE);
      setStudentsDetailsFetched(false);
    })();
  }, []);

  // Helper to get today's date string in YYYY-MM-DD
  const getTodayString = () => {
    const now = new Date();
    return now.toISOString().split('T')[0];
  };

  // Check for each batch if attendance file exists for today
  const checkAttendanceFiles = async () => {
    if (!volunteerBatches || Object.keys(volunteerBatches).length === 0) return;
    const today = getTodayString();
    const results: Record<string, boolean> = {};
    for (const batchKey of Object.keys(volunteerBatches)) {
      let batchNumber = batchKey;
      if (batchKey.startsWith('batch')) {
        batchNumber = batchKey.replace('batch', '');
      }
      const fileName = `batch${batchNumber}_${today}.json`;
      const fileUri = FileSystem.documentDirectory + 'absentees/' + fileName;
      try {
        const fileInfo = await FileSystem.getInfoAsync(fileUri);
        results[batchKey] = fileInfo.exists;
      } catch {
        results[batchKey] = false;
      }
    }
    setAttendanceFileExists(results);
  };

  useEffect(() => {
    checkAttendanceFiles();
  }, [volunteerBatches, currentDate]);

  const handleFetchStudentsDetails = () => {
    if (!studentsDetailsFetched) {
      preventMultipleClicks(async () => {
        await fetchStudentsDetails(router);
        setStudentsDetailsFetched(true);
      });
    } else {
      router.push('/students-mapping');
    }
  };

  const handleUploadAllAbsentees = () => {
    preventMultipleClicks(async () => {
      try {
        const absenteesDir = FileSystem.documentDirectory + 'absentees/';
        const dirInfo = await FileSystem.getInfoAsync(absenteesDir);
        if (!dirInfo.exists) {
          Alert.alert('No Data', 'No absentees data found to upload.');
          return;
        }
        const files = await FileSystem.readDirectoryAsync(absenteesDir);
        if (files.length === 0) {
          Alert.alert('No Files', 'No absentees files found to upload.');
          return;
        }
        let successCount = 0;
        let failCount = 0;
        for (const file of files) {
          try {
            const fileUri = absenteesDir + file;
            const content = await FileSystem.readAsStringAsync(fileUri);
            const absenteesObj = JSON.parse(content);
            const [batchKey, date, sessionFromFile] = file.replace('.json', '').split('_');
            const batchDisplayName = volunteerBatches[batchKey]?.displayName || batchKey;
            let session = sessionFromFile;
            if (!session) {
              const now = new Date();
              session = now.getHours() < 14 ? 'FN' : 'AN';
            }
            const batchNumber = /^\d+$/.test(batchKey) ? batchKey : (batchKey.match(/\d+/)?.[0] || batchKey);
            const docName = `${date}_${session}_${batchNumber}`;
            const absenteesArray = Array.isArray(absenteesObj.absentees)
              ? absenteesObj.absentees.map((student: any) => typeof student === 'string' ? student : student.id)
              : Object.keys(absenteesObj.absentees || {});
            await setDoc(
              doc(db, 'absentees', docName),
              {
                absentees: absenteesArray,
                totalStudents: absenteesObj.totalStudents || absenteesArray.length,
                totalAbsents: absenteesObj.totalAbsents || absenteesArray.length
              },
              { merge: true }
            );
            successCount++;
          } catch (e) {
            failCount++;
          }
        }
        for (const file of files) {
          const fileUri = absenteesDir + file;
          await FileSystem.deleteAsync(fileUri, { idempotent: true });
        }
        Alert.alert('Upload Complete', `${successCount} file(s) uploaded, ${failCount} failed. All local absentees data cleared.`);
        await checkAttendanceFiles();
      } catch (error) {
        Alert.alert('Error', 'Failed to upload absentees data.');
      }
    });
  };

  // Helper to get session label
  const getSessionLabel = () => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Forenoon' : 'Afternoon';
  };

  // Add logout handler
  const handleLogout = async () => {
    await AsyncStorage.clear();
    try {
      const absenteesDir = FileSystem.documentDirectory + 'absentees/';
      const dirInfo = await FileSystem.getInfoAsync(absenteesDir);
      if (dirInfo.exists) {
        await FileSystem.deleteAsync(absenteesDir, { idempotent: true });
      }
    } catch (e) {}
    Alert.alert('Logged out', 'You have been logged out.', [
      { text: 'OK', onPress: () => router.replace('/login') }
    ]);
  };

  return (
    <LinearGradient
      colors={["#F9FAFB", "#E0F2FF", "#D0E8FF"]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" translucent />
        <Animated.View style={[styles.floatingMenu, { alignItems: 'center' }]}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleLogout}
            style={[styles.floatingButton, { marginBottom: 16, backgroundColor: '#EF4444' }]}
          >
            <Ionicons name="power" size={28} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleUploadAllAbsentees}
            style={[styles.floatingButton, { marginTop: 0 }]}
          >
            <Ionicons name="cloud-upload-outline" size={28} color="#4F46E5" />
          </TouchableOpacity>
        </Animated.View>
        <ScrollView contentContainerStyle={styles.innerContainer}>
          <Text style={{ fontSize: 18, color: COLORS.primaryText, fontWeight: '600', fontFamily: 'Poppins', marginBottom: 2 }}>{currentDate}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.timeText}> {currentTime}</Text>
          </View>
          <Text style={[styles.volunteerName, { marginBottom: 0, marginTop: 0 }]}>{volunteerName || 'Volunteer Name'}</Text>
          {volunteerBatch ? (
            <Text style={styles.subtitle}>Batch: {volunteerBatch}</Text>
          ) : null}
          <Text style={styles.subtitle}>Today's Events</Text>
          <View style={styles.mainContent}>
            {!studentsDetailsFetched && (
              <View style={{ backgroundColor: '#FEF3C7', borderRadius: 8, padding: 12, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: '#D97706' }}>
                <Text style={{ color: '#92400E', fontSize: 15, fontWeight: '500', fontFamily: 'Poppins' }}>
                  Please click the Fetch Students Details button below to fetch your student data.
                </Text>
              </View>
            )}
            <TouchableOpacity
              style={[styles.attendanceButton, { marginBottom: 24, backgroundColor: '#FEF3C7', borderLeftColor: '#D97706' }]}
              activeOpacity={0.8}
              onPress={handleFetchStudentsDetails}
            >
              <Text style={[styles.attendanceText, { color: '#92400E' }]}>
                {studentsDetailsFetched ? 'Student Details' : 'Fetch Students Details'}
              </Text>
              <Ionicons name="people-circle" size={20} color="#D97706" />
            </TouchableOpacity>
            {Object.entries(volunteerBatches).length > 0 ? (
              <View style={styles.batchCard}>
                {Object.entries(volunteerBatches).map(([batchKey, batchData], idx, arr) => {
                  const isDisabled = attendanceFileExists[batchKey];
                  const sessionLabel = getSessionLabel();
                  let sessionTime = '';
                  if (Array.isArray(batchData.time)) {
                    sessionTime = sessionLabel === 'Forenoon' ? batchData.time[0] : batchData.time[1];
                  } else if (batchData.time) {
                    sessionTime = batchData.time;
                  }
                  return (
                    <React.Fragment key={batchKey}>
                      <TouchableOpacity
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingVertical: 8,
                          paddingHorizontal: 0,
                          opacity: isDisabled ? 0.5 : 1,
                        }}
                        activeOpacity={0.8}
                        onPress={() => {
                          if (isDisabled) return;
                          let batchNumber = batchKey;
                          if (batchKey.startsWith('batch')) {
                            batchNumber = batchKey.replace('batch', '');
                          }
                          router.push({ pathname: '/[batch]', params: { batch: batchNumber } });
                        }}
                        disabled={isDisabled}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.batchTitle}>{/^[0-9]+$/.test(batchKey) ? `Batch ${batchKey}` : batchKey}</Text>
                          <Text style={[styles.batchSubtitle, { marginBottom: 0, paddingBottom: 0 }]}>Venue : {batchData.venue}</Text>
                          {sessionTime && (
                            <Text style={[styles.batchSubtitle, { marginTop: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0 }]}>Time: {sessionTime} ({sessionLabel})</Text>
                          )}
                          {isDisabled && (
                            <Text style={{ color: '#EF4444', fontSize: 13, fontWeight: 'bold', marginTop: 4 }}>
                              Attendance already saved
                            </Text>
                          )}
                        </View>
                        <Ionicons name="arrow-forward" size={28} color={isDisabled ? '#A1A1AA' : '#4F46E5'} />
                      </TouchableOpacity>
                      {idx < arr.length - 1 && <View style={styles.batchDivider} />}
                    </React.Fragment>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.batchTitle}>No batch info</Text>
            )}
            <TouchableOpacity
              style={[styles.attendanceButton, { marginBottom: 16, backgroundColor: '#E0F2FF', borderLeftColor: '#2563EB' }]}
              activeOpacity={0.8}
              onPress={() => router.push('/absentees-csv-files')}
            >
              <Text style={[styles.attendanceText, { color: '#2563EB' }]}>Download Absentees CSV</Text>
              <Ionicons name="download-outline" size={20} color="#2563EB" />
            </TouchableOpacity>
            {/* Button to view saved absentees files */}
            <TouchableOpacity
              style={[styles.attendanceButton, { marginBottom: 16, backgroundColor: '#D0E8FF', borderLeftColor: '#4F46E5' }]}
              activeOpacity={0.8}
              onPress={() => router.push('/absentees-files')}
            >
              <Text style={[styles.attendanceText, { color: '#4F46E5' }]}>View Saved Absentees Files</Text>
              <Ionicons name="folder-open-outline" size={20} color="#4F46E5" />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  innerContainer: { padding: 20, alignItems: "flex-start", paddingTop: 80 },
  floatingMenu: {
    position: 'absolute',
    top: 60,
    right: 30,
    zIndex: 100,
    shadowColor: 'rgba(0,0,0,0.05)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 16,
  },
  floatingButton: {
    backgroundColor: COLORS.card,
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
  greeting: { fontSize: 22, color: COLORS.primaryText, fontWeight: '500', marginBottom: 0, fontFamily: 'Poppins' },
  timeText: { fontSize: 22, color: COLORS.primaryText, fontWeight: '500', marginBottom: 0, fontFamily: 'Poppins' },
  volunteerName: { fontSize: 26, fontWeight: "700", color: COLORS.primaryText, marginBottom: 4, fontFamily: 'Poppins' },
  subtitle: { fontSize: 14, color: COLORS.secondaryText, fontWeight: '500', marginBottom: 18, fontFamily: 'Roboto' },
  batchCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    width: "100%",
    elevation: 12,
    shadowColor: 'rgba(0, 0, 0, 0.55)',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 1,
    shadowRadius: 32,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    width: '100%',
    marginVertical: 10,
  },
  batchTitle: { fontSize: 20, fontWeight: "bold", color: COLORS.accent, marginBottom: 5, fontFamily: 'Poppins' },
  batchSubtitle: { fontSize: 14, color: COLORS.secondaryText, marginBottom: 15, fontFamily: 'Roboto', fontWeight: '500' },
  attendanceButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: 12,
    width: "100%",
    marginBottom: 16,
    elevation: 3,
    shadowColor: 'rgba(0, 0, 0, 0.71)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.accent,
  },
  attendanceText: { fontSize: 16, color: COLORS.primaryText, fontWeight: "500", fontFamily: 'Poppins' },
  uploadButton: {
    borderRadius: 30,
    elevation: 4,
    shadowColor: 'rgba(0,0,0,0.05)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    alignItems: "center",
    alignSelf: "center",
    marginTop: 40,
    padding: 0,
    backgroundColor: 'transparent',
  },
  uploadGradient: {
    borderRadius: 30,
    paddingVertical: 14,
    paddingHorizontal: 48,
    alignItems: 'center',
    width: '100%',
  },
  uploadText: {
    color: COLORS.card,
    fontWeight: 'bold',
    fontSize: 16,
    fontFamily: 'Poppins',
  },
  mainContent: { width: '100%', marginTop: 32 },
  batchDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    width: '100%',
    marginVertical: 8,
  },
}); 