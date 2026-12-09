# LitigARG

Simulador de litigación oral para estudiantes de Derecho en Argentina. La persona litiga una audiencia completa (alegatos, examen directo, contraexamen, objeciones, alegatos finales y sentencia) contra una contraparte simulada que aprende de sus hábitos, ante un tribunal simulado, con testigos que solo saben lo que dice su ficha.

## Puesta en marcha

```bash
npm install
cp .env.example .env.local   # y completar ANTHROPIC_API_KEY
npm run dev
```

Sin `ANTHROPIC_API_KEY` la app funciona con un **motor de demostración** determinista (sin IA): sirve para recorrer todo el flujo y para clases sin conexión. Con la clave, los personajes los interpreta Claude (`claude-opus-5-5` por defecto; se cambia con `LITIGARG_MODELO`).

> El proyecto vive en `~/Proyectos/LitigARG` y el Escritorio tiene un acceso directo. No conviene moverlo a una carpeta sincronizada con iCloud: los miles de archivos de `node_modules` bloquean a Node mientras iCloud los procesa.

## Ediciones: LitigARG y LitigaSV

Un solo código para dos países. La edición se elige al compilar con `NEXT_PUBLIC_EDICION` (ver `src/lib/edicion.ts`):

| Edición | Valor | Dirección | Guarda en el navegador |
| --- | --- | --- | --- |
| **LitigARG** (Argentina) | `ar` o vacío | raíz del dominio | `litigarg` |
| **LitigaSV** (El Salvador, demostración para la UEES) | `sv` | `/sv` (`litigarg.marcorossi.com.ar/sv`) | `litigarg-sv` |

```bash
npm run dev       # LitigARG en localhost:3000 (o el puerto que se indique)
npm run dev:sv    # LitigaSV en localhost:3211/sv, sin cuentas (modo local, como en la VPS)
npm run build:sv  # compila LitigaSV en .next-sv
scripts/subir-vps.sh sv   # publica LitigaSV en la VPS (necesita .env.vps)
```

- **Lo común** (sala, motor, evaluación, informe, cátedra, cuentas) vive en `src/lib`, `src/app` y `src/components`. Una mejora ahí llega a las dos ediciones.
- **El contenido de cada país** (casos, normas, proposiciones, jurisprudencia, fundamentos de las objeciones, glosario y comisión de ejemplo) vive en `src/ediciones/ar/` y `src/ediciones/sv/`; los archivos del mismo nombre en `src/lib` eligen el de la edición compilada.
- **El vocabulario procesal** que cambia ("examen directo" o "interrogatorio directo", "contraexamen" o "contrainterrogatorio", "fuero" o "materia") sale de `V` en `src/lib/edicion.ts`; los casos sueltos usan `segun("texto LitigARG", "texto LitigaSV")`.
- LitigaSV lleva siempre la identidad de la UEES (`NEXT_PUBLIC_INSTITUCION`, por defecto `uees` en esa edición) y la imagen para compartir de `public/og/litigasv.png`.

### Qué se adaptó para El Salvador

- **Casos.** Seis casos ficticios ambientados en El Salvador: dos laborales (Código de Trabajo), dos civiles (Código Civil, CPCM, LPC, Ley de Transporte Terrestre, LPEAT y Ley de Reparación por Daño Moral) y dos penales (Código Penal y CPP; uno ante Tribunal de Sentencia y otro ante Tribunal del Jurado).
- **Base normativa** (`src/ediciones/sv/normas.ts`): síntesis de artículos cotejados con los textos consolidados que publica la Asamblea Legislativa.
- **Citas** (`src/lib/analisis.ts`): reconoce el estilo salvadoreño ("art. 212 Pn.", "art. 209 Pr. Pn.", "art. 11 Cn.", "art. 50 causal 3.ª CT", "art. 36 lit. d LPEAT").
- **Procedimiento** (`src/lib/procedimiento.ts`): vista pública, veredicto del jurado o fallo en penal; audiencia probatoria en civil. Cada caso muestra una nota con lo que la simulación adapta del procedimiento real.
- **Jurisprudencia** (`src/ediciones/sv/jurisprudencia.ts`): cuatro resoluciones de la Corte Suprema que llegan como "sin verificar" hasta que la cátedra las coteje.
- **Lenguaje.** Registro forense salvadoreño en los personajes (usted, "Su Señoría", licenciado o licenciada) y vocabulario local en los casos.

### Pendiente de validar con docentes de la UEES

- El proceso laboral salvadoreño no tiene interrogatorio directo ni contrainterrogatorio de testigos (art. 410 CT): la audiencia laboral es una adaptación didáctica.
- Competencia del caso de tránsito: la LPEAT la atribuye a los Juzgados de Tránsito; el caso se ambienta en un Juzgado de lo Civil y Mercantil.
- El formato de las referencias de expediente y el tratamiento en audiencia no se pudieron confirmar con fuentes oficiales.
- El Reglamento General de Tránsito no se cita porque su texto oficial no se pudo verificar.

## Qué lo diferencia

- **Procedimiento en código, no en el modelo.** `src/lib/procedimiento.ts` arma las etapas de cada fuero (laboral y civil: vista de causa; penal: juicio oral). La IA solo actúa dentro de cada paso.
- **Testigos de ficha cerrada.** Cada testigo tiene `sabe`, `noSabe`, `debilidades` y declaración previa. Lo que no figura, "no le consta".
- **Citas verificadas.** `src/lib/analisis.ts` detecta citas ("arts. 232, 233 y 245 LCT", "art. 34 inc. 6 CP") y las contrasta con la base normativa: verificada, existente pero ajena al caso, o no verificada.
- **Objeciones en tiempo real.** Cuando la contraparte pregunta, hay unos segundos para objetar y elegir el motivo (teclas O y 1-8). El fallo es determinista.
- **Evaluador separado del juez.** La rúbrica de seis dimensiones la produce un evaluador distinto del tribunal, con citas textuales del acta.
- **Rivales que aprenden.** Seis litigantes con puntaje ELO. Desde la tercera, la contraparte recibe los patrones de la persona (sugestivas en directo, objeciones que no hace, alegatos sin prueba) y los explota. Los patrones bajan cuando se corrigen.
- **Gamificación con sentido pedagógico.** XP, niveles y rangos, racha diaria, misiones generadas según la dimensión más débil, logros, y tres micro-entrenamientos sin costo de API.

## Experiencia de uso

- **Tutorial jugable** (`/tutorial`): una mini audiencia guiada de cinco minutos, sin costo de API, con estrellas según los tropiezos. Quien empieza llega directo ahí después del registro.
- **Diagnóstico de dos minutos** (`/diagnostico`): ocho preguntas que calibran habilidades de partida y primer rival.
- **Audiencia rápida y escenas cortas**: un clic para entrar con valores por defecto, o practicar una sola etapa (3 a 5 minutos) sin afectar el puntaje. Desde el informe, cada error se puede "repetir como escena".
- **Preparación del caso**: teoría del caso en una frase y preguntas por testigo; en la sala aparecen a un toque y el evaluador mide si se siguió el plan.
- **Devolución explicable**: cada intervención se valora como en el análisis de ajedrez (!!, !, ?!, ?) con el porqué, y la balanza registra el motivo de cada movimiento.
- **Presencia escénica**: estrado con quién tiene la palabra y el estado del testigo.
- **Oralidad**: modo oral con botón para hablar, cronómetro del alegato (2 y 3 minutos) y medición de muletillas y palabras por minuto.
- **Alegatos del rival en vivo** (`/api/alegato`, streaming) y precarga del alegato de apertura mientras la persona escribe el suyo.
- **Glosario** para principiantes en guías, mentor e informe; mentor lateral y silenciable; atajos de teclado ocultos en pantallas táctiles.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `src/ediciones/<edición>/casos.ts` | Seis casos curados por país (2 laborales, 2 civiles, 2 penales). Sumar un caso es agregar un objeto. |
| `src/ediciones/<edición>/normas.ts` | Base normativa con síntesis pedagógicas (LitigARG: LCT, CCyCN, Ley 24.449, Ley 24.240, CP, CN, CADH, CPCCN, CPPN; LitigaSV: CT, CC, CPCM, LPC, CP, CPP, Cn. y leyes especiales). |
| `src/lib/procedimiento.ts` | Máquina de estados de la audiencia y motivos de objeción. |
| `src/lib/npcs.ts` | Rivales y jueces. |
| `src/lib/adaptativo.ts` | Perfil de habilidades, patrones, emparejamiento de rivales, recomendaciones y misiones. |
| `src/lib/gamificacion.ts` | Niveles, rangos, ELO, logros. |
| `src/lib/ia/` | Esquemas (Zod), prompts, cliente de Anthropic y motor de demostración. |
| `src/app/api/` | `turno` (personajes), `evaluar` (sentencia y rúbrica), `caso` (generador de casos), `estado`. |
| `src/components/sala/` | Sala de audiencias: acta, expediente, tablero, compositor y ventana de objeción. |

El progreso se guarda en el navegador (`localStorage`).

## Próximos pasos sugeridos

1. Cuentas y cohortes con Supabase: panel docente con el desempeño de cada curso.
2. Texto oficial de las normas desde SAIJ/InfoLEG para reemplazar las síntesis.
3. Perfiles procesales por jurisdicción (por ejemplo, CPP de Tucumán, Ley 8933) y etapas faltantes: conciliación, redirecto, réplica.
4. Límite de uso por persona y control de costos antes de abrirlo a cursos grandes.
