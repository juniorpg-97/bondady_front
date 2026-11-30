import {
  ArrowRight,
  CreditCard,
  Gift,
  PawPrint,
  QrCode,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Feedback } from "../componentes/ui/Feedback";
import { Premio, Promociones } from "../componentes/ContenidoClub";
import { useResource } from "../hooks/useResource";
import { tarjetas } from "../services/api";
import { useSession } from "../store/session";
import type { Tarjeta } from "../types/api";

export const sellos = (saldo: number) =>
  `${saldo} ${saldo === 1 ? "sello" : "sellos"}`;

export function meta(tarjeta: Tarjeta) {
  return tarjeta.recompensasDisponibles[0];
}

export function InicioClub() {
  const nombre = useSession((state) => state.sesion?.usuario.nombre);
  const tarjeta = useResource(tarjetas.mia);
  const dato = tarjeta.data;
  const proxima = dato && meta(dato);
  return (
    <div className="club-vistas">
      <div className="club-intro">
        <p className="club-kicker">
          <PawPrint size={17} aria-hidden="true" /> Club Bondady
        </p>
        <h1>¡Hola, {nombre}!</h1>
        <p>Consulta tus sellos y descubre qué puedes canjear.</p>
      </div>
      <div className="club-home-grid">
        <section className="box club-accesos" aria-label="Accesos de fidelidad">
          <div className="actions club-acciones">
            <Link className="button club-primaria" to="/qr">
              <QrCode size={19} /> QR en caja
            </Link>
            <Link className="button secondary" to="/mi-tarjeta">
              <CreditCard size={19} /> Mi tarjeta
            </Link>
          </div>
        </section>
        <section className="box club-proxima club-mini-card">
          <h2 className="club-titulo">
            <Gift size={21} aria-hidden="true" /> Próxima recompensa
          </h2>
          <Feedback {...tarjeta} retry={tarjeta.reload}>
            {dato &&
              (proxima ? (
                <Premio premio={proxima} saldo={dato.saldo} />
              ) : (
                <p>Por ahora no tienes recompensas disponibles con tu saldo.</p>
              ))}
          </Feedback>
          <Link className="club-enlace" to="/recompensas">
            Ver recompensas <ArrowRight size={17} />
          </Link>
        </section>
      </div>
      <Promociones />
    </div>
  );
}

export function Recompensas() {
  const tarjeta = useResource(tarjetas.mia);
  const dato = tarjeta.data;
  return (
    <div className="club-vistas">
      <section className="club-panel club-cabecera">
        <p className="club-kicker">
          <Gift size={19} aria-hidden="true" /> Club Bondady
        </p>
        <h1>Recompensas</h1>
        <p>Canjea tus sellos por premios en caja.</p>
        {dato && (
          <span className="club-etiqueta">
            <PawPrint size={16} aria-hidden="true" /> Saldo:{" "}
            {sellos(dato.saldo)}
          </span>
        )}
      </section>
      <section>
        <h2 className="club-titulo">Premios para canjear</h2>
        <Feedback {...tarjeta} retry={tarjeta.reload}>
          {dato &&
            (dato.recompensasDisponibles.length ? (
              <div className="cards">
                {dato.recompensasDisponibles.map((premio) => (
                  <Premio key={premio.id} premio={premio} saldo={dato.saldo} />
                ))}
              </div>
            ) : (
              <div className="box empty-state">
                <p>Por ahora no hay premios disponibles con tu saldo.</p>
                <Link className="button secondary" to="/mi-tarjeta">
                  Volver a Mi tarjeta
                </Link>
              </div>
            ))}
        </Feedback>
      </section>
    </div>
  );
}
