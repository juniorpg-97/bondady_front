import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router-dom";
import { useSyncExternalStore } from "react";
import {
  CreditCard,
  Gift,
  House,
  PawPrint,
  QrCode,
  UserRound,
  WifiOff,
} from "lucide-react";
import { Landing } from "./pages/Landing";
import { Auth, destino } from "./pages/Auth";
import { InicioClub, Recompensas } from "./pages/Club";
import { Perfil } from "./pages/Perfil";
import { QrEnCaja } from "./pages/QrEnCaja";
import { MiTarjeta } from "./pages/MiTarjeta";
import { Personal } from "./pages/Personal";
import { Admin } from "./pages/Admin";
import { useSession } from "./store/session";
import type { Rol } from "./types/api";
import "./style.css";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}
const online = () => navigator.onLine;

const vistasClub = [
  { ruta: "/club", texto: "Inicio", icono: House },
  { ruta: "/mi-tarjeta", texto: "Tarjeta", icono: CreditCard },
  { ruta: "/qr", texto: "QR", icono: QrCode },
  { ruta: "/recompensas", texto: "Premios", icono: Gift },
  { ruta: "/perfil", texto: "Perfil", icono: UserRound },
];

function Shell() {
  const connected = useSyncExternalStore(subscribe, online);
  const { sesion, salir } = useSession();
  const navegar = useNavigate();
  const { pathname } = useLocation();
  const enClub =
    sesion?.usuario.rol === "CLIENTE" &&
    vistasClub.some(({ ruta }) => ruta === pathname.replace(/\/$/, ""));
  return (
    <div className={enClub ? "shell shell-club" : "shell"}>
      <a className="skip" href="#contenido">
        Saltar al contenido
      </a>
      <header>
        <div className="bar">
          <Link to={enClub ? "/club" : "/"} className="brand">
            <span className="club-marca">
              <PawPrint size={21} aria-hidden="true" />
            </span>{" "}
            Bondady
          </Link>
          <nav aria-label="Principal">
            {pathname === "/" && (
              <>
                <a href="#productos">Catálogo</a>
                <a href="#promociones">Promociones</a>
              </>
            )}
            {sesion ? (
              <>
                {enClub ? (
                  <Link className="header-profile" to="/perfil">
                    <UserRound size={17} /> Perfil
                  </Link>
                ) : (
                  <>
                    <Link to={destino(sesion.usuario.rol)}>Mi cuenta</Link>
                    <button
                      className="secondary"
                      onClick={() => {
                        salir();
                        navegar("/", { replace: true });
                      }}
                    >
                      Salir
                    </button>
                  </>
                )}
              </>
            ) : (
              <Link className="button secondary" to="/login">
                Iniciar sesión
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main id="contenido">
        {!connected && (
          <p className="notice offline" role="status">
            <WifiOff size={18} /> Se requiere conexión para consultar o
            actualizar el saldo y registrar operaciones.
          </p>
        )}
        <Outlet context={connected} />
      </main>
      <footer>
        <div className="bar">
          <strong>Bondady Pet</strong>
          <nav aria-label="Redes sociales">
            <a href="https://www.instagram.com/bondady_pet/">Instagram</a>
            <a href="https://www.tiktok.com/@bondady.pet1">TikTok</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function Protegido({
  roles,
  staff = false,
}: {
  roles: Rol[];
  staff?: boolean;
}) {
  const connected = useOutletContext<boolean>();
  const sesion = useSession((state) => state.sesion);
  if (!sesion) return <Navigate to="/login" replace />;
  if (!roles.includes(sesion.usuario.rol))
    return <Navigate to={destino(sesion.usuario.rol)} replace />;
  return (
    <div key={sesion.usuario.id} className="account">
      {staff ? (
        <nav className="tabs" aria-label="Panel de tienda">
          <NavLink to="/personal">Atención en tienda</NavLink>
          {sesion.usuario.rol === "ADMINISTRADOR" && (
            <NavLink to="/admin">Administración</NavLink>
          )}
        </nav>
      ) : (
        <nav className="club-nav" aria-label="Cuenta de cliente">
          {vistasClub.map(({ ruta, texto, icono: Icono }) => (
            <NavLink key={ruta} to={ruta} end>
              <Icono size={20} aria-hidden="true" />
              <span>{texto}</span>
            </NavLink>
          ))}
        </nav>
      )}
      <Outlet context={connected} />
    </div>
  );
}
function Operador() {
  const id = useSession((state) => state.sesion?.usuario.id);
  return id && <Personal key={id} usuarioId={id} />;
}

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Landing />} />
        <Route path="registro" element={<Auth key="registro" crear />} />
        <Route path="login" element={<Auth key="login" crear={false} />} />
        <Route element={<Protegido roles={["CLIENTE"]} />}>
          <Route path="club" element={<InicioClub />} />
          <Route path="mi-tarjeta" element={<MiTarjeta />} />
          <Route path="qr" element={<QrEnCaja />} />
          <Route path="recompensas" element={<Recompensas />} />
          <Route path="perfil" element={<Perfil />} />
        </Route>
        <Route
          element={<Protegido roles={["PERSONAL", "ADMINISTRADOR"]} staff />}
        >
          <Route path="personal" element={<Operador />} />
          <Route element={<ProtegidoAdmin />}>
            <Route path="admin/:grupo?" element={<Admin />} />
          </Route>
        </Route>
        <Route
          path="*"
          element={
            <section className="box">
              <h1>Página no encontrada</h1>
              <Link to="/">Volver al inicio</Link>
            </section>
          }
        />
      </Route>
    </Routes>
  </BrowserRouter>,
);
function ProtegidoAdmin() {
  const connected = useOutletContext<boolean>();
  const rol = useSession((state) => state.sesion?.usuario.rol);
  return rol === "ADMINISTRADOR" ? (
    <Outlet context={connected} />
  ) : (
    <Navigate to="/personal" replace />
  );
}
