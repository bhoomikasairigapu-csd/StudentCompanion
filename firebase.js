import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyCoZxCuXsZYXk9NiuAWzihwn2xdqYf2aWE",
  authDomain: "studentcompanion-a5319.firebaseapp.com",
  projectId: "studentcompanion-a5319",
  storageBucket: "studentcompanion-a5319.firebasestorage.app",
  messagingSenderId: "146507298813",
  appId: "1:146507298813:web:29537b22aaf93a46c08b94",
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});
