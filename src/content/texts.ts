/**
 * Testi del sito modificabili dalla dashboard (pagina «Testi del sito»).
 *
 * Ogni voce ha una chiave stabile, il gruppo in cui compare nell'editor e il
 * testo di partenza. Le pagine leggono i testi con `useText()` (in
 * src/store/ShopContext.tsx): se il titolare non ha cambiato nulla vale il
 * testo di partenza qui sotto. I testi cambiati vivono nello stato del sito,
 * insieme a prodotti e orari.
 */
export interface TextField {
  key: string;
  group: string;
  /** Nome del campo nell'editor, in italiano semplice. */
  label: string;
  /** Testo di partenza. */
  value: string;
  /** Campo lungo: nell'editor diventa un riquadro di più righe. */
  long?: boolean;
}

export const TEXT_FIELDS: TextField[] = [
  /* --------------------------------------------------------------- home */
  {
    key: 'home.title',
    group: 'Home',
    label: 'Titolo grande',
    value: 'La pasticceria\ndi Sulmona.',
    long: true,
  },
  {
    key: 'home.intro',
    group: 'Home',
    label: 'Frase sotto il titolo',
    value:
      "Dal laboratorio al banco, ogni giorno: frolle, sfoglie e creme fatte a mano. Ordini i dolci online e passi a ritirarli all'orario che scegli.",
    long: true,
  },
  { key: 'home.cta', group: 'Home', label: 'Pulsante in alto', value: 'La vetrina di Natale' },
  { key: 'home.storyKicker', group: 'Home', label: 'Storia: occhiello', value: 'La nostra storia' },
  {
    key: 'home.storyQuote',
    group: 'Home',
    label: 'Storia: citazione',
    value: '«Un dolce buono si riconosce dal profumo, prima ancora che dal sapore.»',
    long: true,
  },
  { key: 'home.storySign', group: 'Home', label: 'Storia: firma', value: "— La famiglia D'Angelo" },
  {
    key: 'home.storyBody',
    group: 'Home',
    label: 'Storia: racconto',
    value:
      'Nel nostro laboratorio si impastano ogni mattina frolle, sfoglie e creme, con burro, uova fresche e materie prime del territorio. Il banco raccoglie quello che esce dal forno, il frigo custodisce torte e dolci al cucchiaio.\n\nCon la prenotazione online scegli cosa mettere da parte e quando passare a ritirarlo: in negozio trovi il tuo ordine già pronto, senza code.',
    long: true,
  },
  { key: 'home.hoursKicker', group: 'Home', label: 'Orari: occhiello', value: 'Orari di apertura' },
  { key: 'home.hoursTitle', group: 'Home', label: 'Orari: titolo', value: 'Quando passare' },
  { key: 'home.contactsKicker', group: 'Home', label: 'Contatti: occhiello', value: 'Dove trovarci' },
  { key: 'home.contactsTitle', group: 'Home', label: 'Contatti: titolo', value: 'Contatti' },
  {
    key: 'home.contactsNote',
    group: 'Home',
    label: 'Contatti: nota sul pagamento',
    value:
      "Si paga al ritiro in pasticceria. Le prenotazioni si possono fare fino a 30 minuti prima dell'orario scelto.",
    long: true,
  },

  /* ---------------------------------------------------- vetrina di Natale */
  { key: 'vetrina.title1', group: 'Vetrina di Natale', label: 'Titolo, riga 1', value: 'Il Natale' },
  { key: 'vetrina.title2', group: 'Vetrina di Natale', label: 'Titolo, riga 2', value: 'profuma' },
  {
    key: 'vetrina.title3',
    group: 'Vetrina di Natale',
    label: 'Titolo, riga 3 (corsivo)',
    value: "d'arte dolce",
  },
  {
    key: 'vetrina.cta',
    group: 'Vetrina di Natale',
    label: 'Pulsante del titolo',
    value: 'Scopri i panettoni',
  },
  {
    key: 'vetrina.pick',
    group: 'Vetrina di Natale',
    label: 'Titolo sopra i panettoni',
    value: 'Scegli il tuo panettone',
  },
  {
    key: 'vetrina.card',
    group: 'Vetrina di Natale',
    label: 'Scritta su ogni panettone',
    value: 'Scopri e acquista',
  },

  /* --------------------------------------------------------- banco e frigo */
  { key: 'banco.title', group: 'Banco e frigo', label: 'Banco: titolo', value: 'Il banco' },
  {
    key: 'banco.text',
    group: 'Banco e frigo',
    label: 'Banco: frase',
    value: 'Paste fresche del mattino. Tocca un vassoio per scegliere.',
    long: true,
  },
  {
    key: 'banco.other',
    group: 'Banco e frigo',
    label: 'Banco: pulsante verso il frigo',
    value: 'Vai al frigo',
  },
  { key: 'frigo.title', group: 'Banco e frigo', label: 'Frigo: titolo', value: 'Il frigo' },
  {
    key: 'frigo.text',
    group: 'Banco e frigo',
    label: 'Frigo: frase',
    value: 'Torte intere e dolci al cucchiaio. Tocca un ripiano per scegliere.',
    long: true,
  },
  {
    key: 'frigo.other',
    group: 'Banco e frigo',
    label: 'Frigo: pulsante verso il banco',
    value: 'Vai al banco',
  },

  /* ------------------------------------------------------------- carrello */
  { key: 'cart.button', group: 'Carrello', label: 'Pulsante del carrello', value: 'Carrello' },
  { key: 'cart.kicker', group: 'Carrello', label: 'Occhiello', value: 'Il tuo ordine' },
  { key: 'cart.title', group: 'Carrello', label: 'Titolo', value: 'Carrello' },
  {
    key: 'cart.empty',
    group: 'Carrello',
    label: 'Carrello vuoto',
    value: 'Il carrello è ancora vuoto.',
  },
  { key: 'cart.browse', group: 'Carrello', label: 'Pulsante «sfoglia»', value: 'Sfoglia la vetrina' },
  { key: 'cart.checkout', group: 'Carrello', label: 'Pulsante checkout', value: 'Vai al checkout' },
  {
    key: 'cart.note',
    group: 'Carrello',
    label: 'Nota con la consegna spenta',
    value: 'Paghi al ritiro in pasticceria · nessun costo di prenotazione',
    long: true,
  },
  {
    key: 'cart.noteDelivery',
    group: 'Carrello',
    label: 'Nota con la consegna accesa',
    value: 'Paghi al ritiro o alla consegna · nessun costo di prenotazione',
    long: true,
  },

  /* ------------------------------------------------------------- checkout */
  { key: 'checkout.title', group: 'Checkout', label: 'Titolo (solo ritiro)', value: 'Prenota il ritiro' },
  {
    key: 'checkout.titleDelivery',
    group: 'Checkout',
    label: 'Titolo (con consegna)',
    value: 'Prenota il tuo ordine',
  },
  {
    key: 'checkout.lede',
    group: 'Checkout',
    label: 'Frase (solo ritiro)',
    value:
      'Scegli il giorno in cui passare in pasticceria: ti aspettiamo negli orari di apertura. Paghi al ritiro.',
    long: true,
  },
  {
    key: 'checkout.ledeDelivery',
    group: 'Checkout',
    label: 'Frase (con consegna)',
    value:
      'Scegli il giorno e come ricevere l’ordine: passi in pasticceria oppure te lo portiamo a casa. Paghi quando lo ricevi.',
    long: true,
  },
  { key: 'checkout.day', group: 'Checkout', label: 'Titolo giorno (ritiro)', value: 'Giorno di ritiro' },
  {
    key: 'checkout.dayDelivery',
    group: 'Checkout',
    label: 'Titolo giorno (consegna)',
    value: 'Giorno di consegna',
  },
  { key: 'checkout.data', group: 'Checkout', label: 'Titolo dati cliente', value: 'I tuoi dati' },
  { key: 'checkout.summary', group: 'Checkout', label: 'Titolo riepilogo', value: 'Il tuo ordine' },
  {
    key: 'checkout.submit',
    group: 'Checkout',
    label: 'Pulsante di conferma',
    value: 'Conferma la prenotazione',
  },
  {
    key: 'checkout.note',
    group: 'Checkout',
    label: 'Nota sotto il pulsante',
    value: 'Nessun pagamento online · nessun costo di prenotazione',
    long: true,
  },

  /* -------------------------------------------------------------- conferma */
  {
    key: 'success.title',
    group: 'Conferma',
    label: 'Titolo (ritiro)',
    value: 'Ci vediamo in pasticceria',
  },
  {
    key: 'success.titleDelivery',
    group: 'Conferma',
    label: 'Titolo (consegna)',
    value: 'Ordine in consegna',
  },
  {
    key: 'success.lede',
    group: 'Conferma',
    label: 'Frase (ritiro)',
    value:
      'Grazie {nome}! Il tuo ordine è stato messo da parte. Passa a ritirarlo {data} negli orari di apertura e mostra il codice in cassa.',
    long: true,
  },
  {
    key: 'success.ledeDelivery',
    group: 'Conferma',
    label: 'Frase (consegna)',
    value: 'Grazie {nome}! Prepariamo il tuo ordine e lo portiamo a {indirizzo} {data}.',
    long: true,
  },

  /* ------------------------------------------------------------ recensioni */
  { key: 'reviews.kicker', group: 'Recensioni', label: 'Occhiello', value: 'Recensioni' },
  {
    key: 'reviews.title',
    group: 'Recensioni',
    label: 'Titolo',
    value: 'Le parole dei nostri clienti',
  },
  {
    key: 'reviews.formTitle',
    group: 'Recensioni',
    label: 'Titolo del modulo',
    value: 'Lascia una recensione',
  },
  {
    key: 'reviews.formLede',
    group: 'Recensioni',
    label: 'Frase del modulo',
    value: "Raccontaci com'è andata: il tuo parere aiuta la pasticceria a migliorare.",
    long: true,
  },
  {
    key: 'reviews.submit',
    group: 'Recensioni',
    label: 'Pulsante del modulo',
    value: 'Pubblica recensione',
  },

  /* ---------------------------------------------------------------- footer */
  {
    key: 'footer.text',
    group: 'Footer',
    label: 'Descrizione della pasticceria',
    value:
      'Pasticceria artigianale a Sulmona. Panettoni e dolci del laboratorio, da prenotare online e ritirare in negozio.',
    long: true,
  },
  { key: 'footer.nav', group: 'Footer', label: 'Titolo colonna «naviga»', value: 'Naviga' },
  { key: 'footer.hours', group: 'Footer', label: 'Titolo colonna «orari»', value: 'Orari' },
  { key: 'footer.contacts', group: 'Footer', label: 'Titolo colonna «contatti»', value: 'Contatti' },
  {
    key: 'footer.bottom',
    group: 'Footer',
    label: 'Riga in fondo',
    value: 'Prenotazioni online · ritiro in pasticceria',
  },
];

/** Testi di partenza, per chiave. */
export const DEFAULT_TEXTS: Record<string, string> = Object.fromEntries(
  TEXT_FIELDS.map((field) => [field.key, field.value]),
);

/** Gruppi nell'ordine in cui compaiono nell'editor. */
export const TEXT_GROUPS: string[] = TEXT_FIELDS.reduce<string[]>(
  (groups, field) => (groups.includes(field.group) ? groups : [...groups, field.group]),
  [],
);

/**
 * Riempie i segnaposto ({nome}, {data}, {indirizzo}) della frase.
 * Un segnaposto sconosciuto resta scritto com'è.
 */
export const fillText = (text: string, vars: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);
