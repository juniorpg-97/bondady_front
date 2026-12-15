import { Link } from "react-router-dom";
import { Gift, PawPrint } from "lucide-react";
import { catalogo } from "../services/api";
import { useResource } from "../hooks/useResource";
import { ImagenContenido, Promociones } from "../componentes/ContenidoClub";
import { Feedback } from "../componentes/ui/Feedback";
import { useSession } from "../store/session";
import { destino } from "./Auth";

const soles = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
});
export function Landing() {
  const productos = useResource(catalogo.productos);
  const sesion = useSession((state) => state.sesion);
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">
            <PawPrint size={18} /> Club Bondady
          </p>
          <h1>Más premios para tu mejor amigo.</h1>
          <p>
            Presenta tu tarjeta digital en tus compras elegibles, acumula sellos
            y canjéalos por recompensas.
          </p>
          <Link
            className="button"
            to={sesion ? destino(sesion.usuario.rol) : "/registro"}
          >
            {sesion ? "Ir a mi cuenta" : "Obtén tu tarjeta"}
          </Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-imagen">
            <img src="/branding/bondady-hero-miel.png" alt="" />
          </div>
          <Gift className="gift" strokeWidth={1.5} />
        </div>
      </section>
      <section id="productos">
        <h2>Catálogo</h2>
        <Feedback {...productos} retry={productos.reload}>
          <div className="cards">
            {productos.data?.map((item) => (
              <article className="box item" key={item.id}>
                <ImagenContenido url={item.imagenUrl} />
                <h3>{item.nombre}</h3>
                <p>{item.descripcion}</p>
                <strong>{soles.format(Number(item.precio))}</strong>
              </article>
            ))}
          </div>
          {productos.data?.length === 0 && (
            <p>El catálogo aún no tiene productos publicados.</p>
          )}
        </Feedback>
      </section>
      <Promociones />
    </>
  );
}
