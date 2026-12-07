import { useEffect, useState } from "react";
import { ApiError, getCurrentUser, signOut } from "./api.js";
import ClientsPage from "./pages/ClientsPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import MovementsPage from "./pages/MovementsPage.jsx";
import ProductsPage from "./pages/ProductsPage.jsx";

const sections = [
  { id: "productos", label: "Productos" },
  { id: "clientes", label: "Clientes" },
  { id: "movimientos", label: "Movimientos" },
];

function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState(() => window.location.hash.slice(1));
  const [notice, setNotice] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const authenticated = user !== null;
  const activeView = authenticated
    ? sections.some((section) => section.id === view)
      ? view
      : "productos"
    : "login";

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((error) => {
        if (!active) return;
        if (!(error instanceof ApiError && error.status === 401)) {
          setNotice({
            message: `No se pudo comprobar la sesión: ${error.message}`,
            type: "error",
          });
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    const handleHashChange = () => setView(window.location.hash.slice(1));
    const handleAuthExpired = () => {
      setUser(null);
      setView("login");
      window.location.hash = "login";
      setNotice({
        message: "La sesión expiró. Inicia sesión nuevamente.",
        type: "error",
      });
    };

    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("auth:expired", handleAuthExpired);
    return () => {
      active = false;
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener("auth:expired", handleAuthExpired);
    };
  }, []);

  function navigate(nextView) {
    setNotice(null);
    window.location.hash = nextView;
    setView(nextView);
  }

  async function handleLogout() {
    try {
      await signOut();
      setUser(null);
      navigate("login");
    } catch (error) {
      setNotice({
        message: `No se pudo cerrar la sesión: ${error.message}`,
        type: "error",
      });
    }
  }

  function handleLogin(currentUser) {
    setUser(currentUser);
    navigate("productos");
  }

  return (
    <>
      <header className="site-header">
        <div className="header-content">
          <div>
            <h1>Control de almacén</h1>
            <p>Consulta clientes, productos, existencias y movimientos.</p>
          </div>
          <div className="account-menu">
            {authenticated ? (
              <>
                <span className="current-user">
                  {user.nombre} ({user.username})
                </span>
                <button className="button button-light" onClick={handleLogout}>
                  Cerrar sesión
                </button>
              </>
            ) : (
              <button
                className="button button-light"
                onClick={() => navigate("login")}
              >
                Iniciar sesión
              </button>
            )}
          </div>
        </div>
      </header>

      <main>
        {authenticated && (
          <nav className="tabs" aria-label="Secciones">
            {sections.map((section) => (
              <a
                key={section.id}
                className="tab"
                href={`#${section.id}`}
                aria-current={activeView === section.id ? "page" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  navigate(section.id);
                }}
              >
                {section.label}
              </a>
            ))}
          </nav>
        )}

        {notice && (
          <div className={`notice ${notice.type}`} role="status" aria-live="polite">
            {notice.message}
          </div>
        )}

        {checkingSession ? (
          <section className="card" role="status">
            Comprobando sesión…
          </section>
        ) : activeView === "login" ? (
          <LoginPage onLogin={handleLogin} />
        ) : activeView === "clientes" ? (
          <ClientsPage setNotice={setNotice} />
        ) : activeView === "movimientos" ? (
          <MovementsPage setNotice={setNotice} />
        ) : (
          <ProductsPage setNotice={setNotice} />
        )}
      </main>
    </>
  );
}

export default App;
