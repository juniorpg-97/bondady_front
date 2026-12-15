import { useId, useRef } from "react";
import { LogOut } from "lucide-react";
import { useSession } from "../store/session";

export function CerrarSesion() {
  const dialogo = useRef<HTMLDialogElement>(null);
  const titulo = useId();
  const salir = useSession((state) => state.salir);

  return (
    <>
      <button
        type="button"
        className="logout-button"
        aria-haspopup="dialog"
        onClick={() => dialogo.current?.showModal()}
      >
        <LogOut size={17} aria-hidden="true" />
        Cerrar sesión
      </button>
      <dialog ref={dialogo} aria-labelledby={titulo}>
        <h3 id={titulo}>¿Cerrar sesión?</h3>
        <div className="actions">
          <button type="button" className="secondary" onClick={() => dialogo.current?.close()}>
            Cancelar
          </button>
          <button type="button" onClick={() => salir()}>
            Cerrar sesión
          </button>
        </div>
      </dialog>
    </>
  );
}
