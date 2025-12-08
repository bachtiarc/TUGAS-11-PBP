// chatpbp/firebase.ts

import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  where,
  CollectionReference,
  DocumentData,
} from "firebase/firestore";

import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  User,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAAz7f2Z2ZOTRFUxsf16R4150SRKPPVdms",
  authDomain: "chatpbp-ef5a1.firebaseapp.com",
  projectId: "chatpbp-ef5a1",
  storageBucket: "chatpbp-ef5a1.firebasestorage.app",
  messagingSenderId: "401722953524",
  appId: "1:401722953524:web:0d86744c427d02f3f31f61",
  measurementId: "G-5S0JLKM6ZC",
};


const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);

export const messagesCollection =
  collection(db, "messages") as CollectionReference<DocumentData>;


export {
  auth,
  db,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  where,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
};

export type { User };