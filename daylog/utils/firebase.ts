import { getAnalytics } from "firebase/analytics";
import { initializeApp } from "firebase/app";
import { doc, getDoc, getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD-vFMgj_wzaKSDNPEdOMK_GKc10Yzp0KA",
  authDomain: "daylog-5517e.firebaseapp.com",
  projectId: "daylog-5517e",
  storageBucket: "daylog-5517e.firebasestorage.app",
  messagingSenderId: "86909812895",
  appId: "1:86909812895:web:8aea0900c91ddfbddaa2aa",
  measurementId: "G-RTGV1J5GP7"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);

export async function getVolunteerByRegisterNumber(registerNumber: string) {
  const docRef = doc(db, 'volunteers', registerNumber);
  const snapshot = await getDoc(docRef);
  if (snapshot.exists()) {
    return snapshot.data();
  }
  return null;
}

export { analytics, db };

