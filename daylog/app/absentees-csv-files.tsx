import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { Alert, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';

export default function AbsenteesCsvFiles() {
  const [files, setFiles] = useState<string[]>([]);
  const router = useRouter();

  useEffect(() => {
    const loadFiles = async () => {
      try {
        const absenteesCsvDir = FileSystem.documentDirectory + 'absentees-csv/';
        const dirInfo = await FileSystem.getInfoAsync(absenteesCsvDir);
        if (!dirInfo.exists) {
          setFiles([]);
          return;
        }
        const fileList = await FileSystem.readDirectoryAsync(absenteesCsvDir);
        setFiles(fileList.filter(f => f.endsWith('.csv')));
      } catch (e) {
        setFiles([]);
      }
    };
    loadFiles();
  }, []);

  const handleShare = async (fileName: string) => {
    try {
      const absenteesCsvDir = FileSystem.documentDirectory + 'absentees-csv/';
      const fileUri = absenteesCsvDir + fileName;
      await Sharing.shareAsync(fileUri);
    } catch (e) {
      Alert.alert('Error', 'Could not share the file.');
    }
  };

  const saveToDownloads = async (fileName: string) => {
    if (Platform.OS !== 'android') {
      Alert.alert('Not supported', 'Saving to Downloads is only supported on Android.');
      return;
    }
    try {
      const absenteesCsvDir = FileSystem.documentDirectory + 'absentees-csv/';
      const fileUri = absenteesCsvDir + fileName;
      const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permissions.granted) {
        Alert.alert('Permission denied', 'Cannot access Downloads folder.');
        return;
      }
      const destUri = await FileSystem.StorageAccessFramework.createFileAsync(
        permissions.directoryUri,
        fileName,
        'text/csv'
      );
      const fileContent = await FileSystem.readAsStringAsync(fileUri);
      await FileSystem.writeAsStringAsync(destUri, fileContent, { encoding: FileSystem.EncodingType.UTF8 });
      Alert.alert('Success', 'File saved to Downloads!');
    } catch (e) {
      Alert.alert('Error', 'Could not save the file to Downloads.');
    }
  };

  return (
    <LinearGradient colors={["#F9FAFB", "#E0F2FF", "#D0E8FF"]} style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
          <Ionicons name="arrow-back" size={28} color="#1F2937" />
        </TouchableOpacity>
        <Text style={{ fontSize: 22, fontWeight: 'bold', color: '#1F2937', fontFamily: 'Poppins' }}>Absentees CSV Files</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        {files.length === 0 ? (
          <Text style={{ color: '#6B7280', fontSize: 16 }}>No CSV files found.</Text>
        ) : (
          files.map((file) => (
            <View key={file} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 18, backgroundColor: '#fff', borderRadius: 10, padding: 14, elevation: 2 }}>
              <Ionicons name="document-text-outline" size={22} color="#2563EB" style={{ marginRight: 12 }} />
              <Text style={{ flex: 1, color: '#1F2937', fontSize: 15 }}>{file}</Text>
              <TouchableOpacity onPress={() => handleShare(file)} style={{ marginLeft: 10, backgroundColor: '#2563EB', borderRadius: 8, padding: 8 }}>
                <Ionicons name="share-social-outline" size={20} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => saveToDownloads(file)} style={{ marginLeft: 10, backgroundColor: '#059669', borderRadius: 8, padding: 8 }}>
                <Ionicons name="download-outline" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>
    </LinearGradient>
  );
} 