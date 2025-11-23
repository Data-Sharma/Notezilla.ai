// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDtkY2zC862NNL-qrJpFFkzwV2VC9MgRlg",
  authDomain: "ai-powered-note-taking-a-e7f98.firebaseapp.com",
  projectId: "ai-powered-note-taking-a-e7f98",
  storageBucket: "ai-powered-note-taking-a-e7f98.firebasestorage.app",
  messagingSenderId: "11823263216",
  appId: "1:11823263216:web:6bc3742a2cf27adb554135",
  measurementId: "G-12DGPMQJ61"
};

// Initialize Firebase
let app = null;
let auth = null;
let db = null;

try {
  app = initializeApp(firebaseConfig);
  
  // Initialize Auth (required)
  auth = getAuth(app);
  
  // Initialize Firestore (may not be configured yet)
  try {
    db = getFirestore(app);
  } catch (err) {
    console.warn('Firestore initialization error:', err);
    console.warn('Firestore may not be configured. Please enable it in Firebase Console.');
    db = null;
  }
  
  // Initialize Analytics (optional, may fail in some environments)
  try {
    if (typeof window !== 'undefined') {
      getAnalytics(app);
    }
  } catch (err) {
    // Analytics is optional, ignore errors
  }
} catch (err) {
  console.error('Firebase initialization error:', err);
  // Still try to create auth even if app init fails
  try {
    if (!app) {
      app = initializeApp(firebaseConfig);
    }
    auth = getAuth(app);
  } catch (authErr) {
    console.error('Failed to initialize Firebase Auth:', authErr);
  }
}

export {auth, db};