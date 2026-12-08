'use client';

import { useEffect, useState } from 'react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { WelcomeView } from '@/components/welcome/WelcomeView';
import {
  firstName,
  greetingFor,
  hasSeenWelcomeToday,
  markWelcomeSeen,
  safeNext,
} from '@/lib/welcome';

// Tempo que o ecrã fica visível depois da sequência de entrada (3,2 s).
const AUTO_CONTINUE_MS = 5500;

export default function WelcomePage() {
  const { data: user, isError } = useCurrentUser();
  const [next, setNext] = useState('/dashboard');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setNext(safeNext(new URLSearchParams(window.location.search).get('next')));
    setReady(true);
  }, []);

  // Já viu hoje (ou não há sessão utilizável): segue directo para o destino.
  useEffect(() => {
    if (!ready) return;
    if (isError) {
      window.location.replace(next);
      return;
    }
    if (user && hasSeenWelcomeToday(user.id)) window.location.replace(next);
  }, [ready, user, isError, next]);

  const show = ready && user && !hasSeenWelcomeToday(user.id);

  useEffect(() => {
    if (!show || !user) return;
    markWelcomeSeen(user.id);
    const t = setTimeout(() => window.location.replace(next), AUTO_CONTINUE_MS);
    return () => clearTimeout(t);
  }, [show, user, next]);

  if (!show || !user)
    return <div style={{ minHeight: '100vh', background: '#041a4a' }} />;

  return (
    <WelcomeView
      fullName={user.fullName}
      firstName={firstName(user.fullName)}
      avatarUrl={user.avatarUrl ?? undefined}
      greeting={greetingFor()}
      onContinue={() => window.location.replace(next)}
    />
  );
}
