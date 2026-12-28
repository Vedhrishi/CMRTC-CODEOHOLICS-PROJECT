\set ON_ERROR_STOP on
begin;
do $test$
declare r text; f regprocedure; locked boolean;
begin
 foreach r in array array['anon','authenticated'] loop
  foreach f in array array['public.campus_read()'::regprocedure,'public.campus_commit(bigint,text,text,jsonb)'::regprocedure,'public.campus_move(text,text,jsonb)'::regprocedure] loop
   if has_function_privilege(r,f,'EXECUTE') then raise exception 'RPC exposed to %',r;end if;
  end loop;
  if has_schema_privilege(r,'campus','USAGE') then raise exception 'Private schema exposed';end if;
 end loop;
 if exists(select from pg_class where relnamespace='campus'::regnamespace and relkind='r' and not relrowsecurity) then raise exception 'RLS disabled';end if;
 if jsonb_array_length(public.campus_read()->'data'->'clubs')<19 then raise exception 'Missing seed';end if;
 insert into campus.members(id,doc) values('test-a','{"roll":"TEST-111","state":"pending"}'),('test-b','{"roll":"TEST-222","state":"approved"}');
 begin
 insert into campus.members(id,doc) values('test-c','{"roll":"test-111","state":"pending"}');
 raise exception 'Duplicate roll accepted';
 exception when unique_violation then null;end;
 insert into campus.seats(id,doc) values('seat-a','{"user":"test-a","room":"A102","seat":1}');
 begin
 insert into campus.seats(id,doc) values('seat-b','{"user":"test-b","room":"A102","seat":1}');
 raise exception 'Duplicate seat accepted';
 exception when unique_violation then null;end;
 select public.campus_commit(-1,'','',null) into locked;
 if locked then raise exception 'Stale write accepted';end if;
end $test$;
rollback;
