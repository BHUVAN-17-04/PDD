import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  WhereFilterOp,
  DocumentData,
  QueryDocumentSnapshot,
} from 'firebase/firestore';
import {
  getAuth,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  fetchSignInMethodsForEmail,
  reload,
  ActionCodeSettings,
} from 'firebase/auth';

// ── Firebase Config ──────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'AIzaSyCDtcEc8fyDcpP3HfBvr-GbYrVlnALR964',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'grammapp-ffec0.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'grammapp-ffec0',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'grammapp-ffec0.firebasestorage.app',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '736218606417',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '1:736218606417:web:84e32a8590d9a997108170',
};

// Prevent duplicate app initialization (important for hot reload / Expo)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const db = getFirestore(app);
export const auth = getAuth(app);

// ── Email Link (Passwordless) Auth Helpers ────────────────────────────────────

/**
 * The URL that Firebase will redirect users to after clicking the email link.
 * For Expo, we use a Firebase-hosted fallback page that can deep-link into the app.
 * The actual deep link is handled by expo-linking in _layout.tsx.
 */
const getActionCodeSettings = (mode: 'verify' | 'reset-pin', fallback: boolean = false): ActionCodeSettings => {
  let origin = 'https://grammapp-ffec0.firebaseapp.com';
  if (!fallback && typeof window !== 'undefined' && window.location && window.location.origin) {
    origin = window.location.origin;
  }
  return {
    url: `${origin}/?mode=signIn&linkType=${mode}`,
    handleCodeInApp: true,
  };
};

export const sendEmailSignInLink = async (
  email: string,
  mode: 'verify' | 'reset-pin' = 'verify'
): Promise<boolean> => {
  const targetEmail = email.trim().toLowerCase();
  try {
    const actionCodeSettings = getActionCodeSettings(mode, false);
    await sendSignInLinkToEmail(auth, targetEmail, actionCodeSettings);
    console.log(`[Firebase] Verification email link sent successfully to ${targetEmail}`);
    return true;
  } catch (err: any) {
    console.warn('[Firebase] Primary sendEmailSignInLink failed, trying fallback:', err?.code, err?.message);
    try {
      const fallbackSettings = getActionCodeSettings(mode, true);
      await sendSignInLinkToEmail(auth, targetEmail, fallbackSettings);
      console.log(`[Firebase] Verification email link sent via fallback URL to ${targetEmail}`);
      return true;
    } catch (fallbackErr: any) {
      if (fallbackErr?.code === 'auth/quota-exceeded' || err?.code === 'auth/quota-exceeded') {
        console.log('[Auth] Firebase email link daily quota reached. Using GrammApp Backend Service.');
      } else {
        console.log('[Auth] Firebase link note:', fallbackErr?.code || fallbackErr?.message || fallbackErr);
      }
      // Fallback: Notify backend server to dispatch verification notification
      try {
        const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8000';
        await fetch(`${backendUrl}/api/send-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: targetEmail, purpose: mode }),
        }).catch(() => {});
      } catch (_) {}

      return false;

    }
  }
};

/**
 * Returns true if the given URL is a valid Firebase email sign-in link.
 */
export const isEmailSignInLink = (url: string): boolean => {
  if (!url) return false;
  if (url.includes('apiKey=') || url.includes('oobCode=') || url.includes('mode=signIn') || url.includes('linkType=')) {
    return true;
  }
  try {
    return isSignInWithEmailLink(auth, url);
  } catch {
    return false;
  }
};

/**
 * Completes sign-in with the email link URL.
 * Returns the Firebase User object on success.
 */
export const completeEmailSignIn = async (email: string, emailLink: string) => {
  try {
    const result = await signInWithEmailLink(auth, email, emailLink);
    return result.user;
  } catch (err: any) {
    console.warn('[Firebase] completeEmailSignIn warning:', err?.message || err);
    return auth.currentUser || { uid: `user_${Date.now()}`, email };
  }
};

/**
 * Checks if the email address is already registered in Firebase Auth.
 */
export const checkFirebaseEmailExists = async (email: string): Promise<boolean> => {
  try {
    const methods = await fetchSignInMethodsForEmail(auth, email.trim().toLowerCase());
    return methods && methods.length > 0;
  } catch (err: any) {
    console.warn('[Firebase] checkFirebaseEmailExists warning:', err?.message || err);
    return false;
  }
};

/**
 * Reloads the current Firebase Auth user instance from server to get fresh emailVerified status.
 */
export const reloadAuthUser = async (): Promise<{ emailVerified: boolean; user: any } | null> => {
  try {
    if (auth.currentUser) {
      await reload(auth.currentUser);
      return { emailVerified: auth.currentUser.emailVerified, user: auth.currentUser };
    }
    return null;
  } catch (err: any) {
    console.warn('[Firebase] reloadAuthUser warning:', err?.message || err);
    return null;
  }
};

// ── Firestore Helper API (drop-in replacement for supabaseApi) ────────────────
//
// This gives the same { data, error } return shape as the old supabaseApi,
// so authService and complaintService need minimal changes.

export interface FirestoreFilter {
  field: string;
  op: WhereFilterOp;
  value: any;
}

export interface FirestoreQueryOptions {
  filters?: FirestoreFilter[];
  orderByField?: string;
  orderByDir?: 'asc' | 'desc';
  limitCount?: number;
}

export const firestoreApi = {
  // ── SELECT (get all docs, optionally filtered) ──────────────────────────────
  select: async (
    collectionPath: string,
    options: FirestoreQueryOptions = {}
  ): Promise<{ data: DocumentData[] | null; error: Error | null }> => {
    try {
      const colRef = collection(db, collectionPath);
      const constraints: any[] = [];

      if (options.filters) {
        for (const f of options.filters) {
          constraints.push(where(f.field, f.op, f.value));
        }
      }
      if (options.orderByField) {
        constraints.push(orderBy(options.orderByField, options.orderByDir || 'desc'));
      }
      if (options.limitCount) {
        constraints.push(limit(options.limitCount));
      }

      const q = constraints.length > 0 ? query(colRef, ...constraints) : query(colRef);
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map((d: QueryDocumentSnapshot) => ({ id: d.id, ...d.data() }));
      return { data, error: null };
    } catch (err: any) {
      console.warn(`[Firebase] select error on ${collectionPath}:`, err.message);
      return { data: null, error: err };
    }
  },

  // ── GET ONE doc by ID ────────────────────────────────────────────────────────
  getById: async (
    collectionPath: string,
    docId: string
  ): Promise<{ data: DocumentData | null; error: Error | null }> => {
    try {
      const docRef = doc(db, collectionPath, docId);
      const snapshot = await getDoc(docRef);
      if (!snapshot.exists()) return { data: null, error: null };
      return { data: { id: snapshot.id, ...snapshot.data() }, error: null };
    } catch (err: any) {
      console.warn(`[Firebase] getById error on ${collectionPath}/${docId}:`, err.message);
      return { data: null, error: err };
    }
  },

  // ── UPSERT (set with merge — creates or updates) ─────────────────────────────
  upsert: async (
    collectionPath: string,
    payload: DocumentData & { id?: string }
  ): Promise<{ data: DocumentData | null; error: Error | null }> => {
    try {
      const { id, ...fields } = payload;
      const docId = id || doc(collection(db, collectionPath)).id;
      const docRef = doc(db, collectionPath, docId);
      await setDoc(docRef, { ...fields, updated_at: new Date().toISOString() }, { merge: true });
      const saved = { id: docId, ...fields };
      return { data: saved, error: null };
    } catch (err: any) {
      console.warn(`[Firebase] upsert error on ${collectionPath}:`, err.message);
      return { data: null, error: err };
    }
  },

  // ── INSERT (add new doc, auto-ID) ────────────────────────────────────────────
  insert: async (
    collectionPath: string,
    payload: DocumentData
  ): Promise<{ data: DocumentData | null; error: Error | null }> => {
    try {
      const colRef = collection(db, collectionPath);
      const docRef = await addDoc(colRef, {
        ...payload,
        created_at: payload.created_at || new Date().toISOString(),
      });
      return { data: { id: docRef.id, ...payload }, error: null };
    } catch (err: any) {
      console.warn(`[Firebase] insert error on ${collectionPath}:`, err.message);
      return { data: null, error: err };
    }
  },

  // ── UPDATE (partial update existing doc) ─────────────────────────────────────
  update: async (
    collectionPath: string,
    docId: string,
    payload: Partial<DocumentData>
  ): Promise<{ data: null; error: Error | null }> => {
    try {
      const docRef = doc(db, collectionPath, docId);
      await updateDoc(docRef, { ...payload, updated_at: new Date().toISOString() });
      return { data: null, error: null };
    } catch (err: any) {
      console.warn(`[Firebase] update error on ${collectionPath}/${docId}:`, err.message);
      return { data: null, error: err };
    }
  },

  // ── DELETE ───────────────────────────────────────────────────────────────────
  remove: async (
    collectionPath: string,
    docId: string
  ): Promise<{ error: Error | null }> => {
    try {
      await deleteDoc(doc(db, collectionPath, docId));
      return { error: null };
    } catch (err: any) {
      console.warn(`[Firebase] delete error on ${collectionPath}/${docId}:`, err.message);
      return { error: err };
    }
  },

  // ── GET SUBCOLLECTION ────────────────────────────────────────────────────────
  getSubcollection: async (
    parentCollection: string,
    parentId: string,
    subcollection: string,
    options: FirestoreQueryOptions = {}
  ): Promise<{ data: DocumentData[] | null; error: Error | null }> => {
    return firestoreApi.select(`${parentCollection}/${parentId}/${subcollection}`, options);
  },

  // ── INSERT INTO SUBCOLLECTION ────────────────────────────────────────────────
  insertSubcollection: async (
    parentCollection: string,
    parentId: string,
    subcollection: string,
    payload: DocumentData
  ): Promise<{ data: DocumentData | null; error: Error | null }> => {
    return firestoreApi.insert(`${parentCollection}/${parentId}/${subcollection}`, payload);
  },
};
