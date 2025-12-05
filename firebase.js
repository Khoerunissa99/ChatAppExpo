import { initializeApp } from 'firebase/app';
import {
  initializeAuth,
  getReactNativePersistence,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';

import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  where,         
} from 'firebase/firestore';

import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyBF64fJ6x5wHCe3pYC_ArzenvXxxCo9gO4",
  authDomain: "chatapp-cefe7.firebaseapp.com",
  projectId: "chatapp-cefe7",
  storageBucket: "chatapp-cefe7.firebasestorage.app",
  messagingSenderId: "1046433278730",
  appId: "1:1046433278730:web:806583efa8050cd378e8f3",
  measurementId: "G-86R5TQNBN5"
};
const app = initializeApp(firebaseConfig);

const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

const db = getFirestore(app);

const messagesCollection = collection(db, 'messages');
const chatsCollection = collection(db, 'chats');

export {
  auth,
  db,
  messagesCollection,
  chatsCollection,   
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  where,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
};