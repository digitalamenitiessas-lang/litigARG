#!/usr/bin/env bash
# Publica una edición en la VPS y la vuelve a compilar.
#
#   scripts/subir-vps.sh sv     LitigaSV: https://litigarg.marcorossi.com.ar/sv (también litigasv-2-25-185-242.nip.io/sv)
#
# LitigARG (ar) todavía no tiene servicio en la VPS; cuando lo tenga, se agrega acá.
# El acceso a la VPS se lee de .env.vps (no se sube al repositorio): VPS_HOST=usuario@ip y VPS_LLAVE=ruta a la llave SSH.
# Copia el código sin node_modules, carpetas de compilación ni .env* (la clave de Anthropic no sale de esta Mac),
# instala dependencias si cambió package-lock.json, compila con el archivo de entorno del servicio cargado
# (NEXT_PUBLIC_EDICION y NEXT_PUBLIC_INSTITUCION se fijan al compilar) y reinicia el servicio.
# Mientras compila (unos minutos), la edición puede no responder.
set -euo pipefail

EDICION="${1:-}"
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
case "$EDICION" in
  sv) SERVICIO=litigasv; DESTINO=/home/litigasv/app; ENTORNO=/etc/litigasv/app.env; PUERTO=3420; PRUEBA=/sv/bienvenida ;;
  *) echo "Uso: scripts/subir-vps.sh sv   (LitigARG todavía no tiene servicio en la VPS)" >&2; exit 2 ;;
esac

[ -f "$RAIZ/.env.vps" ] || { echo "Falta $RAIZ/.env.vps con VPS_HOST y VPS_LLAVE" >&2; exit 2; }
# shellcheck disable=SC1091
. "$RAIZ/.env.vps"
LLAVE="${VPS_LLAVE/#\~/$HOME}"
SSH=(ssh -i "$LLAVE" -o BatchMode=yes "$VPS_HOST")

echo "Edición: $EDICION. Copiando el código…"
rsync -az --no-owner --no-group --delete --itemize-changes -e "ssh -i $LLAVE -o BatchMode=yes" \
  --exclude node_modules --exclude .next --exclude .next-sv --exclude '.env*' --exclude .claude --exclude .git \
  --exclude tsconfig.tsbuildinfo --exclude .DS_Store \
  "$RAIZ/" "$VPS_HOST:$DESTINO/" | { grep -c . || true; } | xargs echo "  archivos cambiados:"

"${SSH[@]}" EDICION="$EDICION" SERVICIO="$SERVICIO" DESTINO="$DESTINO" ENTORNO="$ENTORNO" PUERTO="$PUERTO" PRUEBA="$PRUEBA" bash -s <<'REMOTO'
set -euo pipefail
cd "$DESTINO"
chown -R "$SERVICIO:$SERVICIO" .
# La edición tiene que estar en el entorno del servicio: next start la lee para el prefijo y la carpeta de compilación.
grep -q '^NEXT_PUBLIC_EDICION=' "$ENTORNO" || echo "NEXT_PUBLIC_EDICION=$EDICION" >> "$ENTORNO"
grep -q "^NEXT_PUBLIC_EDICION=$EDICION\$" "$ENTORNO" || { echo "$ENTORNO tiene otra edición: revisarlo" >&2; exit 1; }
como() { /usr/sbin/runuser -u "$SERVICIO" -- env HOME="/home/$SERVICIO" PATH=/opt/node22/bin:/usr/bin:/bin "$@"; }
# Se reinstala solo si cambió package-lock.json desde la última instalación.
if [ ! -d node_modules ] || [ "$(sha256sum < package-lock.json)" != "$(cat node_modules/.lock-sha 2>/dev/null)" ]; then
  echo "Instalando dependencias…"
  como nice -n 10 npm ci --no-audit --no-fund --loglevel=error
  sha256sum < package-lock.json > node_modules/.lock-sha
fi
echo "Compilando…"
como bash -c "set -a; . '$ENTORNO'; set +a; nice -n 10 node node_modules/next/dist/bin/next build" | tail -n 5
systemctl restart "$SERVICIO.service"
for i in $(seq 1 30); do
  if curl -fs -o /dev/null "http://127.0.0.1:$PUERTO$PRUEBA"; then echo "En línea."; exit 0; fi
  sleep 1
done
echo "La app no respondió después del reinicio: journalctl -u $SERVICIO -n 50" >&2
exit 1
REMOTO

echo "Listo: https://litigarg.marcorossi.com.ar/sv  (también https://litigasv-2-25-185-242.nip.io/sv)"
