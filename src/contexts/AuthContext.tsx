import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type SubscriptionTier = 'free' | 'pro' | 'enterprise';
type AppRole = 'admin' | 'moderator' | 'user';

interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  theme: string;
  animations_enabled: boolean;
  sounds_enabled: boolean;
  subscription_tier: SubscriptionTier;
  subscription_expires_at: string | null;
  is_lifetime_subscription: boolean;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: AppRole | null;
  loading: boolean;
  // Helper booleans
  isAdmin: boolean;
  hasProAccess: boolean;
  hasEnterpriseAccess: boolean;
  isLifetime: boolean;
  subscriptionTier: SubscriptionTier;
  // Methods
  signUp: (email: string, password: string, displayName?: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: Error | null }>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (!error && data) {
      setProfile(data as Profile);
    }
  };

  const fetchRole = async (userId: string) => {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);

    if (error) return;

    const roles = (data ?? []).map((r) => r.role as AppRole);

    // Prefer the most privileged role if multiple are present
    if (roles.includes("admin")) {
      setRole("admin");
      return;
    }
    if (roles.includes("moderator")) {
      setRole("moderator");
      return;
    }
    if (roles.includes("user")) {
      setRole("user");
      return;
    }

    setRole(null);
  };

  const refreshAuth = async () => {
    if (!user) return;

    setLoading(true);
    try {
      await Promise.all([fetchProfile(user.id), fetchRole(user.id)]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const hydrateFromSession = async (nextSession: Session | null) => {
      if (!isMounted) return;

      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (!nextSession?.user) {
        setProfile(null);
        setRole(null);
        setLoading(false);
        return;
      }

      try {
        await Promise.all([
          fetchProfile(nextSession.user.id),
          fetchRole(nextSession.user.id),
        ]);
      } catch (err) {
        console.error("Error hydrating auth:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    // Set up auth state listener
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      // Don't await here - just trigger hydration
      hydrateFromSession(nextSession);
    });

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      hydrateFromSession(session);
    }).catch((err) => {
      console.error("Error getting session:", err);
      if (isMounted) setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, displayName?: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          display_name: displayName || email.split("@")[0],
        },
      },
    });
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    return { error };
  };

  const signOut = async () => {
    // Clean up active session before signing out
    const sessionFingerprint = sessionStorage.getItem('session_fingerprint');
    if (sessionFingerprint) {
      await supabase
        .from('active_sessions')
        .delete()
        .eq('session_id', sessionFingerprint);
      sessionStorage.removeItem('session_fingerprint');
    }
    
    await supabase.auth.signOut();
    setProfile(null);
    setRole(null);
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) return { error: new Error("Not authenticated") };

    const { error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("user_id", user.id);

    if (!error) {
      setProfile((prev) => (prev ? { ...prev, ...updates } : null));
    }

    return { error };
  };

  // Compute derived values
  const isAdmin = role === 'admin';
  const subscriptionTier: SubscriptionTier = profile?.subscription_tier || 'free';
  const isLifetime = profile?.is_lifetime_subscription || false;
  
  // Check if subscription is active (not expired or lifetime)
  const isSubscriptionActive = () => {
    if (isLifetime) return true;
    if (!profile?.subscription_expires_at) return subscriptionTier === 'free';
    return new Date(profile.subscription_expires_at) > new Date();
  };

  const hasProAccess = isSubscriptionActive() && (subscriptionTier === 'pro' || subscriptionTier === 'enterprise');
  const hasEnterpriseAccess = isSubscriptionActive() && subscriptionTier === 'enterprise';

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        role,
        loading,
        isAdmin,
        hasProAccess,
        hasEnterpriseAccess,
        isLifetime,
        subscriptionTier,
        signUp,
        signIn,
        signInWithGoogle,
        signOut,
        updateProfile,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
