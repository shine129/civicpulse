import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

interface AuthContextValue {
  configured: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isStaff: boolean;
  isOfficer: boolean;
  refreshProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (values: {
    fullName: string;
    username: string;
    email: string;
    password: string;
  }) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  updateProfile: (values: { full_name: string }) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Every new account starts as a citizen. Only administrators can change it. */
const DEFAULT_ROLE = 'citizen';

async function loadProfileForUser(user: User): Promise<Profile | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) throw error;
  if (data) return data as Profile;

  // Safety net: if the signup trigger did not create a row, create a citizen profile.
  const fallbackName =
    (user.user_metadata?.full_name as string | undefined) ?? user.email?.split('@')[0] ?? 'Citizen';
  const { data: created, error: createError } = await supabase
    .from('profiles')
    .insert({
      id: user.id,
      username: (user.user_metadata?.username as string | undefined) ?? null,
      full_name: fallbackName,
      email: user.email ?? '',
      role: DEFAULT_ROLE,
    })
    .select('*')
    .single();
  if (createError) throw createError;
  return created as Profile;
}

type AuthErrorShape = { code?: unknown; message?: unknown };

function readError(error: unknown) {
  const source = (typeof error === 'object' && error !== null ? error : {}) as AuthErrorShape;
  const code = String(source.code ?? '');
  const message = String(source.message ?? '');
  return { code, text: `${code} ${message}`.toLowerCase() };
}

/** Turns a Supabase sign-in error into one sentence a first-time user understands. */
function signInErrorMessage(error: unknown): Error {
  const { code, text } = readError(error);

  if (code === 'invalid_credentials' || text.includes('invalid login credentials')) {
    return new Error('Incorrect email or password. Please check both and try again.');
  }
  if (code === 'email_not_confirmed' || text.includes('email not confirmed')) {
    return new Error(
      'This account has not confirmed its email yet. Confirm your address, then sign in again.',
    );
  }
  if (code === 'over_request_rate_limit' || text.includes('too many requests')) {
    return new Error('Too many sign-in attempts. Please wait a few minutes and try again.');
  }
  return error instanceof Error ? error : new Error('Could not sign in. Please try again.');
}

/** Turns a Supabase signup error into one sentence a first-time user understands. */
function signUpErrorMessage(error: unknown): Error {
  const { code, text } = readError(error);

  if (text.includes('invalid_username')) {
    return new Error(
      'Usernames must be 3–20 characters using letters, numbers, dots, underscores or hyphens.',
    );
  }
  if (code === '23505' || text.includes('username_taken') || text.includes('profiles_username_unique')) {
    return new Error('That username is already taken. Please choose another one.');
  }
  if (
    text.includes('user_already_exists') ||
    text.includes('email_exists') ||
    text.includes('already registered')
  ) {
    return new Error(
      'An account with this email already exists. Sign in instead, or use “Forgot password”.',
    );
  }
  if (code === 'email_address_invalid') {
    return new Error('That email address was rejected. Please use a valid address such as you@gmail.com.');
  }
  if (code === 'email_address_not_authorized') {
    return new Error(
      'This project cannot send email to that address yet. Use another address or ask the site owner to configure custom email (SMTP).',
    );
  }
  if (code === 'over_email_send_rate_limit') {
    return new Error(
      'The project has reached its email sending limit, so the account was not created. Ask the owner to turn off “Confirm email” (Authentication → Providers → Email), then try again.',
    );
  }
  if (code === 'over_request_rate_limit') {
    return new Error('Too many attempts. Please wait a few minutes and try again.');
  }
  if (code === 'weak_password' || text.includes('password should be')) {
    return new Error('That password is too weak. Use at least 8 characters with a letter and a number.');
  }
  if (code === 'signup_disabled') {
    return new Error('New sign-ups are currently disabled for this project.');
  }
  if (text.includes('database error saving new user')) {
    return new Error(
      'We could not create your profile. Please try again — if it keeps happening, the site administrator needs to run the auth setup migration.',
    );
  }
  return error instanceof Error ? error : new Error('Could not create your account. Please try again.');
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  const applySession = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession);
    setUser(nextSession?.user ?? null);
    if (!nextSession?.user) {
      setProfile(null);
      setLoading(false);
      return;
    }
    try {
      const nextProfile = await loadProfileForUser(nextSession.user);
      setProfile(nextProfile);
    } catch {
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    const supabase = getSupabase();
    let cancelled = false;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!cancelled) void applySession(data.session);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (!nextSession?.user) {
        setProfile(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      // Defer so Supabase auth internals are never called inside the callback.
      window.setTimeout(() => {
        void applySession(nextSession);
      }, 0);
    });

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, [applySession]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const nextProfile = await loadProfileForUser(user);
    setProfile(nextProfile);
  }, [user]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { data, error } = await getSupabase().auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) throw signInErrorMessage(error);
      if (!data.session) {
        throw new Error('Sign in did not create a session. Please try again.');
      }
      // Update React state before callers navigate, so the route guard does not
      // bounce a freshly signed-in user back to /login.
      await applySession(data.session);
    },
    [applySession],
  );

  const signUp = useCallback(
    async (values: { fullName: string; username: string; email: string; password: string }) => {
      const normalizedUsername = values.username.trim().toLowerCase();
      const normalizedEmail = values.email.trim().toLowerCase();

      // Friendly pre-check so a duplicate username produces a precise message.
      // The function only returns a boolean — never an email or profile row — and
      // the unique index is still the real guarantee. If migrations have not been
      // run yet, skip the pre-check instead of blocking registration.
      const { data: usernameAvailable, error: lookupError } = await getSupabase().rpc(
        'is_username_available',
        { p_username: normalizedUsername },
      );
      if (lookupError && lookupError.code !== 'PGRST202' && lookupError.code !== '42883') {
        throw lookupError;
      }
      if (usernameAvailable === false) {
        throw new Error('That username is already taken. Please choose another one.');
      }

      const { data, error } = await getSupabase().auth.signUp({
        email: normalizedEmail,
        password: values.password,
        options: {
          data: {
            full_name: values.fullName.trim(),
            username: normalizedUsername,
          },
        },
      });
      if (error) throw signUpErrorMessage(error);

      // With email confirmation disabled Supabase returns a session immediately.
      if (data.session) {
        await applySession(data.session);
        return { needsConfirmation: false };
      }
      return { needsConfirmation: true };
    },
    [applySession],
  );

  const signOut = useCallback(async () => {
    const { error } = await getSupabase().auth.signOut();
    if (error) throw error;
    setProfile(null);
    setSession(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (values: { full_name: string }) => {
      if (!user) throw new Error('You must be signed in to update your profile.');
      const { data, error } = await getSupabase()
        .from('profiles')
        .update({ full_name: values.full_name.trim() })
        .eq('id', user.id)
        .select('*')
        .single();
      if (error) throw error;
      setProfile(data as Profile);
    },
    [user],
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    const { error } = await getSupabase().auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      session,
      user,
      profile,
      loading,
      isAdmin: profile?.role === 'admin' || profile?.role === 'super_admin',
      isSuperAdmin: profile?.role === 'super_admin',
      isStaff: profile?.role === 'staff',
      isOfficer:
        profile?.role === 'admin' || profile?.role === 'staff' || profile?.role === 'super_admin',
      refreshProfile,
      signIn,
      signUp,
      signOut,
      updateProfile,
      sendPasswordReset,
    }),
    [
      session,
      user,
      profile,
      loading,
      refreshProfile,
      signIn,
      signUp,
      signOut,
      updateProfile,
      sendPasswordReset,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
