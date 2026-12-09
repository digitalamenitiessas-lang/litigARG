-- LitigARG: cuentas, cursos de la cátedra, inscripciones, resultados y progreso sincronizado.
--
-- Modelo de acceso:
-- - Cada usuario ve y edita solo su perfil y su progreso.
-- - Cualquier cuenta puede abrir cursos (es docente de los cursos que crea).
-- - El estudiante se inscribe con el código del curso (función inscribirse) y recibe los ajustes publicados.
-- - El docente ve a los inscriptos en sus cursos y los resultados de las audiencias hechas en ellos.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------- tablas

create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null default '' check (char_length(nombre) <= 80),
  -- Copia del correo de la cuenta, para que el docente identifique a sus estudiantes.
  email text,
  creado timestamptz not null default now()
);

create function private.nuevo_codigo() returns text
language sql volatile
set search_path = ''
as $$
  -- Seis caracteres sin los que se confunden (0/O, 1/I/L).
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '')
  from generate_series(1, 6);
$$;

create table public.cursos (
  id uuid primary key default gen_random_uuid(),
  docente_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 120),
  codigo text not null unique default private.nuevo_codigo() check (codigo ~ '^[A-Z0-9]{6}$'),
  -- AjustesCatedra publicados; null = rige la base del simulador.
  ajustes jsonb check (ajustes is null or octet_length(ajustes::text) < 1000000),
  publicado timestamptz,
  creado timestamptz not null default now()
);
create index cursos_docente_idx on public.cursos (docente_id);

create table public.inscripciones (
  curso_id uuid not null references public.cursos (id) on delete cascade,
  estudiante_id uuid not null references public.perfiles (id) on delete cascade,
  creado timestamptz not null default now(),
  primary key (curso_id, estudiante_id)
);
create index inscripciones_estudiante_idx on public.inscripciones (estudiante_id);

create table public.resultados (
  id bigint generated always as identity primary key,
  estudiante_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  -- Curso cuyas reglas regían al hacer la audiencia.
  curso_id uuid references public.cursos (id) on delete set null,
  sesion_id text not null check (char_length(sesion_id) <= 64),
  resumen jsonb not null check (octet_length(resumen::text) < 8000),
  creado timestamptz not null default now(),
  unique (estudiante_id, sesion_id)
);
create index resultados_curso_idx on public.resultados (curso_id);

create table public.progresos (
  usuario_id uuid primary key default auth.uid() references public.perfiles (id) on delete cascade,
  estado jsonb not null check (octet_length(estado::text) < 4000000),
  actualizado timestamptz not null default now()
);

-- ---------------------------------------------------------------- funciones auxiliares de acceso
-- security definer para consultar inscripciones y cursos sin recursión de políticas.
-- Viven en el esquema private, que la API no expone.

create function private.es_docente_de(p_curso uuid) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.cursos c where c.id = p_curso and c.docente_id = (select auth.uid()));
$$;

create function private.esta_inscripto(p_curso uuid) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.inscripciones i where i.curso_id = p_curso and i.estudiante_id = (select auth.uid())
  );
$$;

create function private.es_alumno_mio(p_estudiante uuid) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.inscripciones i
    join public.cursos c on c.id = i.curso_id
    where i.estudiante_id = p_estudiante and c.docente_id = (select auth.uid())
  );
$$;

revoke all on all functions in schema private from public;
grant execute on function private.nuevo_codigo() to authenticated;
grant execute on function private.es_docente_de(uuid) to authenticated;
grant execute on function private.esta_inscripto(uuid) to authenticated;
grant execute on function private.es_alumno_mio(uuid) to authenticated;

-- ---------------------------------------------------------------- perfil automático al crear la cuenta

create function private.crear_perfil() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, nombre, email)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'nombre', ''), 80), new.email);
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function private.crear_perfil();

create function private.copiar_email() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.perfiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger al_cambiar_email
  after update of email on auth.users
  for each row execute function private.copiar_email();

-- La hora de guardado la pone el servidor: con ella cada dispositivo sabe si otro guardó después.
create function private.tocar_actualizado() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado := now();
  return new;
end;
$$;

create trigger al_guardar_progreso
  before insert or update on public.progresos
  for each row execute function private.tocar_actualizado();

revoke all on function private.crear_perfil() from public;
revoke all on function private.copiar_email() from public;
revoke all on function private.tocar_actualizado() from public;

-- ---------------------------------------------------------------- permisos de tabla

revoke all on public.perfiles, public.cursos, public.inscripciones, public.resultados, public.progresos from anon;
revoke all on public.perfiles, public.cursos, public.inscripciones, public.resultados, public.progresos from authenticated;

grant select on public.perfiles to authenticated;
grant update (nombre) on public.perfiles to authenticated;

grant select, delete on public.cursos to authenticated;
grant insert (nombre, ajustes, publicado) on public.cursos to authenticated;
grant update (nombre, ajustes, publicado) on public.cursos to authenticated;

grant select, delete on public.inscripciones to authenticated;

grant select on public.resultados to authenticated;
grant insert (curso_id, sesion_id, resumen) on public.resultados to authenticated;

grant select, insert, update on public.progresos to authenticated;

-- ---------------------------------------------------------------- RLS

alter table public.perfiles enable row level security;
alter table public.cursos enable row level security;
alter table public.inscripciones enable row level security;
alter table public.resultados enable row level security;
alter table public.progresos enable row level security;

-- perfiles
create policy "perfil propio o de mis estudiantes" on public.perfiles
  for select to authenticated
  using (id = (select auth.uid()) or private.es_alumno_mio(id));

create policy "editar el perfil propio" on public.perfiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- cursos
create policy "cursos que dicto o en los que estoy inscripto" on public.cursos
  for select to authenticated
  using (docente_id = (select auth.uid()) or private.esta_inscripto(id));

create policy "abrir un curso propio" on public.cursos
  for insert to authenticated
  with check (docente_id = (select auth.uid()));

create policy "editar un curso propio" on public.cursos
  for update to authenticated
  using (docente_id = (select auth.uid()))
  with check (docente_id = (select auth.uid()));

create policy "cerrar un curso propio" on public.cursos
  for delete to authenticated
  using (docente_id = (select auth.uid()));

-- inscripciones (el alta es solo por la función inscribirse)
create policy "mis inscripciones o las de mis cursos" on public.inscripciones
  for select to authenticated
  using (estudiante_id = (select auth.uid()) or private.es_docente_de(curso_id));

create policy "salir del curso o dar de baja a un estudiante" on public.inscripciones
  for delete to authenticated
  using (estudiante_id = (select auth.uid()) or private.es_docente_de(curso_id));

-- resultados
create policy "mis resultados o los de mis cursos" on public.resultados
  for select to authenticated
  using (estudiante_id = (select auth.uid()) or private.es_docente_de(curso_id));

create policy "registrar un resultado propio" on public.resultados
  for insert to authenticated
  with check (
    estudiante_id = (select auth.uid())
    and (curso_id is null or private.esta_inscripto(curso_id))
  );

-- progresos
create policy "leer mi progreso" on public.progresos
  for select to authenticated
  using (usuario_id = (select auth.uid()));

create policy "guardar mi progreso" on public.progresos
  for insert to authenticated
  with check (usuario_id = (select auth.uid()));

create policy "actualizar mi progreso" on public.progresos
  for update to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

-- ---------------------------------------------------------------- inscripción con código
-- security definer a propósito: el estudiante todavía no puede ver el curso (no está inscripto),
-- así que la búsqueda por código la hace la función. Exige sesión iniciada.

create function public.inscribirse(p_codigo text) returns json
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_curso public.cursos%rowtype;
begin
  if v_uid is null then
    raise exception 'Hay que iniciar sesión para inscribirse.' using errcode = '28000';
  end if;

  select * into v_curso
  from public.cursos c
  where c.codigo = upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'));

  if not found then
    raise exception 'No hay ningún curso con ese código.' using errcode = 'P0002';
  end if;
  if v_curso.docente_id = v_uid then
    raise exception 'Ese curso es tuyo: lo manejás desde Cátedra.' using errcode = '22023';
  end if;

  insert into public.inscripciones (curso_id, estudiante_id)
  values (v_curso.id, v_uid)
  on conflict do nothing;

  return json_build_object('id', v_curso.id, 'nombre', v_curso.nombre);
end;
$$;

revoke all on function public.inscribirse(text) from public, anon;
grant execute on function public.inscribirse(text) to authenticated;
