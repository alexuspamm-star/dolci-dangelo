import type { Reservation } from './types';

/**
 * Avviso al titolare per una nuova prenotazione.
 *
 * Manda l'ordine alla function `/api/reservation-email`, che spedisce l'email
 * all'indirizzo salvato dalla dashboard nello store del server: il browser non
 * sceglie il destinatario. Se la function non c'è (vite dev) o il server non è
 * configurato, non succede nulla: la prenotazione è già salvata e l'email è
 * solo un avviso.
 */
export async function notifyReservation(reservation: Reservation) {
  try {
    await fetch('/api/reservation-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reservation }),
    });
  } catch {
    // senza rete l'email salta, la prenotazione resta valida
  }
}
