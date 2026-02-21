import { initializeApp } from 'firebase/app';
import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    RecaptchaVerifier,
    signInWithPhoneNumber
} from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyAq3yOYwZfuMK__FbutuFlTjGIf77Rd4Eg",
    authDomain: "flavorai-74084.firebaseapp.com",
    projectId: "flavorai-74084",
    storageBucket: "flavorai-74084.firebasestorage.app",
    messagingSenderId: "905964722535",
    appId: "1:905964722535:web:917a2bd0b23168c945b7c2",
    measurementId: "G-LJ7FHPJ2YQ"
};

const app = initializeApp(firebaseConfig);
console.log("[Firebase Handshake] Project:", firebaseConfig.projectId);

export const auth = getAuth(app);
// Explicitly targeting the database ID "default" to match your project configuration
export const db = initializeFirestore(app, {
    experimentalForceLongPolling: true,
}, "default");

export const googleProvider = new GoogleAuthProvider();

export {
    signInWithPopup,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    RecaptchaVerifier,
    signInWithPhoneNumber
};
