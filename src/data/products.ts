import type { Product } from '../types';

export const seedProducts: Product[] = [
  // -------------------------------------------------- VETRINA DI NATALE
  {
    id: 'panettone-zafferano-albicocche',
    name: 'Panettone zafferano e albicocche',
    location: 'vetrina',
    price: 34,
    unit: 'cad.',
    tag: 'Zafferano in infusione, albicocche candite',
    description:
      'Zafferano in infusione e albicocche candite a cubetti: mollica gialla e profumata, con qualche goccia di fondente a contrasto.',
    ingredients: ['Farina tipo 0', 'Burro', 'Tuorlo d\u2019uovo', 'Zucchero', 'Zafferano', 'Albicocche candite', 'Cioccolato fondente', 'Lievito madre'],
    image: '/images/panettoni/zafferano-albicocche.webp',
  },
  {
    id: 'panettone-tradizionale',
    name: 'Panettone tradizionale',
    location: 'vetrina',
    price: 28,
    unit: 'cad.',
    tag: 'Canditi d\u2019arancia e uvetta',
    description:
      'Il panettone di casa: burro, uova fresche e lievito madre, con canditi d\u2019arancia e uvetta sultanina. Lievitazione naturale di trentasei ore.',
    ingredients: ['Farina tipo 0', 'Burro', 'Tuorlo d\u2019uovo', 'Zucchero', 'Uvetta sultanina', 'Scorza d\u2019arancia candita', 'Lievito madre', 'Vaniglia'],
    image: '/images/panettoni/tradizionale.webp',
  },
  {
    id: 'panettone-mango-cioccolato',
    name: 'Panettone mango e cioccolato fondente del Venezuela',
    location: 'vetrina',
    price: 30,
    unit: 'cad.',
    tag: 'Mango candito, fondente del Venezuela',
    description:
      'Mango candito a pezzi e cioccolato fondente del Venezuela in scaglie: mollica dorata, finale amarognolo che tiene il dolce.',
    ingredients: ['Farina tipo 0', 'Burro', 'Tuorlo d\u2019uovo', 'Zucchero', 'Mango candito', 'Cioccolato fondente del Venezuela', 'Lievito madre'],
    image: '/images/panettoni/mango-cioccolato.webp',
  },
  {
    id: 'panettone-mela-cannella-noci',
    name: 'Panettone mela, cannella e noci',
    location: 'vetrina',
    price: 32,
    unit: 'cad.',
    tag: 'Mele, cannella e noci tostate',
    description:
      'Mele a cubetti, cannella in stecche e noci tostate: l\u2019impasto resta umido e il profumo ricorda una crostata appena sfornata.',
    ingredients: ['Farina tipo 0', 'Burro', 'Tuorlo d\u2019uovo', 'Zucchero', 'Mele', 'Noci', 'Cannella', 'Lievito madre'],
    image: '/images/panettoni/mela-cannella-noci.webp',
  },
  {
    id: 'panettone-triplo-cioccolato',
    name: 'Panettone al triplo cioccolato',
    location: 'vetrina',
    price: 32,
    unit: 'cad.',
    tag: 'Fondente, latte e bianco in gocce',
    description:
      'Gocce di cioccolato fondente, al latte e bianco in un impasto al cacao: mollica scura, golosa, per chi non ama i canditi.',
    ingredients: ['Farina tipo 0', 'Burro', 'Tuorlo d\u2019uovo', 'Zucchero', 'Cioccolato fondente', 'Cioccolato al latte', 'Cioccolato bianco', 'Cacao', 'Lievito madre'],
    image: '/images/panettoni/triplo-cioccolato.webp',
  },

  // ---------------------------------------------------------------- BANCO
  {
    id: 'cornetti-burro',
    name: 'Cornetti al burro',
    location: 'bancone',
    price: 1.5,
    unit: 'cad.',
    tag: 'Appena sfornati',
    description:
      'Sfoglia a più giri, lievitata lentamente tutta la notte e sfornata a più riprese durante la mattina. Croccante fuori, morbida dentro.',
    ingredients: ['Farina tipo 0', 'Burro', 'Latte fresco', 'Uova', 'Zucchero', 'Lievito madre'],
    image: '/images/products/cornetti-burro.jpg',
  },
  {
    id: 'cannoli-siciliani',
    name: 'Cannoli siciliani',
    location: 'bancone',
    price: 2.5,
    unit: 'cad.',
    description:
      'Scorza croccante riempita al momento con ricotta di pecora setacciata, zucchero e granella di pistacchio.',
    ingredients: ['Farina', 'Ricotta di pecora', 'Zucchero', 'Pistacchio', 'Scorza d\u2019arancia candita'],
    image: '/images/products/cannoli-siciliani.jpg',
  },
  {
    id: 'bocconotti-abruzzesi',
    name: 'Bocconotti abruzzesi',
    location: 'bancone',
    price: 2,
    unit: 'cad.',
    description:
      'Piccoli gusci di frolla con un cuore di crema e cioccolato fondente, spolverati di zucchero a velo. Il dolce della tradizione abruzzese.',
    ingredients: ['Farina', 'Burro', 'Uova', 'Crema pasticcera', 'Cioccolato fondente', 'Zucchero a velo'],
    image: '/images/products/bocconotti-abruzzesi.jpg',
  },
  {
    id: 'sfogliatelle-ricce',
    name: 'Sfogliatelle ricce',
    location: 'bancone',
    price: 2.5,
    unit: 'cad.',
    description:
      'Sfoglia a conchiglia sfogliata a mano, ripiena di ricotta, semolino e canditi. Va mangiata ancora tiepida.',
    ingredients: ['Pasta sfoglia riccia', 'Ricotta', 'Semolino', 'Canditi', 'Zucchero'],
    image: '/images/products/sfogliatelle-ricce.jpg',
  },
  {
    id: 'maritozzi-panna',
    name: 'Maritozzi con la panna',
    location: 'bancone',
    price: 2.5,
    unit: 'cad.',
    description:
      'Brioche romana morbida e appena zuccherata, aperta e farcita con abbondante panna montata fresca.',
    ingredients: ['Farina', 'Burro', 'Uova', 'Latte', 'Zucchero', 'Panna fresca'],
    image: '/images/products/maritozzi-panna.jpg',
  },
  {
    id: 'bigne-glassati',
    name: 'Bignè glassati',
    location: 'bancone',
    price: 1.2,
    unit: 'cad.',
    description:
      'Pasta choux leggera con crema pasticcera e glassa colorata: i pasticcini che piacciono ai bambini.',
    ingredients: ['Pasta choux', 'Crema pasticcera', 'Glassa', 'Burro', 'Uova'],
    image: '/images/products/bigne-glassati.jpg',
  },

  // ----------------------------------------------------------------- FRIGO
  {
    id: 'torta-chantilly',
    name: 'Torta Chantilly ai frutti di bosco',
    location: 'freezer',
    price: 28,
    unit: 'intera',
    tag: 'Da ordinare',
    description:
      'Pan di Spagna soffice, crema chantilly e frutti di bosco freschi. Da tenere in frigo e servire fredda, con almeno un giorno di preavviso.',
    ingredients: ['Pan di Spagna', 'Panna montata', 'Crema chantilly', 'Frutti di bosco', 'Zucchero'],
    image: '/images/products/torta-chantilly.webp',
  },
  {
    id: 'torta-sacher',
    name: 'Torta Sacher',
    location: 'freezer',
    price: 26,
    unit: 'intera',
    description:
      'Cioccolato fondente, confettura di albicocche e glassa lucida: la torta che non delude mai, per compleanni e occasioni.',
    ingredients: ['Cioccolato fondente', 'Burro', 'Uova', 'Zucchero', 'Farina', 'Confettura di albicocche'],
    image: '/images/products/torta-sacher.webp',
  },
  {
    id: 'tiramisu-teglia',
    name: 'Tiramisù',
    location: 'freezer',
    price: 22,
    unit: 'teglia',
    description:
      'La teglia classica da otto porzioni: savoiardi inzuppati nell\u2019espresso, crema al mascarpone e cacao amaro.',
    ingredients: ['Savoiardi', 'Mascarpone', 'Caffè espresso', 'Uova', 'Zucchero', 'Cacao amaro'],
    image: '/images/products/tiramisu-teglia.webp',
  },
  {
    id: 'cheesecake-frutti-rossi',
    name: 'Cheesecake ai frutti rossi',
    location: 'freezer',
    price: 24,
    unit: 'intera',
    description:
      'Base croccante di biscotti, crema al formaggio fresco e coulis di frutti rossi. Si conserva in frigo e si serve fredda.',
    ingredients: ['Biscotti', 'Formaggio fresco', 'Panna', 'Frutti rossi', 'Zucchero'],
    image: '/images/products/cheesecake-frutti-rossi.webp',
  },
  {
    id: 'semifreddo-confetti',
    name: 'Semifreddo ai confetti di Sulmona',
    location: 'freezer',
    price: 24,
    unit: 'intero',
    description:
      'Semifreddo alla panna con confetti di Sulmona e canditi: il dolce della tradizione locale, servito freddo.',
    ingredients: ['Panna', 'Confetti di Sulmona', 'Mandorle', 'Canditi', 'Zucchero'],
    image: '/images/products/semifreddo-confetti.webp',
  },
  {
    id: 'mousse-monoporzione',
    name: 'Mousse monoporzione',
    location: 'freezer',
    price: 3.5,
    unit: 'cad.',
    description:
      'Mousse ai frutti rossi in monoporzione, con base croccante e frutta fresca. Il dolce al cucchiaio da prendere all\u2019ultimo momento.',
    ingredients: ['Panna', 'Frutti rossi', 'Mascarpone', 'Biscotto', 'Zucchero'],
    image: '/images/products/mousse-monoporzione.webp',
  },
];
