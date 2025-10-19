import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FloatingHomeButton from '../components/ui/FloatingHomeButton';

export default function AbsenteesFiles() {
  const [files, setFiles] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [modalVisible, setModalVisible] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const loadFiles = async () => {
      try {
        const absenteesDir = FileSystem.documentDirectory + 'absentees/';
        const dirInfo = await FileSystem.getInfoAsync(absenteesDir);
        if (!dirInfo.exists) {
          setFiles([]);
          return;
        }
        const fileList = await FileSystem.readDirectoryAsync(absenteesDir);
        setFiles(fileList);
      } catch (e) {
        Alert.alert('Error', 'Failed to load files.');
      }
    };
    loadFiles();
  }, []);

  const handleViewFile = async (fileName: string) => {
    try {
      const absenteesDir = FileSystem.documentDirectory + 'absentees/';
      const fileUri = absenteesDir + fileName;
      const content = await FileSystem.readAsStringAsync(fileUri);
      setFileContent(content);
      setSelectedFile(fileName);
      setModalVisible(true);
    } catch (e) {
      Alert.alert('Error', 'Failed to read file.');
    }
  };

  const handleClearFile = async () => {
    if (!selectedFile) return;
    try {
      const absenteesDir = FileSystem.documentDirectory + 'absentees/';
      const fileUri = absenteesDir + selectedFile;
      await FileSystem.deleteAsync(fileUri);
      setModalVisible(false);
      setSelectedFile(null);
      setFileContent('');
      const fileList = await FileSystem.readDirectoryAsync(absenteesDir);
      setFiles(fileList);
      Alert.alert('Cleared', 'Absentees file deleted.');
    } catch (e) {
      Alert.alert('Error', 'Failed to delete file.');
    }
  };

  const handleClearAllFiles = async () => {
    Alert.alert(
      'Confirm',
      'Are you sure you want to delete all absentees files?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All', style: 'destructive', onPress: async () => {
            try {
              const absenteesDir = FileSystem.documentDirectory + 'absentees/';
              const dirInfo = await FileSystem.getInfoAsync(absenteesDir);
              if (dirInfo.exists) {
                const fileList = await FileSystem.readDirectoryAsync(absenteesDir);
                for (const file of fileList) {
                  await FileSystem.deleteAsync(absenteesDir + file);
                }
                setFiles([]);
                setSelectedFile(null);
                setFileContent('');
                setModalVisible(false);
                Alert.alert('Cleared', 'All absentees files deleted.');
              }
            } catch (e) {
              Alert.alert('Error', 'Failed to delete all files.');
            }
          }
        }
      ]
    );
  };

  return (
    <LinearGradient colors={["#F9FAFB", "#E0F2FF", "#D0E8FF"]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.container}>
          <TouchableOpacity style={{ marginBottom: 16, alignSelf: 'flex-start' }} onPress={() => router.push('/dashboard')}>
            <Ionicons name="arrow-back" size={28} color="#4F46E5" />
          </TouchableOpacity>
          <Text style={styles.title}>Saved Absentees Files</Text>
          <ScrollView contentContainerStyle={styles.fileList}>
            {files.length === 0 ? (
              <Text style={styles.noFiles}>No files found.</Text>
            ) : (
              files.map((file) => (
                <TouchableOpacity key={file} style={styles.fileItem} onPress={() => handleViewFile(file)}>
                  <Text style={styles.fileName}>{file}</Text>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
          {/* Clear All Button */}
          {files.length > 0 && (
            <TouchableOpacity style={[styles.closeButton, { backgroundColor: '#E53935', marginTop: 12 }]} onPress={handleClearAllFiles}>
              <Text style={styles.closeButtonText}>Clear All</Text>
            </TouchableOpacity>
          )}
          <Modal visible={modalVisible} animationType="slide" onRequestClose={() => setModalVisible(false)}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>{selectedFile}</Text>
              <ScrollView>
                <Text style={styles.fileContent}>{fileContent}</Text>
              </ScrollView>
              <TouchableOpacity style={styles.closeButton} onPress={() => setModalVisible(false)}>
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.closeButton, { backgroundColor: '#E53935', marginTop: 12 }]} onPress={handleClearFile}>
                <Text style={styles.closeButtonText}>Clear</Text>
              </TouchableOpacity>
            </View>
          </Modal>
          <FloatingHomeButton />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, color: '#4F46E5', fontFamily: 'Poppins' },
  fileList: { paddingBottom: 40 },
  fileItem: { padding: 16, backgroundColor: '#fff', borderRadius: 12, marginBottom: 12, elevation: 2 },
  fileName: { fontSize: 16, color: '#1F2937', fontFamily: 'Roboto' },
  noFiles: { color: '#6B7280', fontSize: 16, textAlign: 'center', marginTop: 40 },
  modalContent: { flex: 1, backgroundColor: '#fff', padding: 20, justifyContent: 'center' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 12, color: '#4F46E5', fontFamily: 'Poppins' },
  fileContent: { fontSize: 14, color: '#1F2937', fontFamily: 'Roboto' },
  closeButton: { marginTop: 24, backgroundColor: '#4F46E5', padding: 12, borderRadius: 8, alignItems: 'center' },
  closeButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
}); 