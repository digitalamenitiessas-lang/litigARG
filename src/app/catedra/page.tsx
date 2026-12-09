import Vista from "./vista";

// Los ajustes de la cátedra viven en el navegador (por ahora): no se valida como navegación instantánea.
export const instant = false;

export default function Page() {
  return <Vista />;
}
