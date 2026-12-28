-- Run once with psql -v first_admin=<confirmed-uuid> -f supabase/bootstrap.sql
\set ON_ERROR_STOP on
begin;
lock table campus.admins in exclusive mode;
create temporary table candidate as select id from auth.users where id=:'first_admin'::uuid and email_confirmed_at is not null;
do $bootstrap$
begin
 if exists(select 1 from campus.admins) then raise exception 'An admin already exists'; end if;
 if not exists(select 1 from candidate) then raise exception 'Confirm the email first'; end if;
 if exists(select 1 from campus.members m join candidate c on c.id::text=m.id where m.state<>'approved') then raise exception 'Use an independent verified administrative account without an application'; end if;
 insert into campus.admins(id) select id from candidate;
 insert into campus.audit(id,doc) select gen_random_uuid()::text, jsonb_build_object('id',gen_random_uuid()::text,'user','database owner','action','bootstrap','target',id,'reason','One-time administrator','at',floor(extract(epoch from now())*1000)) from candidate;
 update campus.version set rev=rev+1;
end $bootstrap$;
commit;
