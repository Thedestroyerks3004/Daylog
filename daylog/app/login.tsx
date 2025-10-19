import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient as ExpoLinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db, getVolunteerByRegisterNumber } from '../utils/firebase';
import { usePreventMultipleClicks } from '../utils/usePreventMultipleClicks';

const { width } = Dimensions.get('window');

export default function Login() {
  const [registerNumber, setRegisterNumber] = useState('');
  const [registerNumberFocused, setRegisterNumberFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const router = useRouter();
  const preventMultipleClicks = usePreventMultipleClicks(2000);

  useEffect(() => {
    (async () => {
      const volunteer = await AsyncStorage.getItem('volunteer');
      if (volunteer) {
        router.replace('/');
      } else {
        setShowLogin(true);
      }
    })();
  }, [router]);

  const handleLogin = async () => {
    setLoading(true);
    try {
      if (!registerNumber) {
        Alert.alert('Error', 'Please enter your Register Number.');
        setLoading(false);
        return;
      }
      const volunteer = await getVolunteerByRegisterNumber(registerNumber);
      console.log('Fetched volunteer:', volunteer);
      if (!volunteer) {
        Alert.alert('Not found', 'No volunteer found with this Register Number.');
        setLoading(false);
        return;
      }
      await AsyncStorage.setItem('volunteerName', volunteer.name || '');
      const batches = Object.keys(volunteer)
        .filter(key => key.toLowerCase().includes('batch') || /^\d+$/.test(key))
        .reduce((obj, key) => { obj[key] = volunteer[key]; return obj; }, {} as Record<string, any>);
      console.log('Batches to store:', batches);
      await AsyncStorage.setItem('volunteerBatches', JSON.stringify(batches));
      await AsyncStorage.setItem('volunteer', JSON.stringify(volunteer));

      const batchIds = Object.keys(batches);
      const batchDocs: any[] = [];
      for (const batchId of batchIds) {
        const docRef = doc(db, 'Batchs', batchId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          batchDocs.push({ id: docSnap.id, ...docSnap.data() });
        }
      }
      await AsyncStorage.setItem('batches', JSON.stringify(batchDocs));

      let allUserIds: string[] = [];
      batchDocs.forEach((batch: any) => {
        let userIds: string[] = [];
        if (batch.userIds && Array.isArray(batch.userIds)) {
          userIds = batch.userIds.map((id: any) => String(id).trim());
        } else if (batch.userIds && typeof batch.userIds === 'string') {
          userIds = batch.userIds.split(',').map((id: string) => id.trim());
        } else {
          Object.keys(batch).forEach((key: string) => {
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
        .filter(docSnap => allUserIds.includes(docSnap.id))
        .map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
      await AsyncStorage.setItem('students', JSON.stringify(matchedStudents));

      const studentsMapping = matchedStudents.map(student => {
        const assignedBatches = batchDocs.filter(batch => {
          let userIds: string[] = [];
          if (batch.userIds && Array.isArray(batch.userIds)) {
            userIds = batch.userIds.map((id: any) => String(id).trim());
          } else if (batch.userIds && typeof batch.userIds === 'string') {
            userIds = batch.userIds.split(',').map((id: string) => id.trim());
          } else {
            Object.keys(batch).forEach((key: string) => {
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
        }).map(batch => batch.id);
        return {
          ...student,
          assignedBatches,
        };
      });
      await AsyncStorage.setItem('studentsMapping', JSON.stringify(studentsMapping));

      router.replace('/');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginWithPrevention = () => {
    preventMultipleClicks(handleLogin);
  };

  if (!showLogin || loading) return (
    <ExpoLinearGradient colors={["#F9FAFB", "#E0F2FF", "#D0E8FF"]} style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 32, alignItems: 'center', elevation: 8, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 20 }}>
        <ActivityIndicator size="large" color="#4F46E5" style={{ marginBottom: 18 }} />
        <Text style={{ fontSize: 22, color: '#1F2937', fontWeight: '700', fontFamily: 'Poppins', marginBottom: 8 }}>Logging in, please wait...</Text>
      </View>
    </ExpoLinearGradient>
  );

  return (
    <ExpoLinearGradient colors={["#f0f8ff", "#e6f0ff"]} style={styles.gradient}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
        >
          <ScrollView contentContainerStyle={styles.centered} keyboardShouldPersistTaps="handled">
            <Text style={styles.appTitle}>DayLog</Text>
            <View style={styles.card}>
              <Image source={require('../assets/images/cuic-logo.png')} style={styles.logo} resizeMode="contain" />
              <Text style={styles.loginLabel}>Login</Text>
              <TextInput
                style={[styles.input, registerNumberFocused && styles.inputFocused]}
                placeholder="Register Number"
                placeholderTextColor="#aaaaaa"
                value={registerNumber}
                onChangeText={setRegisterNumber}
                keyboardType="default"
                autoCapitalize="none"
                onFocus={() => setRegisterNumberFocused(true)}
                onBlur={() => setRegisterNumberFocused(false)}
              />
              <TouchableOpacity style={styles.loginButton} onPress={handleLoginWithPrevention}>
                <ExpoLinearGradient colors={["#4d7cff", "#5271ff"]} start={{x:0,y:0}} end={{x:1,y:0}} style={styles.loginButtonGradient}>
                  <Text style={styles.loginButtonText}>Login</Text>
                </ExpoLinearGradient>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ExpoLinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100%',
    paddingBottom: 32,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#222222',
    fontFamily: 'Poppins',
    textAlign: 'center',
    marginBottom: 20,
    marginTop: 0,
    letterSpacing: 1.2,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 30,
    width: width * 0.85,
    marginTop: '10%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 6,
  },
  logo: {
    width: 80,
    height: 80,
    marginBottom: 16,
    alignSelf: 'center',
  },
  loginLabel: {
    fontSize: 22,
    color: '#1a1a1a',
    fontWeight: '600',
    textTransform: 'capitalize',
    fontFamily: 'Poppins',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    width: '100%',
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#333333',
    marginBottom: 16,
    fontFamily: 'Roboto',
    borderWidth: 1,
    borderColor: '#dce3ed',
  },
  inputFocused: {
    borderColor: '#4d7cff',
  },
  loginButton: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 8,
  },
  loginButtonGradient: {
    width: '100%',
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 12,
  },
  loginButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    fontFamily: 'Poppins',
  },
}); 