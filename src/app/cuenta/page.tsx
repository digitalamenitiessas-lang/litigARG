import Vista from "./vista";

// La sesión y el progreso viven en el navegador: no se valida como navegación instantánea.
export const instant = false;

export default function Page() {
  return <Vista />;
}
