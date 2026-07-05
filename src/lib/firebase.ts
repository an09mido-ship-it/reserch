/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { 
  getFirestore, 
  enableIndexedDbPersistence 
} from "firebase/firestore";

// Auto-generated AI Studio config
import autoConfig from '../../firebase-applet-config.json';

// Allow overriding with user's own Firebase config via .env variables
const hasCustomConfig = !!import.meta.env.VITE_FIREBASE_PROJECT_ID;
const customConfig = hasCustomConfig ? {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
} : null;

const firebaseConfig = customConfig || autoConfig;

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Use default database if custom config is used, otherwise use the specific named database
const dbName = hasCustomConfig ? undefined : autoConfig.firestoreDatabaseId;
export const db = getFirestore(app, dbName);

enableIndexedDbPersistence(db).catch((err) => {
  console.warn('Firestore persistence status:', err.code);
});

export const isConfigured = true;
export const googleProvider = new GoogleAuthProvider();
