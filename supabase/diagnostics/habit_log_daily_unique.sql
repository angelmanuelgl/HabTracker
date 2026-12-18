-- Ejecutar manualmente después de revisar habit_sync.sql.
-- No modifica ni elimina registros existentes.
begin;

do $$
begin
  if exists (
    select 1 from public.habit_logs
    group by user_id, habit_id, log_date
    having count(*) > 1
  ) then
    raise exception 'Hay registros diarios duplicados. Revísalos antes de crear el índice único.';
  end if;
end;
$$;

create unique index if not exists habit_logs_user_habit_date_uidx
  on public.habit_logs (user_id, habit_id, log_date);

commit;
