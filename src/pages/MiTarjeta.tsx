import { useCallback, useState } from "react";
import { CreditCard, Download, Gift, PawPrint, QrCode, RefreshCw } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";
import { tarjetas } from "../services/api";
import { useResource } from "../hooks/useResource";
import { Feedback } from "../componentes/ui/Feedback";
import { meta, sellos } from "./Club";
import { descargarTarjeta } from "../lib/qr";
import type { Tarjeta } from "../types/api";

const huellasVisibles = (objetivo?: number) => Math.min(objetivo ?? 10, 20);

function Huellas({
  saldo,
  objetivo,
}: {
  saldo: number;
  objetivo?: number;
}) {
  const visibles = huellasVisibles(objetivo);
  return (
    <div className="club-huellas">
      <p>
        <strong>Tarjeta de sellos</strong>
        <span>
          {objetivo ? `${saldo} / ${objetivo} sellos` : sellos(saldo)}
        </span>
      </p>
      {visibles > 0 && (
        <div
          className="huellas-grid"
          aria-label={`${saldo} de ${visibles} huellas acumuladas`}
        >
          {Array.from({ length: visibles }, (_, indice) => (
            <span className={indice < saldo ? "llena" : ""} key={indice}>
              <PawPrint size={22} />
            </span>
          ))}
        </div>
      )}
      {objetivo && (
        <progress
          aria-label="Progreso hacia la recompensa"
          value={Math.min(saldo, objetivo)}
          max={objetivo}
        />
      )}
    </div>
  );
}

function DescargaTarjeta({tarjeta}: {tarjeta: Tarjeta}) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function descargar() {
    setBusy(true)
    setError('')
    try {
      await descargarTarjeta(
        tarjeta.usuario.nombre,
        tarjeta.codigo,
        tarjeta.saldo,
        huellasVisibles(meta(tarjeta)?.costoSellos),
      )
    }
    catch { setError('No se pudo descargar la tarjeta. Inténtalo otra vez.') }
    finally { setBusy(false) }
  }

  return <>
    <button className="secondary" onClick={descargar} disabled={busy}><Download size={18}/> {busy ? 'Preparando PNG…' : 'Descargar PNG'}</button>
    {error && <p role="alert">{error}</p>}
  </>
}



export function MiTarjeta() {
  const online = useOutletContext<boolean>();
  const [pagina, setPagina] = useState(1);
  const tarjeta = useResource(tarjetas.mia);
  const cargarHistorial = useCallback(
    () => tarjetas.historial(pagina),
    [pagina],
  );
  const historial = useResource(cargarHistorial);
  const dato = tarjeta.data;
  const movimientos = historial.data;
  const objetivo = dato && meta(dato);
  return (
    <section className="club-vistas">
      <div className="heading club-intro">
        <div>
          <p className="club-kicker">
            <CreditCard size={18} aria-hidden="true" /> Club Bondady
          </p>
          <h1>Mi tarjeta</h1>
        </div>
        <button
          className="secondary"
          onClick={() => {
            tarjeta.reload();
            historial.reload();
          }}
          disabled={!online}
        >
          <RefreshCw size={18} /> Actualizar
        </button>
      </div>
      <Feedback {...tarjeta} retry={tarjeta.reload}>
        {dato && (
          <div className="club-columnas">
            <article className="club-panel club-tarjeta">
              <p className="club-kicker">
                <CreditCard size={19} aria-hidden="true" /> Tarjeta de fidelidad
              </p>
              <h2>{dato.usuario.nombre}</h2>
              <p className="club-saldo">
                <strong>{dato.saldo}</strong>{" "}
                {dato.saldo === 1 ? "sello" : "sellos"}
              </p>
              <Huellas saldo={dato.saldo} objetivo={objetivo?.costoSellos} />
              {objetivo && (
                <p className="club-meta">
                  <Gift size={18} aria-hidden="true" /> Meta · {objetivo.nombre}
                </p>
              )}
            </article>
            <article className="box club-proxima tarjeta-acciones">
              <h2 className="club-titulo">
                <QrCode size={21} aria-hidden="true" /> Muestra tu tarjeta en
                caja
              </h2>
              <p>
                Abre tu código para sumar sellos o guarda una copia de tu
                tarjeta.
              </p>
              <div className="actions">
                <Link className="button club-primaria" to="/qr">
                  <QrCode size={18} /> Mostrar QR en caja
                </Link>
                <DescargaTarjeta tarjeta={dato} />
              </div>
            </article>
          </div>
        )}
      </Feedback>
      <section className="box">
        <h2>Historial</h2>
        <Feedback {...historial} retry={historial.reload}>
          {movimientos && (
            <>
              {movimientos.datos.length === 0 && <p>Aún no hay movimientos.</p>}
              <ul className="rows">
                {movimientos.datos.map((m) => (
                  <li key={m.id}>
                    <strong>{m.motivo}</strong>
                    <span>
                      {m.delta > 0 ? "+" : ""}
                      {m.delta} sellos
                    </span>
                    <time dateTime={m.creadoEn}>
                      {new Date(m.creadoEn).toLocaleString("es-PE")}
                    </time>
                  </li>
                ))}
              </ul>
              {movimientos.total > movimientos.limite && (
                <nav aria-label="Páginas del historial" className="actions">
                  <button
                    disabled={pagina <= 1}
                    onClick={() => setPagina(pagina - 1)}
                  >
                    Anterior
                  </button>
                  <span>
                    Página {pagina} de{" "}
                    {Math.ceil(movimientos.total / movimientos.limite)}
                  </span>
                  <button
                    disabled={pagina * movimientos.limite >= movimientos.total}
                    onClick={() => setPagina(pagina + 1)}
                  >
                    Siguiente
                  </button>
                </nav>
              )}
            </>
          )}
        </Feedback>
      </section>
    </section>
  );
}
