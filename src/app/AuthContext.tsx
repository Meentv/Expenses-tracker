import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";

import { firebaseAuth, firebaseReady } from "../lib/firebase";

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  user: User | null;
  signIn(email: string, password: string): Promise<void>;
  signInWithGoogle(): Promise<void>;
  signUp(email: string, password: string): Promise<void>;
  signOutUser(): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  refreshUser(): Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = firebaseReady && firebaseAuth !== null;
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(configured);

  useEffect(() => {
    if (!firebaseAuth) return;
    return onAuthStateChanged(firebaseAuth, (nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    configured,
    loading,
    user,
    async signIn(email, password) {
      if (!firebaseAuth) throw new Error("Cloud sign-in is not configured yet.");
      await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
    },
    async signInWithGoogle() {
      if (!firebaseAuth) throw new Error("Cloud sign-in is not configured yet.");
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(firebaseAuth, provider);
    },
    async signUp(email, password) {
      if (!firebaseAuth) throw new Error("Cloud sign-in is not configured yet.");
      const credential = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
      await sendEmailVerification(credential.user);
    },
    async signOutUser() {
      if (firebaseAuth) await signOut(firebaseAuth);
    },
    async sendPasswordReset(email) {
      if (!firebaseAuth) throw new Error("Cloud sign-in is not configured yet.");
      await sendPasswordResetEmail(firebaseAuth, email.trim());
    },
    async refreshUser() {
      if (firebaseAuth?.currentUser) {
        await reload(firebaseAuth.currentUser);
        setUser(firebaseAuth.currentUser);
        return firebaseAuth.currentUser.emailVerified;
      }
      return false;
    },
  }), [configured, loading, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider.");
  return value;
}
