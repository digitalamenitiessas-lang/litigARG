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
| `src/lib/casos.ts` | Seis casos curados (2 laborales, 2 civiles, 2 penales). Sumar un caso es agregar un objeto. |
| `src/lib/normas.ts` | Base normativa con síntesis pedagógicas (LCT, CCyCN, Ley 24.449, Ley 24.240, CP, CN, CADH, CPCCN, CPPN). |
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
