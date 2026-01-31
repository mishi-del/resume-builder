/**
 * ========================================
 * FIREBASE CONFIGURATION MODULE
 * ========================================
 * Initializes Firebase services for the application
 * Services used:
 * - Firebase Authentication
 * - Cloud Firestore Database
 * ========================================
 */

// Import Firebase SDK modules
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

// ========================================
// FIREBASE CONFIGURATION
// ========================================

/**
 * Firebase project configuration
 * These values are obtained from Firebase Console
 */
const firebaseConfig = {
    apiKey: "AIzaSyBPii-O0ZQXA6YdbBIJunNc94UEVsfW_5s",
    authDomain: "resume-builder-58bc9.firebaseapp.com",
    projectId: "resume-builder-58bc9",
    storageBucket: "resume-builder-58bc9.firebasestorage.app",
    messagingSenderId: "14611911948",
    appId: "1:14611911948:web:cf8ff8ee61c5c423806529"
};

// ========================================
// INITIALIZE FIREBASE
// ========================================

/**
 * Initialize Firebase App
 * This must be done before using any Firebase services
 */
let app;
let auth;
let db;

try {
    // Initialize Firebase App
    app = initializeApp(firebaseConfig);
    console.log('✅ Firebase App initialized successfully');
    
    // Initialize Firebase Authentication
    auth = getAuth(app);
    console.log('✅ Firebase Authentication initialized');
    
    // Initialize Cloud Firestore
    db = getFirestore(app);
    console.log('✅ Cloud Firestore initialized');
    
} catch (error) {
    console.error('❌ Firebase initialization error:', error);
    alert('Failed to initialize Firebase. Please check your configuration.');
}

// ========================================
// EXPORT FIREBASE SERVICES
// ========================================

/**
 * Export Firebase instances for use in other modules
 * @exports app - Firebase App instance
 * @exports auth - Firebase Authentication instance
 * @exports db - Cloud Firestore instance
 */
export { app, auth, db };

// ========================================
// FIREBASE CONNECTION STATUS
// ========================================

/**
 * Check if Firebase is properly connected
 * @returns {boolean} - True if Firebase is initialized
 */
export function isFirebaseConnected() {
    return !!(app && auth && db);
}

/**
 * Get Firebase project ID
 * @returns {string} - Firebase project ID
 */
export function getProjectId() {
    return firebaseConfig.projectId;
}

// Log Firebase status
console.log('Firebase Module loaded - Project:', firebaseConfig.projectId);