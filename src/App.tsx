import { useEffect } from 'react';
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ShopProvider } from './store/ShopContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Home } from './pages/Home';
import { Counter } from './pages/Counter';
import { Freezer } from './pages/Freezer';
import { Checkout } from './pages/Checkout';
import { Success } from './pages/Success';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { NicheShowcase } from './components/NicheShowcase';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <section className="notfound">
      <p className="kicker">404</p>
      <h1>Questa pagina non esiste</h1>
      <p>Forse il dolce che cercavi è già finito. Torna alla vetrina.</p>
      <Link to="/" className="btn btn--primary">
        Torna alla home
      </Link>
    </section>
  );
}

function Shell() {
  const { pathname } = useLocation();
  const isBare = pathname.startsWith('/dashboard');
  const section = pathname.split('/')[1] || 'home';

  return (
    <div className="app">
      {!isBare && <Navbar />}
      <main
        key={section}
        className={isBare ? 'app__main app__main--bare page-enter' : 'app__main page-enter'}
      >
        <Routes>
          <Route path="/" element={<NicheShowcase />} />
          <Route path="/bancone" element={<Counter />} />
          <Route path="/freezer" element={<Freezer />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/prenotazione/:id" element={<Success />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard/*" element={<Dashboard />} />
          <Route path="/pasticceria" element={<Home />} />
          <Route path="/vetrina" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!isBare && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ShopProvider>
        <ScrollToTop />
        <Shell />
      </ShopProvider>
    </HashRouter>
  );
}
