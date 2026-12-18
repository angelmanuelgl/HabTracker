-- Consultas de solo lectura para revisar el esquema antes de habilitar sincronización.
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'habit_logs'
order by ordinal_position;

select indexname, indexdef
from pg_indexes
where schemaname = 'public' and tablename = 'habit_logs';

select schemaname, tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public' and tablename in ('habits', 'habit_logs');

select c.relname, c.relrowsecurity, c.relforcerowsecurity
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('habits', 'habit_logs');

select count(*) as duplicate_day_groups
from (
  select user_id, habit_id, log_date
  from public.habit_logs
  group by user_id, habit_id, log_date
  having count(*) > 1
) duplicates;
