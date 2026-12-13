/**
 * Le due cose che il pannello chiede al server: la sessione del titolare e
 * l'indirizzo che riceve gli avvisi delle prenotazioni.
 *
 * La sessione la apre il server con un cookie HttpOnly; `/api/settings`
 * accetta solo chi ce l'ha. In sviluppo `vite.config.ts` emula le due rotte.
 */

/** true se la password apre la sessione sul server. */
export async function serverLogin(password: string) {
  try {
    const response = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = (await response.json().catch(() => null)) as { ok?: boolean } | null;
    return response.ok && data?.ok === true;
  } catch {
    return false;
  }
}

export async function serverLogout() {
  try {
    await fetch('/api/admin', { method: 'DELETE' });
  } catch {
    // il cookie scade da solo
  }
}

export type NotifyEmailResult =
  | { ok: true; notifyEmail: string }
  | { ok: false; error: string };

const readNotifyResult = async (response: Response): Promise<NotifyEmailResult> => {
  const data = (await response.json().catch(() => ({}))) as {
    notifyEmail?: string;
    error?: string;
  };
  if (!response.ok) return { ok: false, error: data.error ?? 'request_failed' };
  return { ok: true, notifyEmail: data.notifyEmail ?? '' };
};

export async function loadNotifyEmail(): Promise<NotifyEmailResult> {
  try {
    return await readNotifyResult(await fetch('/api/settings'));
  } catch {
    return { ok: false, error: 'request_failed' };
  }
}

export async function saveNotifyEmail(email: string): Promise<NotifyEmailResult> {
  try {
    return await readNotifyResult(
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notifyEmail: email }),
      }),
    );
  } catch {
    return { ok: false, error: 'request_failed' };
  }
}
