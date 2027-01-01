
import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase/config';

const C = createContext(null);
export const useAuth = () => useContext(C);

export function AuthProvider({ children }) {
  const [user, U] = useState(null);
  const [profile, P] = useState(null);
  const [loading, L] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async u => {
      try {
        U(u);

        if (u) {
          const s = await getDoc(doc(db, 'users', u.uid));
          P(s.exists() ? s.data() : null);
        } else {
          P(null);
        }
      } catch (e) {
        console.error('Profile loading error:', e);
        P(null);
      } finally {
        L(false);
      }
    });
  }, []);

  const ensure = async (u, d = {}) => {
    const r = doc(db, 'users', u.uid);
    const s = await getDoc(r);

    if (!s.exists()) {
      const p = {
        uid: u.uid,
        fullName: u.displayName || d.fullName || 'Student',
        username: d.username || u.displayName || 'student',
        email: u.email || '',
        university: d.university || 'Other',
        stream: d.stream || '',
        strongSubjects: d.strongSubjects || [],
        roleMode: d.roleMode || 'student',
        profileComplete: false,
        rating: 5,
        sessionsCompleted: 0,
        karmaPoints: 0,
        earnings: 0,
        verified: false
      };

      await setDoc(r, p);
      P(p);
    } else {
      const p = s.data();

      if (d.roleMode && p.roleMode !== d.roleMode) {
        await updateDoc(r, { roleMode: d.roleMode });
        p.roleMode = d.roleMode;
      }

      P(p);
    }
  };

  const saveProfile = async data => {
    if (!auth.currentUser) throw new Error('Please login again.');

    const r = doc(db, 'users', auth.currentUser.uid);

    const updated = {
      fullName: data.fullName,
      username: data.username,
      university: data.university,
      stream: data.stream,
      strongSubjects: data.strongSubjects || [],
      profileComplete: true
    };

    await updateDoc(r, updated);

    P(prev => ({ ...prev, ...updated }));
  };

  const signup = async d => {
    const x = await createUserWithEmailAndPassword(
      auth, d.email, d.password
    );

    await updateProfile(x.user, {
      displayName: d.fullName
    });

    await ensure(x.user, d);
  };

  const signin = async (e, p, roleMode) => {
    const x = await signInWithEmailAndPassword(auth, e, p);
    await ensure(x.user, { roleMode });
  };

  const google = async roleMode => {
    const x = await signInWithPopup(auth, googleProvider);
    await ensure(x.user, { roleMode });
  };

  return (
    <C.Provider value={{
      user,
      profile,
      loading,
      signup,
      signin,
      google,
      saveProfile,
      logout: () => signOut(auth)
    }}>
      {children}
    </C.Provider>
  );
}
