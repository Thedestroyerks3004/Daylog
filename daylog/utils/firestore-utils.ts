import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import type { Student } from '../lib/utils';
import { db } from './firebase';
import { User } from './types';

export const getUsers = async (collectionName : string) => {
  const querySnapshot = await getDocs(collection(db, collectionName));
  const users : User[] = [];
  querySnapshot.forEach((doc) => {
    const data = doc.data() as User;
    users.push(data);
  })
  console.log("Users fetched successfully:", users);
  return users;
};

export const uploadAbsentees = async (absentees: any[], batchName?: string, session?: string, dateOverride?: string) => {
  const now = new Date();
  const dateString = dateOverride || (now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0'));
  const sessionKey = session === 'FN' || session === 'AN' ? session : (session === 'Morning' ? 'FN' : 'AN');
  if (!batchName || !sessionKey) throw new Error('batchName and session are required');
  const batchDocRef = doc(db, 'absentees', dateString, sessionKey, batchName);
  await setDoc(batchDocRef, {
    absentees: absentees,
  });
  return true;
};

export async function getStudentsForBatch(batchId: string): Promise<Student[]> {
  try {
    const batchDocRef = doc(db, 'Batchs', batchId);
    const batchDoc = await getDoc(batchDocRef);
    
    if (!batchDoc.exists()) {
      console.log(`Batch ${batchId} not found`);
      return [];
    }
    
    const batchData = batchDoc.data();
    console.log(`Batch ${batchId} data:`, batchData);
    
    let userIds: string[] = [];
    
    if (batchData.userIds && Array.isArray(batchData.userIds)) {
      userIds = batchData.userIds.map(id => String(id).trim());
    }
    else if (batchData.userIds && typeof batchData.userIds === 'string') {
      userIds = batchData.userIds.split(',').map(id => id.trim());
    }
    else {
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
    
    userIds = [...new Set(userIds)].filter(id => id && id.length > 0);
    
    console.log(`UserIds for batch ${batchId}:`, userIds);
    
    if (userIds.length === 0) {
      console.log(`No userIds found for batch ${batchId}`);
      return [];
    }
    
    const studentsSnapshot = await getDocs(collection(db, 'Students'));
    const allStudents = studentsSnapshot.docs.map(docSnap => {
      const data = docSnap.data();
      return {
        id: docSnap.id, 
        name: data['Name'] || '',
        course: data['Degree'] || '',
        department: data['Branch'] || '',
        present: true,
      } as Student;
    });
    
    console.log(`Total students in collection: ${allStudents.length}`);
    console.log('Sample students:', allStudents.slice(0, 3));
    
    const matchingStudents = allStudents.filter(student => {
      const isMatch = userIds.includes(student.id);
      if (isMatch) {
        console.log(`✅ Match found: Document ID (roll number) "${student.id}" matches userId "${student.id}"`);
      }
      return isMatch;
    });
    
    console.log(`Found ${matchingStudents.length} matching students for batch ${batchId}`);
    console.log('Matching students:', matchingStudents);
    
    return matchingStudents;
  } catch (error) {
    console.error(`Error fetching students for batch ${batchId}:`, error);
    return [];
  }
}

export async function testBatchStudentMapping(batchId: string) {
  try {
    console.log(`=== Testing mapping for batch ${batchId} ===`);
    
    const batchDocRef = doc(db, 'Batchs', batchId);
    const batchDoc = await getDoc(batchDocRef);
    
    if (!batchDoc.exists()) {
      console.log(`❌ Batch ${batchId} not found`);
      return;
    }
    
    const batchData = batchDoc.data();
    console.log(`✅ Batch ${batchId} data:`, batchData);
    
    const studentsSnapshot = await getDocs(collection(db, 'Students'));
    const allStudents = studentsSnapshot.docs.map(docSnap => {
      const data = docSnap.data();
      return {
        id: data['Register Number'] || docSnap.id,
        name: data['Name'] || '',
      };
    });
    
    console.log(`📚 Total students in collection: ${allStudents.length}`);
    console.log('📋 Sample students:', allStudents.slice(0, 5));
    
    const mappedStudents = await getStudentsForBatch(batchId);
    console.log(`🎯 Mapped students for batch ${batchId}:`, mappedStudents);
    
    return {
      batchData,
      totalStudents: allStudents.length,
      mappedStudents: mappedStudents.length,
      mappedStudentsList: mappedStudents
    };
  } catch (error) {
    console.error('❌ Error testing mapping:', error);
    return null;
  }
}

export async function analyzeStudentsDocumentMapping() {
  try {
    console.log('=== Analyzing Students Batch Assignment Mapping (Volunteer Batches) ===');
    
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
        documentId: docSnap.id,
        name: data['Name'] || '',
        course: data['Degree'] || '',
        department: data['Branch'] || '',
      };
    });

    console.log(`📚 Total students in collection: ${allStudents.length}`);

    const batchesSnapshot = await getDocs(collection(db, 'Batchs'));
    const allBatches = batchesSnapshot.docs.map(docSnap => ({
      id: docSnap.id,
      data: docSnap.data(),
    }));

    const volunteerBatches = allBatches.filter(batch => 
      volunteerBatchNumbers.includes(batch.id)
    );

    console.log(`📋 Total batches: ${allBatches.length}`);
    console.log(`📋 Volunteer accessible batches: ${volunteerBatches.length}`);

    const assignedStudents: any[] = [];
    const unassignedStudents: any[] = [];

    allStudents.forEach(student => {
      let isAssigned = false;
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
          isAssigned = true;
          assignedBatches.push(batch.id);
        }
      });

      if (isAssigned) {
        assignedStudents.push({ ...student, assignedBatches });
      } else {
        unassignedStudents.push(student);
      }
    });

    const assignmentRate = allStudents.length > 0 ? (assignedStudents.length / allStudents.length) * 100 : 0;

    console.log(`✅ Assigned students (volunteer batches): ${assignedStudents.length}`);
    console.log(`❌ Unassigned students (volunteer batches): ${unassignedStudents.length}`);
    console.log(`📊 Assignment rate: ${assignmentRate.toFixed(1)}%`);

    if (assignedStudents.length > 0) {
      console.log('✅ Sample assigned students:');
      assignedStudents.slice(0, 3).forEach(student => {
        console.log(`  - "${student.name}" (${student.documentId}) assigned to batches: ${student.assignedBatches.join(', ')}`);
      });
    }

    if (unassignedStudents.length > 0) {
      console.log('❌ Sample unassigned students:');
      unassignedStudents.slice(0, 3).forEach(student => {
        console.log(`  - "${student.name}" (${student.documentId}) not assigned to any volunteer batch`);
      });
    }

    return {
      totalStudents: allStudents.length,
      assignedStudents: assignedStudents.length,
      unassignedStudents: unassignedStudents.length,
      totalBatches: volunteerBatches.length,
      assignmentRate: assignmentRate,
      assignedStudentsList: assignedStudents,
      unassignedStudentsList: unassignedStudents,
    };
  } catch (error) {
    console.error('❌ Error analyzing students mapping:', error);
    return null;
  }
}
