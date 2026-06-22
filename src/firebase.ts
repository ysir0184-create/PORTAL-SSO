import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCjOEaY80cc4hdiHjNeSdkn3MpIjbOdAYs",
  authDomain: "positive-dolphin-kwfkz.firebaseapp.com",
  projectId: "positive-dolphin-kwfkz",
  storageBucket: "positive-dolphin-kwfkz.firebasestorage.app",
  messagingSenderId: "520082418585",
  appId: "1:520082418585:web:c327d454828c81c82a0108"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
// Initialize Firestore with the custom database ID
export const db = getFirestore(app, "ai-studio-794b7df3-f8dd-41e8-a9c3-f0ccdcf5b602");
