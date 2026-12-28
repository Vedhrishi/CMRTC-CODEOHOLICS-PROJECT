-- Only service RPCs can reach canonical records. Projection and command
-- authorization are performed in the same Next server for both adapters.
create schema campus;
revoke all on schema campus from public,anon,authenticated;
create table campus.version (singleton boolean primary key default true check(singleton), rev bigint not null default 1);
insert into campus.version default values;
create table campus.admins(id uuid primary key references auth.users on delete cascade);
create table campus.members(
 id text primary key, doc jsonb not null,
 state text generated always as (doc->>'state') stored not null
 check(state in ('pending','changes requested','approved','rejected','suspended')),
 roll text generated always as (upper(doc->>'roll')) stored not null
);
create unique index active_claim on campus.members(roll) where state <> 'rejected';
create table campus.clubs(id text primary key,doc jsonb not null);
create table campus.leads(id text primary key,doc jsonb not null,
 member text generated always as (doc->>'user') stored references campus.members deferrable initially deferred,
 club text generated always as (doc->>'club') stored references campus.clubs deferrable initially deferred,
 unique(member,club));
create table campus.venues(id text primary key,doc jsonb not null,check ((doc->>'capacity')::integer>0));
create table campus.events(id text primary key,doc jsonb not null,
 club text generated always as (doc->>'club') stored references campus.clubs,
 venue text generated always as (doc->>'venue') stored references campus.venues,
 check ((doc->>'capacity')::int>0 and (doc->>'end')::bigint>(doc->>'start')::bigint));
create index event_club on campus.events(club);
create table campus.passes(id text primary key,doc jsonb not null,
 member text generated always as (doc->>'user') stored references campus.members deferrable initially deferred,
 event text generated always as (doc->>'event') stored references campus.events,
 token text generated always as (doc->>'token') stored unique not null,
 unique(member,event));
create index event_queue on campus.passes(event,((doc->>'at')::bigint));
create table campus.seats(id text primary key,doc jsonb not null,
 member text generated always as (doc->>'user') stored unique references campus.members deferrable initially deferred,
 room text generated always as (doc->>'room') stored,
 seat int generated always as ((doc->>'seat')::int) stored,
 unique(room,seat));
create table campus.notices(id text primary key,doc jsonb not null,
 event text generated always as (nullif(doc->>'event','')) stored references campus.events);
create table campus.messages(id text primary key,doc jsonb not null);
create index inbox on campus.messages((doc->>'user'));
create table campus.credits(id text primary key,doc jsonb not null);
create table campus.reports(id text primary key,doc jsonb not null);
create table campus.audit(id text primary key,doc jsonb not null);
create index audit_time on campus.audit(((doc->>'at')::bigint));
create unlogged table campus.locations(id text primary key,scene text,point jsonb,seen timestamptz default clock_timestamp());
create index location_scene on campus.locations(scene,seen);
create view campus.attendance as select member,event,doc->>'joined' as joined_utc_ms,doc->>'checked' as checked_utc_ms from campus.passes;
do $$ declare t text;begin
 for t in select tablename from pg_tables where schemaname='campus' loop
 execute format('alter table campus.%I enable row level security',t);
 end loop;
end $$;
create function public.campus_read() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('revision',rev,'data',jsonb_build_object(
 'admins',coalesce((select jsonb_agg(id) from campus.admins),'[]'),
 'members',coalesce((select jsonb_agg(doc order by id) from campus.members),'[]'),
 'clubs',coalesce((select jsonb_agg(doc order by id) from campus.clubs),'[]'),
 'leads',coalesce((select jsonb_agg(doc) from campus.leads),'[]'),
 'venues',coalesce((select jsonb_agg(doc) from campus.venues),'[]'),
 'events',coalesce((select jsonb_agg(doc order by (doc->>'start')::bigint) from campus.events),'[]'),
 'passes',coalesce((select jsonb_agg(doc order by (doc->>'at')::bigint,id) from campus.passes),'[]'),
 'seats',coalesce((select jsonb_agg(doc) from campus.seats),'[]'),
 'notices',coalesce((select jsonb_agg(doc) from campus.notices),'[]'),
 'messages',coalesce((select jsonb_agg(doc) from campus.messages),'[]'),
 'reports',coalesce((select jsonb_agg(doc) from campus.reports),'[]'),
 'credits',coalesce((select jsonb_agg(doc) from campus.credits),'[]'),
 'audit',coalesce((select jsonb_agg(doc order by (doc->>'at')::bigint) from campus.audit),'[]')
 )) from campus.version
$$;
-- Optimistic retry around the application command. Revision and target event
-- locks serialize last-seat checks, promotions, check-ins and seat changes.
create function public.campus_commit(expected bigint,actor text,target text,payload jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
declare t text; current_rev bigint;
begin
 select rev into current_rev from campus.version for update;
 if expected is distinct from current_rev then return false;end if;
 if not exists(select 1 from auth.users where id=actor::uuid and email_confirmed_at is not null) then raise exception 'unverified';end if;
 perform 1 from campus.events where id=target for update;
 foreach t in array array['clubs','venues','members','leads','events','passes','notices','credits','reports','messages','seats','audit'] loop
 if jsonb_typeof(payload->t) is distinct from 'array' then raise exception 'invalid payload';end if;
 if t<>'audit' then
 execute format('delete from campus.%I where id not in (select elem->>''id'' from jsonb_array_elements($1) elem)',t) using payload->t;
 end if;
 if t='audit' then
 insert into campus.audit select elem->>'id',elem from jsonb_array_elements(payload->t) elem where elem->>'user'=actor on conflict do nothing;
 else
 execute format('insert into campus.%I as dest (id,doc) select elem->>''id'',elem from jsonb_array_elements($1) elem on conflict(id) do update set doc=excluded.doc where dest.doc is distinct from excluded.doc',t) using payload->t;
 end if;
 end loop;
 if exists(select 1 from campus.events e where (select count(*) from campus.passes p where p.event=e.id and p.doc->>'wait'='false')>(e.doc->>'capacity')::int) then raise exception 'capacity exceeded';end if;
 delete from campus.locations l where not exists(select 1 from campus.members m where m.id=l.id and m.state='approved' and m.doc->>'presence'='true' and m.doc->>'hidden'='false');
 update campus.version set rev=rev+1;
 for t in select distinct scene from campus.locations where seen>now()-interval '6 seconds' loop
 perform realtime.send('{}'::jsonb,'refresh','campus:'||t,true);
 end loop;
 return true;
end $$;
create function public.campus_move(actor text,scene text,point jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m jsonb; output jsonb; current_seat int; ms bigint:=(extract(epoch from clock_timestamp())*1000)::bigint;
begin
 select doc into m from campus.members where id=actor and state='approved';
 if m is null then return '[]';end if;
 if length(scene)>130 or abs((point->>'x')::numeric)>920 or abs((point->>'y')::numeric)>960 then raise exception 'invalid point';end if;
 if scene like 'event:%' and not exists(select 1 from campus.passes where member=actor and event=substr(scene,7) and doc?'joined') then return '[]';end if;
 select seat into current_seat from campus.seats where member=actor and room=scene and (doc->>'expires')::bigint>ms;
 if current_seat is not null and exists(select 1 from campus.seats where member=actor and (doc->>'expires')::bigint<ms+18000) then
 perform 1 from campus.version for update;
 update campus.seats set doc=jsonb_set(doc,'{expires}',to_jsonb(ms+30000)) where member=actor and room=scene and (doc->>'expires')::bigint>ms;
 update campus.version set rev=rev+1;
 end if;
 if m->>'presence'<>'true' or m->>'hidden'='true' then return '[]';end if;
 delete from campus.locations where seen<now()-interval '10 seconds';
 insert into campus.locations(id,scene,point) values(actor,scene,point||jsonb_strip_nulls(jsonb_build_object('seat',current_seat)))
 on conflict(id) do update set point=excluded.point,scene=excluded.scene,seen=clock_timestamp();
 select jsonb_agg(l.point||jsonb_build_object('id',l.id)) into output
 from campus.locations l join campus.members u on u.id=l.id where l.id<>actor and l.scene=campus_move.scene and l.seen>now()-interval '6 seconds'
 and u.state='approved' and u.doc->>'presence'='true' and u.doc->>'hidden'='false'
 and not (u.doc->'blocks' ? actor) and not (m->'blocks' ? l.id);
 return coalesce(output,'[]');
end $$;
revoke all on function public.campus_read(),public.campus_commit(bigint,text,text,jsonb),public.campus_move(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.campus_read(),public.campus_commit(bigint,text,text,jsonb),public.campus_move(text,text,jsonb) to service_role;
create function public.campus_subscribed(topic text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from campus.members m join campus.locations l on l.id=m.id where m.id=auth.uid()::text and m.state='approved' and m.doc->>'presence'='true' and m.doc->>'hidden'='false' and topic='campus:'||l.scene)
$$;
revoke all on function public.campus_subscribed(text) from public,anon;
grant execute on function public.campus_subscribed(text) to authenticated;
create policy campus_read_signal on realtime.messages for select to authenticated using (public.campus_subscribed(realtime.topic()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('campus-art','campus-art',false,2097152,array['image/png','image/jpeg','image/webp']) on conflict do nothing;
-- Uploads and downloads go through the server. No client policies grant access.
create policy campus_no_direct_write on storage.objects as restrictive for insert to authenticated,anon with check(bucket_id<>'campus-art');
