import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isStaff: boolean;
  isConfigured: boolean;
  loading: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, username: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<Error | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setAuthError(supabaseConfigurationError);
      setLoading(false);
      return;
    }

    let active = true;
    let profileRequestId = 0;

    const fetchProfile = async (userId: string) => {
      const requestId = ++profileRequestId;
      try {
        const { data, error } = await client
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .maybeSingle();

        if (error) throw error;
        if (!data) throw new Error("No se encontró el perfil de esta cuenta.");
        if (!active || requestId !== profileRequestId) return;

        setProfile(data);
        setAuthError(null);
      } catch (error) {
        console.error("No se pudo cargar el perfil de Supabase.", error);
        if (active && requestId === profileRequestId) {
          setProfile(null);
          setAuthError(
            "No se pudo cargar el perfil. Comprueba que la migración de Supabase esté aplicada.",
          );
        }
      } finally {
        if (active && requestId === profileRequestId) setLoading(false);
      }
    };

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;

      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (!nextSession) {
        profileRequestId += 1;
        setProfile(null);
        setAuthError(null);
        setLoading(false);
        return;
      }

      if (event === "INITIAL_SESSION" || event === "SIGNED_IN" || event === "USER_UPDATED") {
        setProfile(null);
        setLoading(true);
        queueMicrotask(() => {
          if (active) void fetchProfile(nextSession.user.id);
        });
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signIn(email: string, password: string) {
    if (!supabase) return { error: new Error(supabaseConfigurationError) };

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  }

  async function signUp(email: string, password: string, username: string) {
    if (!supabase) return { error: new Error(supabaseConfigurationError) };

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username },
        emailRedirectTo: window.location.origin,
      },
    });
    return { error };
  }

  async function signOut() {
    if (!supabase) return new Error(supabaseConfigurationError);

    const { error } = await supabase.auth.signOut();
    return error;
  }

  const isStaff = profile?.role === "staff";

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        isStaff,
        isConfigured: isSupabaseConfigured,
        loading,
        authError,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
