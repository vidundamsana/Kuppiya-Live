
import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  updateEmail,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup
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
const [adminInfo, setAdminInfo] = useState(null);
const [adminLoading, setAdminLoading] = useState(true);

  useEffect(() => {
  let active = true;

  const unsubscribe = onAuthStateChanged(auth, async u => {
    if (!active) return;

    U(u);
    L(false);
    setAdminInfo(null);
    setAdminLoading(true);

    if (!u) {
      P(null);
      setAdminLoading(false);
      return;
    }

    try {
      const profileSnap = await getDoc(doc(db, 'users', u.uid));

      if (active) {
        P(profileSnap.exists() ? profileSnap.data() : null);
      }

      try {
        const adminSnap = await getDoc(
          doc(db, 'adminDirectory', u.uid)
        );

        if (adminSnap.exists()) {
          const data = adminSnap.data();

          const validAdmin =
            data.uid === u.uid &&
            data.email === u.email &&
            data.admin === true &&
            ['Admin', 'Super Admin'].includes(data.role);

          if (validAdmin) {
            setAdminInfo({
              uid: u.uid,
              email: u.email,
              role: data.role,
              isAdmin: true,
              isSuperAdmin:
                data.role === 'Super Admin' &&
                data.superAdmin === true
            });
          }
        }
      } catch (adminError) {
        console.warn(
          'Admin verification unavailable:',
          adminError.code
        );
        setAdminInfo(null);
      }
    } catch (e) {
      console.error('Profile loading error:', e);
      if (active) P(null);
    } finally {
      if (active) setAdminLoading(false);
    }
  });

  return () => {
    active = false;
    unsubscribe();
  };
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
    // Existing account role is NEVER changed during login.
    P(s.data());
  }
};

const switchRole = async (nextRole) => {
  if (!auth.currentUser) {
    throw new Error('Please login again.');
  }

  if (!['student', 'tutor'].includes(nextRole)) {
    throw new Error('Invalid role.');
  }

  const r = doc(db, 'users', auth.currentUser.uid);

  await updateDoc(r, {
    roleMode: nextRole
  });

  P(prev => ({
    ...prev,
    roleMode: nextRole
  }));
};
const saveProfile = async data => {
  if (!auth.currentUser) throw new Error('Please login again.');

  const r = doc(db, 'users', auth.currentUser.uid);

  const updated = {
    fullName: data.fullName,
    username: data.username,
    university: data.university,
    strongSubjects: data.strongSubjects || [],
    profileComplete: true
  };

  await updateDoc(r, updated);

  P(prev => ({ ...prev, ...updated }));
};
  const changeEmail = async (newEmail, currentPassword) => {
    const u = auth.currentUser;

    if (!u) throw new Error('Please login again.');

    const hasPassword = u.providerData.some(
      p => p.providerId === 'password'
    );

    const hasGoogle = u.providerData.some(
      p => p.providerId === 'google.com'
    );

    if (hasPassword) {
      if (!currentPassword) {
        throw new Error('Please enter your current password.');
      }

      const credential = EmailAuthProvider.credential(
        u.email,
        currentPassword
      );

      await reauthenticateWithCredential(u, credential);
    } else if (hasGoogle) {
      await reauthenticateWithPopup(u, googleProvider);
    } else {
      throw new Error('This account cannot change its email here.');
    }

    await updateEmail(u, newEmail);

    await updateDoc(doc(db, 'users', u.uid), {
      email: newEmail
    });

    P(prev => prev ? { ...prev, email: newEmail } : prev);
  };

  const changePassword = async (currentPassword, newPassword) => {
    const u = auth.currentUser;

    if (!u) throw new Error('Please login again.');

    const hasPassword = u.providerData.some(
      p => p.providerId === 'password'
    );

    if (!hasPassword) {
      throw new Error(
        'This account uses Google sign-in. Change your password through your Google Account.'
      );
    }

    const credential = EmailAuthProvider.credential(
      u.email,
      currentPassword
    );

    await reauthenticateWithCredential(u, credential);
    await updatePassword(u, newPassword);
  };

  const signup = async d => {
    const x = await createUserWithEmailAndPassword(
      auth,
      d.email,
      d.password
    );

    await updateProfile(x.user, {
      displayName: d.fullName
    });

    await ensure(x.user, d);
  };

 const signin = async (e, p) => {
  const x = await signInWithEmailAndPassword(auth, e, p);
  await ensure(x.user);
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
adminInfo,
isAdmin: adminInfo?.isAdmin === true,
isSuperAdmin: adminInfo?.isSuperAdmin === true,
adminLoading,
      signup,
      signin,
      google,
      switchRole,
      saveProfile,
      changeEmail,
      changePassword,
      logout: () => signOut(auth)
    }}>
      {children}
    </C.Provider>
  );
}
