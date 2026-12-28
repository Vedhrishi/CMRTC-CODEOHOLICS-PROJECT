-- Cricket partners stand a full pitch apart, so they count up to 25 m away. Everything else keeps 15 m.
create or replace function public.game_beat(x numeric,z numeric,activity text default null,inputs int default 0,partners uuid[] default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare p game.players; a game.activities; t timestamptz:=clock_timestamp(); gap numeric; part numeric; mins int; paid int; team boolean:=false; pool text; doing text; rests boolean; there timestamptz;
begin
 p:=game.playing();
 if (game_beat.x between -5000 and 5000 and game_beat.z between -5000 and 5000) is not true then raise exception 'Invalid position';end if;
 select * into a from game.activities where id=coalesce(game_beat.activity,'campus');
 if a.id is null then raise exception 'Unknown activity';end if;
 rests:=a.energy>=0;
 -- Not at the right place, not enough level, or worn out: it counts as campus time.
 if not exists(select 1 from game.places g where g.id=any(a.places) and game.inside(g.id,game_beat.x,game_beat.z) and g.min_level<=p.level)
 or (a.energy<0 and p.tired) then select * into a from game.activities where id='campus';end if;
 doing:=a.id;
 -- A partner counts only if their own check-ins put them here, busy with the same thing.
 if a.id<>'campus' then
 team:=exists(select 1 from game.players o where o.id=any(partners[1:20]) and o.id<>p.id and o.status='active' and o.seen>t-interval '20 seconds'
 and o.activity=case a.id when 'spot' then 'weights' else a.id end and sqrt((o.x-game_beat.x)^2+(o.z-game_beat.z)^2)<=case a.id when 'cricket' then 25 else 15 end);
 if a.needs_partner and not team then select * into a from game.activities where id='campus';end if;
 end if;
 gap:=extract(epoch from t-p.seen);
 -- Walking takes time: a jump adds the seconds it would have taken at 9 m/s. New players start at the gate.
 there:=coalesce(greatest(p.arrives,p.seen),t)+make_interval(secs=>(sqrt((game_beat.x-coalesce(p.x,0))^2+(game_beat.z-coalesce(p.z,0))^2)/9)::float8);
 -- Sitting still is rest: it brings energy back and pays nothing.
 if gap between 0 and 45 and coalesce(inputs,0)<=0 and rests then
 update game.players u set energy=least(100,u.energy+least(gap,20)/60) where u.id=p.id;
 end if;
 -- Time counts only between two close check-ins with real input, reachable on foot, inside the campus.
 if gap between 0 and 45 and coalesce(inputs,0)>0 and game.inside('campus',game_beat.x,game_beat.z)
 and there<=t+interval '1.5 seconds' then
 gap:=least(gap,20);
 -- The stretch since the last check-in belongs to an activity only if it was already running then.
 if a.id<>p.activity then select * into a from game.activities where id='campus';team:=false;end if;
 pool:=a.id||case when team then '+team' else '' end;
 part:=coalesce((p.seconds->>pool)::numeric,0)+gap;
 mins:=floor(part/60);
 update game.players u set seconds=u.seconds||jsonb_build_object(pool,round(part-mins*60,3)),
 -- Trying to play on while worn out is not rest.
 energy=greatest(0,least(100,u.energy+case when a.energy>0 and not rests then 0 else a.energy*gap/60 end)),
 strength=least(100,u.strength+a.strength*gap/60),stamina=least(100,u.stamina+a.stamina*gap/60),agility=least(100,u.agility+a.agility*gap/60)
 where u.id=p.id;
 if mins>0 then
 paid:=mins;
 if a.kind='sport' then
 select greatest(0,least(mins,s.sport_minutes-coalesce((select sum(l.times) from game.ledger l where l.player=p.id and l.day=game.today() and l.kind='sport'),0)))
 into paid from game.settings s;
 end if;
 -- Playing together: 1 extra point a minute and half as much xp again.
 perform game.pay(p.id,a.kind,pool,mins,paid*a.tokens,mins+case when team then paid else 0 end,
 case when team and not a.needs_partner then paid*a.xp*3/2 else paid*a.xp end);
 end if;
 end if;
 update game.players u set x=game_beat.x,z=game_beat.z,seen=t,arrives=there,
 tired=u.energy<=0 or (u.tired and u.energy<20),activity=case when coalesce(inputs,0)>0 then doing else 'campus' end where u.id=p.id;
 return game.view(p.id);
end $$;
