import { useEffect, useRef, useState } from "react";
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
  const [loginOpen, setLoginOpen] = useState(false);
  const loginDialog = useRef(null);
  const authenticated = user !== null;
  const canWrite = authenticated && !checkingSession;
  const activeView = sections.some((section) => section.id === view)
    ? view
    : "productos";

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
      setNotice({
        message:
          "La sesión expiró. Puedes seguir consultando; inicia sesión para modificar datos.",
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

  useEffect(() => {
    const dialog = loginDialog.current;
    if (!dialog) return;
    if (loginOpen && !dialog.open) dialog.showModal();
    else if (!loginOpen && dialog.open) dialog.close();
  }, [loginOpen]);

  function navigate(nextView) {
    setNotice(null);
    window.location.hash = nextView;
    setView(nextView);
  }

  async function handleLogout() {
    try {
      await signOut();
      setUser(null);
      setNotice({
        message: "Sesión cerrada. Puedes continuar consultando la información.",
        type: "success",
      });
    } catch (error) {
      setNotice({
        message: `No se pudo cerrar la sesión: ${error.message}`,
        type: "error",
      });
    }
  }

  function handleLogin(currentUser) {
    setUser(currentUser);
    setLoginOpen(false);
    setNotice({
      message: "Sesión iniciada. Ya puedes modificar la información.",
      type: "success",
    });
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
                onClick={() => setLoginOpen(true)}
                type="button"
              >
                LOGIN
              </button>
            )}
          </div>
        </div>
      </header>

      <main>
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
          {!canWrite && <span className="mode-indicator">Modo de consulta</span>}
        </nav>

        {notice && (
          <div className={`notice ${notice.type}`} role="status" aria-live="polite">
            {notice.message}
          </div>
        )}

        {activeView === "clientes" ? (
          <ClientsPage canWrite={canWrite} setNotice={setNotice} />
        ) : activeView === "movimientos" ? (
          <MovementsPage canWrite={canWrite} setNotice={setNotice} />
        ) : (
          <ProductsPage canWrite={canWrite} setNotice={setNotice} />
        )}
      </main>

      <dialog
        aria-labelledby="login-dialog-title"
        className="login-dialog"
        onClick={(event) => {
          if (event.target === event.currentTarget) setLoginOpen(false);
        }}
        onClose={() => setLoginOpen(false)}
        ref={loginDialog}
      >
        <div className="dialog-heading">
          <h2 id="login-dialog-title">Iniciar sesión</h2>
          <button
            aria-label="Cerrar diálogo"
            className="dialog-close"
            onClick={() => setLoginOpen(false)}
            type="button"
          >
            ×
          </button>
        </div>
        {loginOpen && (
          <LoginPage
            onCancel={() => setLoginOpen(false)}
            onLogin={handleLogin}
          />
        )}
      </dialog>
    </>
  );
}

export default App;
