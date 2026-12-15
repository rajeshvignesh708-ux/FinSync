/* =========================================================
   AUTHENTICATION CONTEXT & PROVIDER
   Specification: Multi-Tenant Identity Layer
   Manages Supabase Auth session, JWT tokens, user profile,
   and demo mode fallback.
   ========================================================= */

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  logoutUser,
  checkEmailVerification,
  devSimulateVerifyEmail,
  subscribeMockAuth,
  getCurrentMockUser,
} from "../firebase/authService";
import { supabase } from "../services/supabase";
import { mongoDataService } from "../services/mongoDataService";
import { FirestoreUserDocument } from "../types/firestore";
import { DEMO_MEMBERS } from "../data/seedData";

interface AuthContextType {
  user: any;
  userProfile: FirestoreUserDocument | null;
  loading: boolean;
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  reloadUser: () => Promise<boolean>;
  logout: () => Promise<void>;
  devSimulateVerify: () => Promise<void>;
  loginAsDemoMember: (memberId?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userProfile: null,
  loading: true,
  isAuthenticated: false,
  isEmailVerified: false,
  reloadUser: async () => false,
  logout: async () => {},
  devSimulateVerify: async () => {},
  loginAsDemoMember: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<FirestoreUserDocument | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [localVerifiedOverride, setLocalVerifiedOverride] = useState<boolean>(false);

  const buildProfile = (u: any, fallbackFamilyId?: string): FirestoreUserDocument => {
    const rawName = u.displayName || u.name || u.user_metadata?.full_name || u.email?.split('@')[0] || "Family Head";
    const nameParts = String(rawName).split(" ");
    const uid = u.uid || u.id;
    return {
      uid,
      firstName: nameParts[0] || "User",
      lastName: nameParts.slice(1).join(" ") || "",
      displayName: rawName,
      email: u.email || "",
      mobile: u.phoneNumber || u.phone || "",
      photoURL: u.photoURL || u.avatar_url || u.user_metadata?.avatar_url || "",
      emailVerified: Boolean(u.emailVerified ?? u.email_verified ?? true),
      familyId: u.familyId || u.active_family_id || fallbackFamilyId || `family_${String(uid).slice(0, 8)}`,
      status: "active",
      createdAt: u.createdAt || u.created_at || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  };

  useEffect(() => {
    let active = true;

    async function initAuthSession() {
      // 1. Check MongoDB Backend JWT Session first
      const mongoToken = localStorage.getItem("ffs_auth_token");
      if (mongoToken) {
        try {
          const res = await mongoDataService.getProfile();
          if (active && res?.user) {
            const formatted = {
              ...res.user,
              uid: res.user.id,
              displayName: res.user.name,
              emailVerified: Boolean(res.user.email_verified),
              familyId: res.user.active_family_id,
              reload: async () => {},
            };
            setUser(formatted);
            setUserProfile(buildProfile(formatted));
            setLoading(false);
            return;
          }
        } catch {
          // Token expired or backend offline, continue to fallback
        }
      }

      // 2. Check Supabase session
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (active && session && session.user) {
          const sbUser = session.user;
          setUser(sbUser);
          setUserProfile(buildProfile(sbUser));
          setLoading(false);
          return;
        }
      } catch {
        // Ignore Supabase fallback errors
      }

      // 3. Fallback to local mock / demo user
      if (active) {
        const initialMock = getCurrentMockUser();
        if (initialMock) {
          setUser(initialMock);
          setUserProfile(buildProfile(initialMock));
        }
        setLoading(false);
      }
    }

    initAuthSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session && session.user) {
        setUser(session.user);
        setUserProfile(buildProfile(session.user));
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setUserProfile(null);
      }
    });

    const unsubMock = subscribeMockAuth((mockUser) => {
      setUser(mockUser);
      setUserProfile(mockUser ? buildProfile(mockUser) : null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
      unsubMock();
    };
  }, []);

  const reloadUser = async (): Promise<boolean> => {
    try {
      const verified = await checkEmailVerification();
      if (verified) {
        setLocalVerifiedOverride(true);
      }
      return verified;
    } catch (err) {
      console.error("Failed to reload user:", err);
      return false;
    }
  };

  const devSimulateVerify = async (): Promise<void> => {
    if (!user) return;
    setLocalVerifiedOverride(true);
    await devSimulateVerifyEmail(user.uid || user.id);
    if (userProfile) {
      setUserProfile((prev) => (prev ? { ...prev, emailVerified: true } : null));
    }
  };

  const logout = async (): Promise<void> => {
    await logoutUser();
    setUser(null);
    setUserProfile(null);
    setLocalVerifiedOverride(false);
  };

  const loginAsDemoMember = async (memberId: string = 'mem-raj'): Promise<void> => {
    const member = DEMO_MEMBERS.find(m => m.id === memberId) || DEMO_MEMBERS[0];
    const demoUser = {
      uid: member.user_id,
      email: member.user.email,
      displayName: member.user.name,
      emailVerified: true,
      phoneNumber: "+91 98765 43210",
      photoURL: member.user.avatar_url || "",
      role: member.role,
      reload: async () => {},
    };

    localStorage.setItem("ffs_current_mock_user", JSON.stringify(demoUser));
    localStorage.setItem("ffs_demo_v2_active_member_id", JSON.stringify(member.id));
    localStorage.setItem("ffs_demo_v2_is_demo_mode", JSON.stringify(true));

    setUser(demoUser);
    const nameParts = member.user.name.split(" ");
    setUserProfile({
      uid: member.user_id,
      firstName: nameParts[0] || "User",
      lastName: nameParts.slice(1).join(" ") || "",
      displayName: member.user.name,
      email: member.user.email,
      mobile: "+91 98765 43210",
      photoURL: member.user.avatar_url || "",
      emailVerified: true,
      familyId: "fam-demo-001",
      status: "active",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setLocalVerifiedOverride(true);
  };

  const isEmailVerified = Boolean(
    localVerifiedOverride ||
    (user && (user.email_confirmed_at || user.emailVerified)) ||
    (userProfile && userProfile.emailVerified)
  );

  const isAuthenticated = Boolean(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        isAuthenticated,
        isEmailVerified,
        reloadUser,
        logout,
        devSimulateVerify,
        loginAsDemoMember,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
