// context/AuthContext.js
//
// Sigue el mismo patrón que tus otros contexts (HabitsContext, FinanceContext...).
// Envuelve la app con <AuthProvider> por fuera del Stack navigator, junto a los
// demás providers.
//
// Qué guarda en la nube (tabla "profiles" en Supabase, no solo en auth.users):
//   - name
//   - email (ya lo gestiona Supabase Auth internamente también)
//
// SQL para crear la tabla en Supabase (pestaña SQL Editor, ejecutar una vez):
//
//   create table profiles (
//     id uuid references auth.users on delete cascade primary key,
//     name text,
//     email text,
//     created_at timestamp with time zone default now()
//   );
//
//   alter table profiles enable row level security;
//
//   create policy "Los usuarios pueden ver su propio perfil"
//     on profiles for select using (auth.uid() = id);
//
//   create policy "Los usuarios pueden editar su propio perfil"
//     on profiles for update using (auth.uid() = id);
//
//   create policy "Los usuarios pueden crear su propio perfil"
//     on profiles for insert with check (auth.uid() = id);
//
// Esto es lo que hace que "el usuario pueda borrar sus datos": añade más abajo
// una policy "delete" igual a las de arriba si quieres permitir borrado directo,
// o mejor, expón un botón en Ajustes que llame a deleteAccount() (ver abajo).

import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../utils/supabaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null); // { id, name, email }
  const [loading, setLoading] = useState(true);

  // Al arrancar la app: ¿hay ya una sesión guardada (aunque hayamos reinstalado
  // y vuelto a iniciar sesión, o simplemente reabierto la app)?
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) fetchProfile(session.user.id);
      else setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (!error) setProfile(data);
    setLoading(false);
  };

  // Registro con nombre + correo + contraseña.
  //
  // El nombre se envía como "user metadata" dentro del propio signUp.
  // La fila en "profiles" la crea automáticamente un trigger en la base
  // de datos (ver create_profile_trigger.sql) en el mismo instante en que
  // se crea el usuario en auth.users — así no dependemos de si hay sesión
  // activa justo después del registro (con confirmación de email activada,
  // no la hay todavía, y un insert hecho desde el cliente fallaría por RLS).
  const signUp = async ({ name, email, password }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    return { data, error };
  };

  const signIn = async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    return { data, error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  // Actualizar nombre desde Ajustes.
  const updateProfile = async ({ name }) => {
    if (!session?.user) return { error: 'No hay sesión activa' };
    const { data, error } = await supabase
      .from('profiles')
      .update({ name })
      .eq('id', session.user.id)
      .select()
      .single();
    if (!error) setProfile(data);
    return { data, error };
  };

  // Borrar cuenta y datos. Nota: por seguridad, Supabase no deja borrar
  // auth.users directamente desde el cliente con la anon key; lo habitual
  // es llamar a una Supabase Edge Function con permisos de administrador
  // que borre el usuario. De momento esto borra el perfil (y, si tienes
  // "on delete cascade" en tus otras tablas relacionadas con profiles,
  // se borrará todo lo asociado). Si quieres, en otro momento te preparo
  // la Edge Function para el borrado completo de la cuenta de auth.
  const deleteAccount = async () => {
    if (!session?.user) return { error: 'No hay sesión activa' };
    const { error } = await supabase.from('profiles').delete().eq('id', session.user.id);
    if (!error) await signOut();
    return { error };
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        isLoggedIn: !!session,
        signUp,
        signIn,
        signOut,
        updateProfile,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);