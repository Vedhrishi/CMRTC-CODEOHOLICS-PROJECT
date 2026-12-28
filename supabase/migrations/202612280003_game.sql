-- Player accounts for the /play game. Browsers can only call the public.game_*
-- functions at the end of this file. They never send an amount: every reward
-- is worked out here, from the database clock and the tables of rules below.
create schema game;
revoke all on schema game from public,anon,authenticated;

-- Rules. Edit these rows to rebalance the game.
create table game.settings(singleton boolean primary key default true check(singleton),
 approval boolean not null default false, -- true: new players wait for an admin
 sport_minutes int not null default 240); -- paid sport minutes per player per day
insert into game.settings default values;
create table game.places(id text primary key,x1 numeric not null,x2 numeric not null,z1 numeric not null,z2 numeric not null,
 min_level int not null default 1,check(x1<x2 and z1<z2));
insert into game.places values
('campus',-168,66,-236,0,1),
('block-a',15,61,-48,-6,1),('block-b',15,61,-92,-50,1),('block-c',15,61,-134,-92,1),
('library',-78.5,-23.5,-188,-154,3),('gym',-131.5,-82.5,-189.5,-154.5,2),
('canteen',-48.5,-25.5,-230,-206,1),('ground',-139,-23,-149,-17,1),('court',-46,-28,-153,-123,1);
-- Every amount is per minute.
create table game.activities(id text primary key,kind text not null check(kind in('campus','sport','gym','study')),
 places text[] not null,tokens int not null default 0,xp int not null,energy int not null,
 strength numeric not null default 0,stamina numeric not null default 0,agility numeric not null default 0,
 needs_partner boolean not null default false);
insert into game.activities values
('campus','campus','{campus}',0,1,1,0,0,0),
('cricket','sport','{ground}',5,4,-2,0,.2,.3),
('football','sport','{ground}',5,4,-2,0,.3,.2),
('basketball','sport','{court}',5,4,-2,0,.2,.3),
('badminton','sport','{gym}',5,4,-2,0,.2,.3),
('weights','gym','{gym}',0,6,-2,.5,0,0),
('treadmill','gym','{gym}',0,6,-2,0,.5,0),
('study','study','{library}',0,5,1,0,0,0),
('class','study','{block-a,block-b,block-c}',0,5,1,0,0,0);
-- Helping someone who is lifting weights.
insert into game.activities values('spot','gym','{gym}',0,6,0,0,0,0,true);
create table game.chores(id text primary key,places text[] not null,points int not null,xp int not null,per_day int not null,
 seconds int not null); -- shortest time the work can take
insert into game.chores values
('sweep-corridor','{block-a,block-b,block-c}',10,10,3,15),('water-plants','{campus}',8,8,3,10),
('pick-litter','{campus}',5,5,5,6),('arrange-books','{library}',12,12,3,15);
create table game.foods(id text primary key,tokens int not null check(tokens>0),energy int not null check(energy>0));
insert into game.foods values('samosa',5,15),('chai',3,8),('dosa',12,35),('biryani',25,70);
-- Where a player has to stand to paint each wall.
create table game.walls(id text primary key,x1 numeric not null,x2 numeric not null,z1 numeric not null,z2 numeric not null,check(x1<x2 and z1<z2));
insert into game.walls values('wall-gate',16,32,-9,0),('wall-east',-168,-159,-79,-61),('wall-court',-24,-13,-181,-165),('wall-block-a',18,30,-6,0);

-- Player data.
-- Names that look alike count as the same name: 0wner = Owner, Bot_1 = bot l.
create function game.name_key(name text) returns text language sql immutable set search_path='' as $$
 select regexp_replace(translate(lower(name),'0134578i','oleastbl'),'[ _.-]','','g') $$;
create table game.players(id uuid primary key references auth.users on delete cascade,
 name text not null,character jsonb not null,
 status text not null default 'active' check(status in('active','pending','kicked','banned')),
 reason text not null default '',kicked_until timestamptz,
 points int not null default 0 check(points>=0),tokens int not null default 0 check(tokens>=0),xp int not null default 0 check(xp>=0),
 level int generated always as (1+floor(sqrt(xp/50.0))::int) stored,
 energy numeric not null default 100 check(energy between 0 and 100),
 strength numeric not null default 0,stamina numeric not null default 0,agility numeric not null default 0,
 x numeric,z numeric,activity text not null default 'campus',seen timestamptz,
 arrives timestamptz, -- when the player could have reached x,z on foot
 tired boolean not null default false, -- energy ran out: no sport or gym until food or rest
 chore text,chore_at timestamptz,
 seconds jsonb not null default '{}', -- part-minutes not yet paid, by activity
 joined timestamptz not null default clock_timestamp());
create unique index player_name on game.players(game.name_key(name));
create index player_rank on game.players(points desc,xp desc);
-- Where every balance came from: one row per player, day and source.
create table game.ledger(player uuid not null references game.players on delete cascade,day date not null,
 kind text not null,ref text not null,times int not null,tokens int not null,points int not null,xp int not null,
 primary key(player,day,kind,ref));
create table game.graffiti(id uuid primary key default gen_random_uuid(),player uuid not null references game.players on delete cascade,
 wall text not null references game.walls,
 art jsonb not null,painted timestamptz not null default clock_timestamp(),hidden boolean not null default false);
create index graffiti_wall on game.graffiti(wall,painted);
create table game.reports(graffiti uuid not null references game.graffiti on delete cascade,
 player uuid not null references game.players on delete cascade,reason text not null check(length(reason)<=300),
 primary key(graffiti,player));
create table game.admins(id uuid primary key references auth.users on delete cascade,owner boolean not null default false);
create table game.admin_log(id bigint generated always as identity primary key,at timestamptz not null default clock_timestamp(),
 admin uuid,action text not null,target text not null,reason text not null default '');
do $$ declare t text;begin
 for t in select tablename from pg_tables where schemaname='game' loop
 execute format('alter table game.%I enable row level security',t);
 end loop;
end $$;

-- Helpers. Not reachable from a browser.
create function game.today() returns date language sql stable set search_path='' as $$
 select (clock_timestamp() at time zone 'Asia/Kolkata')::date $$;
create function game.caller() returns uuid language plpgsql stable set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null) then
 raise exception 'Sign in first';end if;
 return auth.uid();
end $$;
create function game.inside(place text,x numeric,z numeric) returns boolean language sql stable set search_path='' as $$
 select coalesce((select $2 between p.x1-3 and p.x2+3 and $3 between p.z1-3 and p.z2+3 from game.places p where p.id=$1),false) $$;
-- Locks the caller's row, so two tabs or a double click are handled in turn.
create function game.playing() returns game.players language plpgsql set search_path='' as $$
declare p game.players;
begin
 select * into p from game.players where id=game.caller() for update;
 if p.id is null then raise exception 'Choose a character first';end if;
 if p.status='kicked' and p.kicked_until<=clock_timestamp() then
 update game.players set status='active',reason='',kicked_until=null where id=p.id returning * into p;end if;
 if p.status<>'active' then
 raise exception '%',case p.status when 'pending' then 'An admin has to approve you first' else 'An admin removed you from the game' end;end if;
 return p;
end $$;
-- For anything done at a place: checked in just now, and really walked there.
create function game.arrived(p game.players) returns void language plpgsql stable set search_path='' as $$
begin
 if p.seen is null or p.seen<clock_timestamp()-interval '45 seconds' or p.arrives>clock_timestamp()+interval '1.5 seconds' then
 raise exception 'You are not there yet';end if;
end $$;
create function game.pay(who uuid,kind text,ref text,times int,tokens int,points int,xp int) returns void language sql set search_path='' as $$
 insert into game.ledger as l values(who,game.today(),kind,ref,times,tokens,points,xp)
 on conflict(player,day,kind,ref) do update set times=l.times+excluded.times,tokens=l.tokens+excluded.tokens,points=l.points+excluded.points,xp=l.xp+excluded.xp;
 update game.players p set tokens=p.tokens+pay.tokens,points=p.points+pay.points,xp=p.xp+pay.xp where p.id=who;
$$;
create function game.view(who uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',who,'name',p.name,'character',p.character,'level',coalesce(p.level,1),'xp',coalesce(p.xp,0),
 'points',coalesce(p.points,0),'tokens',coalesce(p.tokens,0),'energy',round(coalesce(p.energy,100),1),'tired',coalesce(p.tired,false),
 'stats',jsonb_build_object('strength',round(coalesce(p.strength,0),1),'stamina',round(coalesce(p.stamina,0),1),'agility',round(coalesce(p.agility,0),1)),
 'choresToday',coalesce((select jsonb_object_agg(ref,times) from game.ledger where player=who and day=game.today() and kind='chore'),'{}'),
 'status',case when p.status='kicked' and p.kicked_until<=clock_timestamp() then 'active' else coalesce(p.status,'active') end,
 'reason',coalesce(p.reason,''),'admin',exists(select 1 from game.admins a where a.id=who),
 'serverTime',floor(extract(epoch from clock_timestamp())*1000))
 from (select who) w left join game.players p on p.id=w.who $$;

-- Player functions.
create function public.game_me() returns jsonb language sql stable security definer set search_path='' as $$ select game.view(game.caller()) $$;
create function public.game_join(name text,looks jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid:=game.caller(); label text:=regexp_replace(btrim(game_join.name),'\s+',' ','g');
begin
 if (label ~ '^[A-Za-z0-9][A-Za-z0-9 _.-]{2,19}$') is not true then raise exception 'Use 3 to 20 letters or numbers for your name';end if;
 -- name_key turns i into l, so these are spelled that way.
 if game.name_key(label) ~ '(admln|moderator|offlclal)' or exists(select 1 from regexp_split_to_table(label,'[ _.-]+') w
 where game.name_key(w) ~ '^(the)?(owner|staff|system|mod|cmrtc)[l0-9]*$') or game.name_key(label) ~ '^(the)?(owner|staff|system)[l0-9]*$' then raise exception 'That name is reserved';end if;
 -- Only a known character is ever saved, because every other player's game loads it.
 looks:=jsonb_build_object('model',case when looks->>'model' in('arjun','ananya','dev','meera','kabir','sana','rahul','priya') then looks->>'model' else 'arjun' end);
 if exists(select 1 from game.players p where p.id=who) then
 perform game.playing();
 update game.players p set name=label,character=game_join.looks where p.id=who;
 else
 insert into game.players(id,name,character,status) select who,label,game_join.looks,case when approval then 'pending' else 'active' end from game.settings;
 end if;
 return game.view(who);
exception when unique_violation then raise exception 'That name is taken';
end $$;
create function public.game_beat(x numeric,z numeric,activity text default null,inputs int default 0,partners uuid[] default '{}') returns jsonb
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
 and o.activity=case a.id when 'spot' then 'weights' else a.id end and sqrt((o.x-game_beat.x)^2+(o.z-game_beat.z)^2)<=15);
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
create function game.chore_place(p game.players,chore text) returns game.chores language plpgsql stable set search_path='' as $$
declare c game.chores;
begin
 select * into c from game.chores where id=chore_place.chore;
 if c.id is null then raise exception 'Unknown chore';end if;
 perform game.arrived(p);
 if not exists(select 1 from game.places g where g.id=any(c.places) and game.inside(g.id,p.x,p.z) and g.min_level<=p.level) then raise exception 'Go to the right place for this chore';end if;
 if (select times from game.ledger where player=p.id and day=game.today() and kind='chore' and ref=c.id)>=c.per_day then raise exception 'You have done this chore enough today';end if;
 return c;
end $$;
create function public.game_chore_start(chore text) returns jsonb language plpgsql security definer set search_path='' as $$
declare p game.players:=game.playing(); c game.chores:=game.chore_place(p,game_chore_start.chore);
begin
 update game.players u set chore=c.id,chore_at=clock_timestamp() where u.id=p.id;
 return game.view(p.id);
end $$;
create function public.game_chore(chore text) returns jsonb language plpgsql security definer set search_path='' as $$
declare p game.players:=game.playing(); c game.chores:=game.chore_place(p,game_chore.chore);
begin
 if p.chore is distinct from c.id or p.chore_at<clock_timestamp()-interval '10 minutes' then raise exception 'Start the chore first';end if;
 if p.chore_at>clock_timestamp()-make_interval(secs=>c.seconds) then raise exception 'The work is not finished yet';end if;
 update game.players u set chore=null where u.id=p.id;
 perform game.pay(p.id,'chore',c.id,1,0,c.points,c.xp);
 return game.view(p.id);
end $$;
create function public.game_buy(food text) returns jsonb language plpgsql security definer set search_path='' as $$
declare p game.players; f game.foods;
begin
 p:=game.playing();
 select * into f from game.foods where id=food;
 if f.id is null then raise exception 'That is not on the menu';end if;
 perform game.arrived(p);
 if not game.inside('canteen',p.x,p.z) then raise exception 'Go to the canteen to buy food';end if;
 if p.energy>=100 then raise exception 'You are already full';end if;
 if p.tokens<f.tokens then raise exception 'You need % tokens',f.tokens;end if;
 update game.players set energy=least(100,energy+f.energy),tired=false where id=p.id;
 perform game.pay(p.id,'food',f.id,1,-f.tokens,0,0);
 return game.view(p.id);
end $$;
create function public.game_leaderboard() returns jsonb language plpgsql security definer set search_path='' as $$
declare p game.players:=game.playing();
begin
 return (with ranked as (select row_number() over(order by u.points desc,u.xp desc,u.joined,u.id) as rank,u.* from game.players u where u.status in('active','kicked'))
 select jsonb_agg(jsonb_build_object('rank',r.rank,'name',r.name,'level',r.level,'points',r.points,'tokens',r.tokens,
 'online',coalesce(r.seen>clock_timestamp()-interval '45 seconds',false),'me',r.id=p.id) order by r.rank)
 from ranked r where r.rank<=50 or r.id=p.id);
end $$;
create function public.game_graffiti(wall text,since numeric default 0) returns jsonb language plpgsql security definer set search_path='' as $$
declare p game.players:=game.playing();
begin
 return coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'wall',g.wall,'art',g.art,'by',u.name,'mine',g.player=p.id,'painted',floor(extract(epoch from g.painted)*1000)) order by g.painted)
 from game.graffiti g join game.players u on u.id=g.player where g.wall=game_graffiti.wall and not g.hidden and u.status<>'banned'
 and g.painted>greatest(clock_timestamp()-interval '7 days',to_timestamp((least(greatest(coalesce(since,0),0),1e14)/1000)::float8))),'[]');
end $$;
create function public.game_paint(wall text,art jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare p game.players:=game.playing(); w game.walls; key uuid;
begin
 select * into w from game.walls where id=game_paint.wall;
 if w.id is null then raise exception 'You cannot paint there';end if;
 perform game.arrived(p);
 if not(p.x between w.x1-3 and w.x2+3 and p.z between w.z1-3 and w.z2+3) then raise exception 'Go to the wall to paint it';end if;
 if (length(game_paint.art::text)<=8000 and jsonb_typeof(game_paint.art->'strokes')='array') is not true then raise exception 'That drawing is too big';end if;
 if jsonb_array_length(game_paint.art->'strokes') not between 1 and 200 or exists(select 1 from jsonb_array_elements(game_paint.art->'strokes') s where
 (s->>'color' ~ '^#[0-9a-fA-F]{6}$' and jsonb_typeof(s->'size')='number' and jsonb_typeof(s->'points')='array') is not true) then raise exception 'Invalid drawing';end if;
 -- Brush width is a share of the wall's height.
 if exists(select 1 from jsonb_array_elements(game_paint.art->'strokes') s where (s->>'size')::numeric not between 0.002 and 0.1
 or jsonb_array_length(s->'points') not between 1 and 500) then raise exception 'Invalid drawing';end if;
 if exists(select 1 from jsonb_array_elements(game_paint.art->'strokes') s,jsonb_array_elements(s->'points') q where
 (jsonb_typeof(q)='array' and jsonb_typeof(q->0)='number' and jsonb_typeof(q->1)='number' and jsonb_array_length(q)=2) is not true) then raise exception 'Invalid drawing';end if;
 if exists(select 1 from jsonb_array_elements(game_paint.art->'strokes') s,jsonb_array_elements(s->'points') q where
 (q->>0)::numeric not between 0 and 1 or (q->>1)::numeric not between 0 and 1) then raise exception 'Invalid drawing';end if;
 delete from game.graffiti where painted<clock_timestamp()-interval '7 days';
 if (select count(*) from game.graffiti g where g.player=p.id and g.painted>clock_timestamp()-interval '1 day')>=5 then raise exception 'You can paint 5 times a day';end if;
 -- Keeps every wall small enough to load whole, so nothing vanishes before its 7 days.
 if (select count(*) from game.graffiti g where g.player=p.id)>=10 then raise exception 'You already have 10 drawings up. Wait for the cleaners.';end if;
 insert into game.graffiti(player,wall,art) select p.id,w.id,jsonb_build_object('strokes',jsonb_agg(jsonb_build_object('color',s->'color','size',s->'size','points',s->'points') order by n))
 from jsonb_array_elements(game_paint.art->'strokes') with ordinality e(s,n) returning id into key;
 return jsonb_build_object('id',key);
end $$;
create function public.game_report(id uuid,reason text) returns void language plpgsql security definer set search_path='' as $$
declare p game.players:=game.playing();
begin
 if not exists(select 1 from game.graffiti g where g.id=game_report.id) then raise exception 'Already cleaned';end if;
 insert into game.reports values(game_report.id,p.id,left(coalesce(game_report.reason,''),300)) on conflict do nothing;
 -- Three different players hide a drawing until an admin looks at it.
 update game.graffiti g set hidden=true where g.id=game_report.id and (select count(*) from game.reports r where r.graffiti=g.id)>=3;
end $$;

-- Admin functions. Admins decide who stays; nobody can grant points or tokens here.
create function game.admin(owner_only boolean default false) returns uuid language plpgsql stable set search_path='' as $$
begin
 if not exists(select 1 from game.admins a where a.id=game.caller() and (a.owner or not owner_only)) then raise exception 'Admins only';end if;
 return auth.uid();
end $$;
create function public.game_admin(search text default '') returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid:=game.admin();
begin
 return jsonb_build_object('owner',(select a.owner from game.admins a where a.id=who),'approval',(select s.approval from game.settings s),
 'players',coalesce((select jsonb_agg(to_jsonb(q)) from (select p.id,p.name,u.email,p.level,p.points,p.tokens,p.joined,p.reason,
 case when p.status='kicked' and p.kicked_until<=clock_timestamp() then 'active' else p.status end as status,
 coalesce(p.seen>clock_timestamp()-interval '45 seconds',false) as online,
 exists(select 1 from game.admins a where a.id=p.id) as admin,p.id=who as self,
 -- True means someone edited a balance by hand in the database.
 (select (coalesce(sum(l.tokens),0),coalesce(sum(l.points),0),coalesce(sum(l.xp),0)) from game.ledger l where l.player=p.id) is distinct from (p.tokens::bigint,p.points::bigint,p.xp::bigint) as mismatch
 from game.players p join auth.users u on u.id=p.id
 where search='' or strpos(lower(p.name),lower(search))>0 or strpos(lower(u.email),lower(search))>0
 order by p.status<>'pending',p.seen desc nulls last limit 100) q),'[]'),
 'graffiti',coalesce((select jsonb_agg(to_jsonb(q)) from (select g.id,g.wall,g.art,g.hidden,p.name as by,
 (select jsonb_agg(r.reason) from game.reports r where r.graffiti=g.id) as reports from game.graffiti g join game.players p on p.id=g.player
 where exists(select 1 from game.reports r where r.graffiti=g.id) order by g.painted desc limit 50) q),'[]'),
 'log',coalesce((select jsonb_agg(to_jsonb(q)) from (select l.at,l.action,l.target,l.reason,coalesce(p.name,'Owner') as by from game.admin_log l left join game.players p on p.id=l.admin order by l.id desc limit 50) q),'[]'));
end $$;
-- Every drawing on one wall, so admins can clean things nobody reported.
create function public.game_admin_wall(wall text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid:=game.admin();
begin
 return coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'wall',g.wall,'art',g.art,'hidden',g.hidden,'by',p.name,'reports','[]'::jsonb) order by g.painted desc)
 from game.graffiti g join game.players p on p.id=g.player where g.wall=game_admin_wall.wall and g.painted>clock_timestamp()-interval '7 days'),'[]');
end $$;
create function public.game_admin_player(player uuid,action text,reason text default '') returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=game.admin(action in('make admin','remove admin')); label text;
begin
 if player=who then raise exception 'You cannot do this to yourself';end if;
 select p.name into label from game.players p where p.id=player for update;
 if label is null then raise exception 'Player not found';end if;
 if action in('allow','kick','ban') then
 if exists(select 1 from game.admins a where a.id=player) then raise exception 'Remove their admin role first';end if;
 if action<>'allow' and btrim(coalesce(game_admin_player.reason,''))='' then raise exception 'Give a reason';end if;
 if action='kick' and not exists(select 1 from game.players p where p.id=player and p.status='active') then raise exception 'Only someone who is playing can be kicked';end if;
 update game.players p set status=case action when 'allow' then 'active' when 'kick' then 'kicked' else 'banned' end,
 reason=case action when 'allow' then '' else left(game_admin_player.reason,300) end,
 kicked_until=case action when 'kick' then clock_timestamp()+interval '15 minutes' end,seen=null where p.id=player;
 elsif action='make admin' then insert into game.admins(id) values(player) on conflict do nothing;
 elsif action='remove admin' then delete from game.admins a where a.id=player and not a.owner;
 else raise exception 'Unknown action';end if;
 insert into game.admin_log(admin,action,target,reason) values(who,game_admin_player.action,label,left(coalesce(game_admin_player.reason,''),300));
end $$;
create function public.game_admin_graffiti(id uuid,keep boolean) returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=game.admin();
begin
 if keep then
 delete from game.reports r where r.graffiti=game_admin_graffiti.id;
 update game.graffiti g set hidden=false where g.id=game_admin_graffiti.id;
 else delete from game.graffiti g where g.id=game_admin_graffiti.id;end if;
 insert into game.admin_log(admin,action,target) values(who,case when keep then 'keep graffiti' else 'clean graffiti' end,game_admin_graffiti.id::text);
end $$;
create function public.game_admin_approval(needed boolean) returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=game.admin();
begin
 update game.settings set approval=needed where singleton;
 insert into game.admin_log(admin,action,target) values(who,case when needed then 'approval on' else 'approval off' end,'new players');
end $$;
-- Run once in the Supabase SQL editor after signing in: select game.make_owner('you@example.com');
create function game.make_owner(address text) returns text language plpgsql set search_path='' as $$
declare key uuid;
begin
 select id into key from auth.users where lower(email)=lower(address) and email_confirmed_at is not null;
 if key is null then raise exception 'Sign in to the game with this email first';end if;
 if exists(select 1 from game.admins where owner) then raise exception 'The game already has an owner';end if;
 insert into game.admins values(key,true) on conflict(id) do update set owner=true;
 return 'Owner set';
end $$;

do $$ declare f regprocedure;begin
 for f in select p.oid::regprocedure from pg_proc p where p.pronamespace in('game'::regnamespace,'public'::regnamespace)
 and (p.pronamespace='game'::regnamespace or p.proname ~ '^game_') loop
 execute format('revoke all on function %s from public,anon,authenticated',f);
 if f::text !~ '^game\.' then execute format('grant execute on function %s to authenticated',f);end if;
 end loop;
end $$;
