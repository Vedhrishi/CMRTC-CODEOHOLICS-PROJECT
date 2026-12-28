create or replace function public.campus_move(actor text,scene text,point jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m jsonb; output jsonb; current_seat int; ms bigint:=(extract(epoch from clock_timestamp())*1000)::bigint;
begin
 select doc into m from campus.members where id=actor and state='approved';
 if m is null then return '[]';end if;
 if length(scene)>130 or abs((point->>'x')::numeric)>960 or abs((point->>'y')::numeric)>1040 then raise exception 'invalid point';end if;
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
