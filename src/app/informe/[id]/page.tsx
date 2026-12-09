import Vista from "./vista";

// La vista depende del progreso guardado en el navegador: no se valida como navegación instantánea.
export const instant = false;

export default function Page() {
  return <Vista />;
}
