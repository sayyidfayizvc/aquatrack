import { initializeFirebase } from '@/firebase';

// Unify initialization to the robust pattern used in src/firebase/index.ts
// This ensures compatibility with Firebase App Hosting environment variables.
const { firestore, auth } = initializeFirebase();

export const db = firestore;
export { auth };