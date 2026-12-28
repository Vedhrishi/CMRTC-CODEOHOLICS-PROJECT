-- Events, notices and friends for the /play game, on top of 202612280003_game.sql.
-- Same rule as there: browsers can only call the public.game_* functions below.
create table game.groups(id text primary key,name text not null,kind text not null check(kind in('college','department','club')));
insert into game.groups values
('college','CMR Technical Campus','college'),
('cse','Computer Science and Engineering','department'),('aiml','CSE (AI and Machine Learning)','department'),
('ds','CSE (Data Science)','department'),('it','Information Technology','department'),
('ece','Electronics and Communication Engineering','department'),
('hs','Humanities and Sciences','department'),('mba','Business Administration (MBA)','department'),
-- The same 19 clubs and ids as src/catalogue.ts.
('codeoholics','CodeOHolics Club','club'),('intel','Intel Club','club'),('idea-genesis','Idea Genesis Club','club'),
('robotics','Robotics Club','club'),('innovative','Innovative Club','club'),('akriti','Akriti','club'),
('the-lexis','The Lexis Club','club'),('film-photography','Film & Photography Club (FAP)','club'),('luminous','Luminous Club','club'),
('sahaya','Sahaya','club'),('nss-unit','NSS Unit','club'),('ncc','NCC','club'),('sports','Sports Club','club'),
('parivartana','Parivartana','club'),('acse','ACSE','club'),('ieee','IEEE','club'),('csi','CSI','club'),('iste','ISTE','club'),('aimers','AIMERS','club');
-- Where events happen. Ids match game.places where the game has such a place.
-- No x and z means the place is not built in the game yet, so it gets no marker.
create table game.venues(id text primary key,name text not null,x numeric,z numeric,check((x is null)=(z is null)));
insert into game.venues values
('gate','Main gate',0,-8),('block-a','Block A',15,-27),('block-b','Block B',15,-71),('block-c','Block C',15,-113),
('auditorium','Auditorium',null,null),('library','Library',-55,-154),('gym','Gym hall',-107,-154),
('canteen','Canteen',-37,-206),('ground','Playground',-81,-83),('court','Basketball court',-37,-138);
-- Who may post for which department, club or the college. Admins may post for all.
create table game.posters(player uuid not null references game.players on delete cascade,
 grp text not null references game.groups on delete cascade,primary key(player,grp));
create table game.posts(id uuid primary key default gen_random_uuid(),kind text not null check(kind in('event','notice')),
 grp text not null references game.groups,title text not null,body text not null default '',link text not null default '',
 -- An event runs from starts to ends. A notice is shown from starts to ends.
 starts timestamptz not null,ends timestamptz not null,
 place text references game.venues, -- events only
 setting text check(setting in('game','college','both')), -- events only: held in the game, at the real college, or both
 capacity int check(capacity between 1 and 5000), -- empty means no limit
 pinned boolean not null default false,
 state text not null check(state in('waiting','returned','published','cancelled')),reason text not null default '',
 author uuid references auth.users on delete set null,created timestamptz not null default clock_timestamp(),
 changed timestamptz not null default clock_timestamp(),published timestamptz,
 check(ends>starts),check((kind='event')=(place is not null and setting is not null)),check(kind='event' or capacity is null));
create index post_ends on game.posts(ends);
create index post_group on game.posts(grp);
create table game.going(post uuid not null references game.posts on delete cascade,player uuid not null references game.players on delete cascade,
 at timestamptz not null default clock_timestamp(),
 -- When they got their place; empty while they wait. Later than "at" means it came from the waitlist.
 placed timestamptz,primary key(post,player));
create table game.profiles(player uuid primary key references game.players on delete cascade,
 about text not null default '',grp text references game.groups on delete set null,year text not null default '',link text not null default '',
 -- When the player last opened each list.
 read timestamptz not null default '-infinity',read_notices timestamptz not null default '-infinity');
-- A row each way makes two players friends. One row alone is a request.
create table game.follows(player uuid not null references game.players on delete cascade,other uuid not null references game.players on delete cascade,
 at timestamptz not null default clock_timestamp(),primary key(player,other),check(player<>other));
create index follow_other on game.follows(other);
create table game.blocks(player uuid not null references game.players on delete cascade,other uuid not null references game.players on delete cascade,
 primary key(player,other),check(player<>other));
create table game.person_reports(player uuid not null references game.players on delete cascade,by uuid not null references game.players on delete cascade,
 reason text not null,at timestamptz not null default clock_timestamp(),primary key(player,by));

-- Helpers. Not reachable from a browser.
create function game.ms(t timestamptz) returns numeric language sql immutable set search_path='' as $$ select floor(extract(epoch from t)*1000) $$;
create function game.is_admin(who uuid) returns boolean language sql stable set search_path='' as $$ select exists(select 1 from game.admins a where a.id=who) $$;
create function game.friends(a uuid,b uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select 1 from game.follows f where f.player=a and f.other=b) and exists(select 1 from game.follows f where f.player=b and f.other=a) $$;
create function game.blocked(a uuid,b uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select 1 from game.blocks k where (k.player=a and k.other=b) or (k.player=b and k.other=a)) $$;
create function game.good_link(link text) returns boolean language sql immutable set search_path='' as $$
 select link='' or (length(link)<=300 and link ~ '^https://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+(/[^[:space:]]*)?$') $$;
-- Everyone signed up, first come first served. Seats beyond the capacity are the waitlist,
-- so a free seat goes to the next person without any extra step.
create function game.roster(post uuid) returns table(player uuid,name text,spot bigint) language sql stable set search_path='' as $$
 select g.player,p.name,row_number() over(order by g.at,g.player) from game.going g join game.players p on p.id=g.player
 where g.post=roster.post and p.status<>'banned' $$;
-- Keeps placed right whenever someone joins, leaves or is banned, or the number of places changes.
create function game.seat(event uuid,joining boolean) returns void language plpgsql set search_path='' as $$
declare p game.posts;
begin
 select * into p from game.posts q where q.id=seat.event for update;
 if p.id is null or p.ends<=clock_timestamp() then return;end if;
 update game.going g set placed=case when r.spot>p.capacity then null when seat.joining then g.at else clock_timestamp() end
 from game.roster(p.id) r where g.post=p.id and g.player=r.player and (g.placed is null)=(p.capacity is null or r.spot<=p.capacity);
end $$;
create function game.going_changed() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then perform game.seat(new.post,true);else perform game.seat(old.post,false);end if;
 return null;
end $$;
create trigger seat after insert or delete on game.going for each row execute function game.going_changed();
create function game.capacity_changed() returns trigger language plpgsql set search_path='' as $$
begin perform game.seat(new.id,false);return null;end $$;
create trigger seat after update of capacity on game.posts for each row when(old.capacity is distinct from new.capacity) execute function game.capacity_changed();
-- A ban gives up the places for good, so an unban never pushes anyone out.
create function game.banned() returns trigger language plpgsql set search_path='' as $$
begin
 -- Same lock order as signing up: the event first, then its sign-ups.
 perform 1 from game.posts p where p.ends>clock_timestamp() and exists(select 1 from game.going g where g.post=p.id and g.player=new.id) order by p.id for update;
 delete from game.going g using game.posts p where g.player=new.id and p.id=g.post and p.ends>clock_timestamp();
 return null;
end $$;
create trigger banned after update of status on game.players for each row when(new.status='banned' and old.status<>'banned') execute function game.banned();
create function game.card(p game.posts,who uuid) returns jsonb language sql stable set search_path='' as $$
 with r as (select * from game.roster(p.id))
 select jsonb_build_object('id',p.id,'kind',p.kind,'title',p.title,'body',p.body,'link',p.link,
 'group',g.id,'by',g.name,'from',g.kind,'starts',game.ms(p.starts),'ends',game.ms(p.ends),
 'place',p.place,'placeName',v.name,'level',coalesce(l.min_level,1),'setting',p.setting,'capacity',p.capacity,'pinned',p.pinned,
 'state',p.state,'reason',p.reason,'changed',game.ms(p.changed),
 'going',(select least(count(*),p.capacity) from r),'waitlist',(select greatest(count(*)-p.capacity,0) from r),
 'mine',(select case when r.spot<=coalesce(p.capacity,r.spot) then 'going' else 'waiting' end from r where r.player=who),
 'position',(select greatest(r.spot-p.capacity,0) from r where r.player=who),
 'friends',coalesce((select jsonb_agg(r.name order by r.spot) from r where r.spot<=coalesce(p.capacity,r.spot) and game.friends(who,r.player)),'[]'))
 from game.groups g left join game.venues v on v.id=p.place left join game.places l on l.id=p.place where g.id=p.grp $$;
-- What a player may see: current notices and events, and a cancelled event they had signed up for.
create function game.shown(who uuid) returns setof game.posts language sql stable set search_path='' as $$
 select p.* from game.posts p where p.ends>clock_timestamp() and (p.kind='event' or p.starts<=clock_timestamp())
 and (p.state='published' or (p.state='cancelled' and exists(select 1 from game.going g where g.post=p.id and g.player=who))) $$;
create function game.read_until(kind text,who uuid) returns timestamptz language sql stable set search_path='' as $$
 select coalesce((select case read_until.kind when 'notice' then f.read_notices else f.read end from game.profiles f where f.player=who),'-infinity') $$;
create function game.got_place(p game.posts,who uuid) returns boolean language sql stable set search_path='' as $$
 select p.state='published' and exists(select 1 from game.going g where g.post=p.id and g.player=who and g.placed>g.at and g.placed>game.read_until(p.kind,who)) $$;
create function game.is_new(p game.posts,who uuid) returns boolean language sql stable set search_path='' as $$
 select game.got_place(p,who) or (p.author is distinct from who and
 -- A notice planned for later becomes news when it starts to show.
 greatest(p.published,case when p.kind='notice' then p.starts end,case when exists(select 1 from game.going g where g.post=p.id and g.player=who) then p.changed end)
 >game.read_until(p.kind,who)) $$;
create function game.person(who uuid,other uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',p.id,'name',p.name,'character',p.character,'level',p.level,'about',coalesce(f.about,''),
 'department',d.name,'year',coalesce(f.year,''),'link',coalesce(f.link,''),
 'online',coalesce(p.seen>clock_timestamp()-interval '45 seconds',false),
 'posts',coalesce((select jsonb_agg(g.name order by g.name) from game.posters s join game.groups g on g.id=s.grp where s.player=p.id),'[]'),
 'friend',case when game.friends(who,p.id) then 'friends' when exists(select 1 from game.follows w where w.player=who and w.other=p.id) then 'asked'
 when exists(select 1 from game.follows w where w.player=p.id and w.other=who) then 'asks' else 'none' end,
 -- Only friends see where someone is.
 'place',case when p.seen>clock_timestamp()-interval '45 seconds' and game.friends(who,p.id) then coalesce((select v.name from game.places l join game.venues v on v.id=l.id
 where p.x between l.x1 and l.x2 and p.z between l.z1 and l.z2 order by (l.x2-l.x1)*(l.z2-l.z1) limit 1),'Campus') end)
 from game.players p left join game.profiles f on f.player=p.id left join game.groups d on d.id=f.grp where p.id=other $$;
-- Another player the caller may look at or write to.
create function game.other(who uuid,other uuid) returns uuid language plpgsql stable set search_path='' as $$
begin
 if other.other is null or other.other=who or not exists(select 1 from game.players p where p.id=other.other and p.status in('active','kicked'))
 or exists(select 1 from game.blocks k where k.player=other.other and k.other=who) then raise exception 'Player not found';end if;
 return other.other;
end $$;
-- A block hides a profile, but never protects the blocker from being reported or blocked back.
create function game.anyone(who uuid,other uuid) returns uuid language plpgsql stable set search_path='' as $$
begin
 if anyone.other is null or anyone.other=who or not exists(select 1 from game.players p where p.id=anyone.other and p.status in('active','kicked')) then raise exception 'Player not found';end if;
 return anyone.other;
end $$;
-- Only the name, which the live campus and the leaderboard show anyway.
create function game.name_only(other uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',p.id,'name',p.name,'character',p.character,'level',p.level,'about','','department',null,'year','','link','',
 'online',false,'posts','[]'::jsonb,'friend','none','place',null,'hidden',true) from game.players p where p.id=name_only.other $$;

-- Player functions.
create function public.game_posts() returns jsonb language plpgsql security definer set search_path='' as $$
declare me game.players:=game.playing(); t numeric:=ceil(extract(epoch from clock_timestamp())*1000);
begin
 return jsonb_build_object('at',t,'posts',(select coalesce(jsonb_agg(game.card(p,me.id)||jsonb_build_object('isNew',game.is_new(p,me.id),'gotPlace',game.got_place(p,me.id)) order by p.pinned desc,
 case when p.kind='event' then p.starts end,p.published desc),'[]') from game.shown(me.id) p),
 'canPost',game.is_admin(me.id) or exists(select 1 from game.posters s where s.player=me.id));
end $$;
-- at is the value game_posts returned with the list the player is looking at.
create function public.game_seen(kind text,at numeric) returns void language plpgsql security definer set search_path='' as $$
declare me game.players:=game.playing(); t timestamptz;
begin
 if game_seen.kind is null or game_seen.kind not in('event','notice') or (game_seen.at between 0 and 1e13) is not true then raise exception 'Unknown list';end if;
 t:=least(clock_timestamp(),to_timestamp((game_seen.at/1000)::float8));
 insert into game.profiles as f(player,read,read_notices) values(me.id,case game_seen.kind when 'event' then t else '-infinity' end,case game_seen.kind when 'notice' then t else '-infinity' end)
 on conflict(player) do update set read=greatest(f.read,excluded.read),read_notices=greatest(f.read_notices,excluded.read_notices);
end $$;
-- Small enough to call every minute.
create function public.game_news() returns jsonb language plpgsql security definer set search_path='' as $$
declare me game.players:=game.playing();
begin
 return (with s as (select p.*,g.name as by_name,game.is_new(p,me.id) as fresh from game.shown(me.id) p join game.groups g on g.id=p.grp),
 b as (select s.*,row_number() over(order by s.pinned desc,case when s.kind='event' then s.starts else clock_timestamp() end,s.published desc,s.id) as n from s where s.state='published')
 select jsonb_build_object(
 -- Whose chat this player's game should drop. It never tells anyone who blocked them.
 'blocked',coalesce((select jsonb_agg(k.other) from game.blocks k where k.player=me.id),'[]'),
 'unread',(select count(*) from s where s.fresh),
 'requests',(select count(*) from game.follows f join game.players p on p.id=f.player where f.other=me.id and p.status in('active','kicked')
 and not exists(select 1 from game.follows w where w.player=me.id and w.other=f.player)),
 'board',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'kind',b.kind,'title',b.title,'by',b.by_name,'starts',game.ms(b.starts),'ends',game.ms(b.ends),'place',b.place) order by b.n) from b where b.n<=6),'[]'),
 'live',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'title',b.title,'by',b.by_name,'place',b.place,'x',v.x,'z',v.z,'setting',b.setting,'ends',game.ms(b.ends)) order by b.starts)
 from b join game.venues v on v.id=b.place where b.starts<=clock_timestamp()),'[]')));
end $$;
create function public.game_go(post uuid,going boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare me game.players:=game.playing(); p game.posts;
begin
 -- Locked, so an event can't be cancelled or edited halfway through.
 select * into p from game.posts q where q.id=game_go.post and q.kind='event' and q.state='published' for update;
 if p.id is null then raise exception 'This event is no longer on';end if;
 if p.ends<=clock_timestamp() then raise exception 'This event is over';end if;
 if game_go.going then insert into game.going(post,player) values(p.id,me.id) on conflict do nothing;
 else delete from game.going g where g.post=p.id and g.player=me.id;end if;
 return game.card(p,me.id);
end $$;
create function public.game_people(search text default '') returns jsonb language plpgsql security definer set search_path='' as $$
declare me game.players:=game.playing(); word text:=lower(btrim(coalesce(search,'')));
begin
 return (with links as (select f.other as id from game.follows f where f.player=me.id union select f.player from game.follows f where f.other=me.id),
 known as (select game.person(me.id,p.id) as doc,p.name from links join game.players p using(id) where p.status in('active','kicked') and not game.blocked(me.id,p.id))
 select jsonb_build_object(
 'me',game.person(me.id,me.id)||jsonb_build_object('group',(select f.grp from game.profiles f where f.player=me.id)),
 'departments',(select jsonb_agg(jsonb_build_object('id',g.id,'name',g.name) order by g.name) from game.groups g where g.kind='department'),
 'friends',coalesce((select jsonb_agg(doc order by (doc->>'online')::boolean desc,name) from known where doc->>'friend'='friends'),'[]'),
 'requests',coalesce((select jsonb_agg(doc order by name) from known where doc->>'friend'='asks'),'[]'),
 'asked',coalesce((select jsonb_agg(doc order by name) from known where doc->>'friend'='asked'),'[]'),
 'blocked',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name) order by p.name) from game.blocks k join game.players p on p.id=k.other where k.player=me.id),'[]'),
 -- Without a search: who is here now. Someone who blocked the caller shows up, name only, when their whole name is typed.
 'found',coalesce((select jsonb_agg(case when game.blocked(me.id,q.id) then game.name_only(q.id) else game.person(me.id,q.id) end order by q.name) from (select p.id,p.name from game.players p where p.id<>me.id and p.status in('active','kicked')
 and case when game.blocked(me.id,p.id) then lower(p.name)=word and not exists(select 1 from game.blocks k where k.player=me.id and k.other=p.id)
 when word='' then p.seen>clock_timestamp()-interval '45 seconds' else strpos(lower(p.name),word)>0 end order by lower(p.name)<>word,p.name limit 30) q),'[]')));
end $$;
create function public.game_person(id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare me game.players:=game.playing(); who uuid:=game.anyone(me.id,game_person.id);
begin
 return case when game.blocked(me.id,who) then game.name_only(who) else game.person(me.id,who) end;
end $$;
create function public.game_profile(about text,department text,year text,link text) returns void language plpgsql security definer set search_path='' as $$
declare me game.players:=game.playing(); words text:=btrim(coalesce(about,'')); url text:=btrim(coalesce(link,'')); dept text:=nullif(department,'');
begin
 if length(words)>200 then raise exception 'Keep it under 200 characters';end if;
 if coalesce(year,'') not in('','1st year','2nd year','3rd year','4th year','Alumni','Staff') then raise exception 'Choose a year from the list';end if;
 if dept is not null and not exists(select 1 from game.groups g where g.id=dept and g.kind='department') then raise exception 'Choose a department from the list';end if;
 if not game.good_link(url) then raise exception 'Links must start with https://';end if;
 insert into game.profiles(player,about,grp,year,link) values(me.id,words,dept,coalesce(game_profile.year,''),url)
 on conflict(player) do update set about=excluded.about,grp=excluded.grp,year=excluded.year,link=excluded.link;
end $$;
create function public.game_friend(id uuid,action text) returns void language plpgsql security definer set search_path='' as $$
declare me game.players:=game.playing(); who uuid:=case when game_friend.action in('block','unblock') then game.anyone(me.id,game_friend.id) else game.other(me.id,game_friend.id) end;
begin
 if action='add' then
 if game.blocked(me.id,who) then raise exception 'Unblock them first';end if;
 if not exists(select 1 from game.follows f where f.player=who and f.other=me.id) and (select count(*) from game.follows f where f.player=me.id
 and not exists(select 1 from game.follows w where w.player=f.other and w.other=me.id))>=30 then raise exception 'You have 30 requests waiting for an answer already';end if;
 insert into game.follows(player,other) values(me.id,who) on conflict do nothing;
 elsif action in('remove','block') then
 delete from game.follows f where (f.player=me.id and f.other=who) or (f.player=who and f.other=me.id);
 if action='block' then insert into game.blocks values(me.id,who) on conflict do nothing;end if;
 elsif action='unblock' then delete from game.blocks k where k.player=me.id and k.other=who;
 else raise exception 'Unknown action';end if;
end $$;
create function public.game_report_person(id uuid,reason text) returns void language plpgsql security definer set search_path='' as $$
declare me game.players:=game.playing(); who uuid:=game.anyone(me.id,game_report_person.id); words text:=left(btrim(coalesce(reason,'')),300);
begin
 if words='' then raise exception 'Say what happened';end if;
 insert into game.person_reports(player,by,reason) values(who,me.id,words) on conflict(player,by) do update set reason=excluded.reason,at=clock_timestamp();
end $$;

-- Dashboard functions, for admins and for people allowed to post.
create function game.poster() returns uuid language plpgsql set search_path='' as $$
declare p game.players;
begin
 if game.is_admin(game.caller()) then return auth.uid();end if;
 p:=game.playing();
 if not exists(select 1 from game.posters s where s.player=p.id) then raise exception 'Ask an admin to let you post for your club or department';end if;
 return p.id;
end $$;
create function game.may_post(who uuid,grp text) returns boolean language sql stable set search_path='' as $$
 select exists(select 1 from game.groups g where g.id=may_post.grp) and (game.is_admin(who) or exists(select 1 from game.posters s where s.player=who and s.grp=may_post.grp)) $$;
create function public.game_desk() returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid:=game.poster(); boss boolean:=game.is_admin(who);
begin
 return jsonb_build_object('admin',boss,
 'groups',(select jsonb_agg(jsonb_build_object('id',g.id,'name',g.name,'kind',g.kind) order by array_position(array['college','department','club'],g.kind),g.name) from game.groups g where game.may_post(who,g.id)),
 'venues',(select jsonb_agg(jsonb_build_object('id',v.id,'name',v.name,'level',coalesce(l.min_level,1),'built',v.x is not null) order by v.name) from game.venues v left join game.places l on l.id=v.id),
 'posts',coalesce((select jsonb_agg(game.card(q,who)||jsonb_build_object('author',coalesce((select p.name from game.players p where p.id=q.author),case when q.author is null then 'Former player' else 'Admin' end),
 'people',case when q.kind='event' then coalesce((select jsonb_agg(r.name order by r.spot) from game.roster(q.id) r),'[]') else '[]' end) order by q.starts)
 from (select p.* from game.posts p where game.may_post(who,p.grp) and p.ends>clock_timestamp()-interval '90 days' order by p.state='waiting' desc,p.ends desc limit 300) q),'[]'),
 'posters',case when boss then coalesce((select jsonb_agg(jsonb_build_object('player',p.id,'name',p.name,'group',g.id,'groupName',g.name) order by g.name,p.name) from game.posters s join game.players p on p.id=s.player join game.groups g on g.id=s.grp),'[]') else '[]' end,
 'reports',case when boss then coalesce((select jsonb_agg(jsonb_build_object('player',p.id,'name',p.name,'status',p.status,
 'reports',(select jsonb_agg(jsonb_build_object('by',b.name,'reason',r.reason,'at',game.ms(r.at)) order by r.at desc) from game.person_reports r join game.players b on b.id=r.by where r.player=p.id)) order by p.name)
 from game.players p where exists(select 1 from game.person_reports r where r.player=p.id)),'[]') else '[]' end);
end $$;
-- Saves a new post (id empty) or changes one. Clubs wait for an admin; departments, the college and admins publish at once.
create function public.game_post(id uuid,post jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid:=game.poster(); boss boolean:=game.is_admin(who); old game.posts; key uuid; t timestamptz:=clock_timestamp();
 v_kind text:=post->>'kind'; v_group text:=post->>'group'; v_title text:=regexp_replace(btrim(coalesce(post->>'title','')),'\s+',' ','g');
 v_body text:=btrim(coalesce(post->>'body','')); v_link text:=btrim(coalesce(post->>'link','')); v_from timestamptz; v_to timestamptz; v_cap int; v_state text;
begin
 if game_post.id is not null then
 select * into old from game.posts p where p.id=game_post.id for update;
 if old.id is null or not game.may_post(who,old.grp) then raise exception 'Post not found';end if;
 if old.state='cancelled' then raise exception 'This was cancelled. Make a new one.';end if;
 if not boss and old.state='published' and (select g.kind from game.groups g where g.id=old.grp)='club' then raise exception 'An admin has to change this now that it is published';end if;
 v_kind:=old.kind;
 elsif not boss and (select count(*) from game.posts p where p.author=who and p.created>t-interval '1 day')>=20 then raise exception 'You can make 20 posts a day';end if;
 if v_kind is null or v_kind not in('event','notice') then raise exception 'Choose an event or a notice';end if;
 if not game.may_post(who,v_group) then raise exception 'You cannot post for this group';end if;
 if length(v_title) not between 3 and 80 then raise exception 'Use 3 to 80 characters for the title';end if;
 if length(v_body)>2000 then raise exception 'Keep the text under 2,000 characters';end if;
 if not game.good_link(v_link) then raise exception 'Links must start with https://';end if;
 if (jsonb_typeof(post->'starts')='number' and jsonb_typeof(post->'ends')='number') is not true then raise exception 'Choose the dates';end if;
 if (post->>'starts')::numeric not between 0 and 1e13 or (post->>'ends')::numeric not between 0 and 1e13 then raise exception 'Choose the dates';end if;
 v_from:=to_timestamp(((post->>'starts')::numeric/1000)::float8);v_to:=to_timestamp(((post->>'ends')::numeric/1000)::float8);
 if v_to<=v_from then raise exception 'The end has to be after the start';end if;
 if v_to<=t then raise exception 'The end is already in the past';end if;
 if v_to-v_from>(case v_kind when 'event' then interval '31 days' else interval '180 days' end) then
 raise exception '%',case v_kind when 'event' then 'An event can last 31 days at most' else 'A notice can stay up for 180 days at most' end;end if;
 if v_kind='event' then
 if not exists(select 1 from game.venues v where v.id=post->>'place') then raise exception 'Choose where it happens';end if;
 if coalesce(post->>'setting','') not in('game','college','both') then raise exception 'Say if it happens in the game or at the college';end if;
 if post->>'setting'<>'college' and exists(select 1 from game.venues v where v.id=post->>'place' and v.x is null) then raise exception 'That place is not in the game yet. Choose another, or hold it at the college only.';end if;
 if coalesce(jsonb_typeof(post->'capacity'),'null')<>'null' then
 if (jsonb_typeof(post->'capacity')='number' and post->>'capacity' ~ '^[0-9]{1,4}$') is not true or (post->>'capacity')::int not between 1 and 5000 then raise exception 'Places can be 1 to 5,000, or empty for no limit';end if;
 v_cap:=(post->>'capacity')::int;end if;
 end if;
 v_state:=case when boss then coalesce(old.state,'published') when (select g.kind from game.groups g where g.id=v_group)='club' then 'waiting' else 'published' end;
 if old.id is null then
 insert into game.posts(kind,grp,title,starts,ends,place,setting,state,author) values(v_kind,v_group,v_title,v_from,v_to,
 case v_kind when 'event' then post->>'place' end,case v_kind when 'event' then post->>'setting' end,v_state,who) returning posts.id into key;
 else key:=old.id;end if;
 update game.posts p set grp=v_group,title=v_title,body=v_body,link=v_link,starts=v_from,ends=v_to,capacity=v_cap,
 place=case v_kind when 'event' then post->>'place' end,setting=case v_kind when 'event' then post->>'setting' end,
 -- Only admins pin, so a club can't push itself to the top.
 pinned=case when boss then coalesce(post->'pinned'='true'::jsonb,false) else p.pinned end,
 state=v_state,reason=case when v_state='waiting' then '' else p.reason end,changed=clock_timestamp(),
 published=case when v_state='published' then coalesce(p.published,clock_timestamp()) end where p.id=key;
 insert into game.admin_log(admin,action,target) values(who,case when old.id is null then 'new ' else 'change ' end||v_kind,v_title);
 return key;
end $$;
-- seen is the "changed" value the admin was looking at, so nobody approves words they haven't read.
create function public.game_post_state(id uuid,action text,reason text default '',seen numeric default null) returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=game.poster(); p game.posts; why text:=left(btrim(coalesce(reason,'')),300);
begin
 select * into p from game.posts q where q.id=game_post_state.id for update;
 if p.id is null or not game.may_post(who,p.grp) then raise exception 'Post not found';end if;
 if action in('publish','return') then
 perform game.admin();
 if p.state<>'waiting' then raise exception 'This is not waiting for approval';end if;
 if seen is distinct from game.ms(p.changed) then raise exception 'This was changed a moment ago. Read it again first.';end if;
 if action='publish' and p.ends<=clock_timestamp() then raise exception 'It is already over';end if;
 elsif action='cancel' then
 if p.state='cancelled' then raise exception 'Already cancelled';end if;
 else raise exception 'Unknown action';end if;
 if action='return' and why='' then raise exception 'Say what to change';end if;
 if action='cancel' and p.kind='event' and p.state='published' and why='' then raise exception 'Give a reason for the people who signed up';end if;
 update game.posts q set state=case action when 'publish' then 'published' when 'return' then 'returned' else 'cancelled' end,reason=case action when 'publish' then '' else why end,
 changed=clock_timestamp(),published=case when action='publish' then clock_timestamp() else q.published end where q.id=p.id;
 insert into game.admin_log(admin,action,target,reason) values(who,game_post_state.action||' '||p.kind,p.title,why);
end $$;
create function public.game_admin_poster(player uuid,grp text,allow boolean) returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=game.admin(); person text; label text;
begin
 select p.name into person from game.players p where p.id=game_admin_poster.player;
 select g.name into label from game.groups g where g.id=game_admin_poster.grp;
 if person is null then raise exception 'Player not found';end if;
 if label is null then raise exception 'Choose a club or department';end if;
 if allow then insert into game.posters values(game_admin_poster.player,game_admin_poster.grp) on conflict do nothing;
 else delete from game.posters s where s.player=game_admin_poster.player and s.grp=game_admin_poster.grp;end if;
 insert into game.admin_log(admin,action,target,reason) values(who,case when allow then 'let post' else 'stop posting' end,person,label);
end $$;
-- Clears the reports about a player once an admin has dealt with them.
create function public.game_admin_reports_done(player uuid) returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=game.admin();
begin
 delete from game.person_reports r where r.player=game_admin_reports_done.player;
 insert into game.admin_log(admin,action,target) select who,'close reports',p.name from game.players p where p.id=game_admin_reports_done.player;
end $$;

-- What club leads and staff do goes in its own list, one line per action and title, so it can't bury admin actions.
create table game.post_log(who uuid not null references game.players on delete cascade,action text not null,target text not null,
 reason text not null default '',at timestamptz not null default clock_timestamp(),primary key(who,action,target));
create function game.split_log() returns trigger language plpgsql set search_path='' as $$
begin
 if new.admin is null or game.is_admin(new.admin) then return new;end if;
 insert into game.post_log(who,action,target,reason) values(new.admin,new.action,new.target,new.reason)
 on conflict(who,action,target) do update set reason=excluded.reason,at=clock_timestamp();
 return null;
end $$;
create trigger split_log before insert on game.admin_log for each row execute function game.split_log();
create function public.game_admin_post_log() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid:=game.admin();
begin
 return coalesce((select jsonb_agg(to_jsonb(q)) from (select game.ms(l.at) as at,l.action,l.target,l.reason,p.name as by
 from game.post_log l join game.players p on p.id=l.who order by l.at desc limit 50) q),'[]');
end $$;

do $$ declare t text;f regprocedure;begin
 for t in select tablename from pg_tables where schemaname='game' loop execute format('alter table game.%I enable row level security',t);end loop;
 for f in select p.oid::regprocedure from pg_proc p where p.pronamespace in('game'::regnamespace,'public'::regnamespace)
 and (p.pronamespace='game'::regnamespace or p.proname ~ '^game_') loop
 execute format('revoke all on function %s from public,anon,authenticated',f);
 if f::text !~ '^game\.' then execute format('grant execute on function %s to authenticated',f);end if;
 end loop;
end $$;
