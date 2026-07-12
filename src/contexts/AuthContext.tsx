import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { getInstallationOwnerId } from "@/lib/database";

export type AuthUser = User & { id: string };

interface AuthContextType {
  user: AuthUser | null;
  session: unknown | null;
  loading: boolean;
  registrationOpen: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<unknown | null>(null);
  const [loading, setLoading] = useState(true);
  const [registrationOpen, setRegistrationOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      const [{ data }, ownerId] = await Promise.all([
        supabase.auth.getSession(),
        getInstallationOwnerId(),
      ]);

      if (!active) return;
      setSession(data.session);
      setUser((data.session?.user as AuthUser | undefined) ?? null);
      setRegistrationOpen(!ownerId);
      setLoading(false);
    };

    initialize().catch((error) => {
      console.error("Authentication initialization failed:", error);
      if (active) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setUser((nextSession?.user as AuthUser | undefined) ?? null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const ownerId = await getInstallationOwnerId();
      if (ownerId) {
        return { error: new Error("This AgencyOS installation already has an owner.") };
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) return { error };

      setRegistrationOpen(false);
      if (data.session?.user) setUser(data.session.user as AuthUser);
      return { error: null };
    } catch (error) {
      return { error: error instanceof Error ? error : new Error("Unable to create the owner account.") };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error };

      const ownerId = await getInstallationOwnerId();
      if (!ownerId || data.user.id !== ownerId) {
        await supabase.auth.signOut();
        return { error: new Error("This account is not the owner of this AgencyOS installation.") };
      }

      return { error: null };
    } catch (error) {
      return { error: error instanceof Error ? error : new Error("Unable to sign in.") };
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <AuthContext.Provider
      value={{ user, session, loading, registrationOpen, signUp, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
