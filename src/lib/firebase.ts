
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyArZJMW7HUJJIlqFF66omyvxrtXdtKt6Dg",
  authDomain: "aquatrack-ya6jh.firebaseapp.com",
  projectId: "aquatrack-ya6jh",
  storageBucket: "aquatrack-ya6jh.firebasestorage.app",
  messagingSenderId: "766239129823",
  appId: "1:766239129823:web:e2c3e0d8ebbfafbf32a96a"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

export { db, auth };
