import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBxiGgfV0JN8To2k5KlW58G_p73JlzEZGM",
  authDomain: "oriyet-2025.firebaseapp.com",
  projectId: "oriyet-2025",
  storageBucket: "oriyet-2025.firebasestorage.app",
  messagingSenderId: "236842964408",
  appId: "1:236842964408:web:ce45ecc4ecaf02a514eb4d"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export default app;