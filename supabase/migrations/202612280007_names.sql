-- Real names that stay the same after joining, and a leaderboard that also lists everyone who is away.
-- What the player's Google account calls them. Players can edit their own auth metadata, so read the identity instead.
create function game.google_name(who uuid) returns text language sql stable set search_path='' as $$
 select left(regexp_replace(btrim(coalesce(i.identity_data->>'full_name',i.identity_data->>'name')),'\s+',' ','g'),60)
 from auth.identities i where i.user_id=who and i.provider='google' limit 1 $$;
-- Returns the tidied name, or says what is wrong with it. Words are checked one at a time, so "Sree Eswar" and "Brandi" pass.
create function game.real_name(name text) returns text language plpgsql immutable set search_path='' as $$
declare label text:=regexp_replace(btrim(translate(real_name.name,'’‘`‐‑–','''''''---')),'\s+',' ','g'); words text[]:=regexp_split_to_array(lower(label),'[^a-z]+'); key text:=game.name_key(label);
 all_one text:=regexp_replace(lower(label),'[^a-z]','','g');
begin
 if (label ~ '^[A-Za-z]+([ .''-]{1,2}[A-Za-z]+)*[.]?$' and length(all_one)>=2 and length(label)<=60) is not true then
 raise exception 'Use your real name in English letters, without numbers';end if;
 -- Spelled out with gaps, like "F.u.c.k", counts as one word. name_key turns i into l, so those are spelled that way.
 if not exists(select 1 from unnest(words) w where length(w)>2) then words:=words||all_one;end if;
 if key ~ '^(the)?(admln|admlnlstrator|moderator|offlclal|cmrtc)$' or exists(select 1 from unnest(words) w where game.name_key(w) in('admln','admlnlstrator','moderator','offlclal'))
 or words && array['owner','staff','system','mod','cmrtc','principal','director'] then raise exception 'That name is reserved';end if;
 if exists(select 1 from unnest(words) w where w ~ '(fuck|asshole|dickhead|shithead|cunt|pornstar|madar?chod|behen?chod|bhenchod)' or w ~ '^(chuti?ya|bhosdi|gaa?ndu?$|sexy|sexiest|bitch(es|y)?$|motherf)')
 or words && array['sex','porn','cock','penis','boobs','ass','shit','slut','whore','hitler','pussy','bastard','randi','lavda','lauda','lawda','modda','dengey','lanja','puku','kutta','kamina','harami','bsdk',
 'test','testing','tester','user','username','player','anonymous','anon','unknown','nobody','noname','name','myname','fake','xyz','abc','abcd','asdf','qwerty','qwe','hacker','gamer','progamer','noob','bot','batman','superman','spiderman','spider','ironman','naruto',
 'someone','student','hello','null','undefined','lol','lmao','idiot','stupid','loser','blah'] then raise exception 'Use your real name';end if;
 return label;
end $$;
-- Names that could be real or made up. These players wait for an admin instead of being refused.
create function game.doubtful(name text) returns boolean language sql immutable set search_path='' as $$
 select exists(select 1 from regexp_split_to_table(lower(doubtful.name),'[^a-z]+') w where w ~ '(.)\1\1' or (length(w)>=4 and w !~ '[aeiouy]') or w ~ '(asdf|qwer|zxcv|hjkl)'
 or w in('king','queen','god','lund','dick','guest','joker','killer','bat','jkl','asd','rty','chutia','rape','boss','dean')) $$;
-- Every name a player has had, so erasing them also clears it from the admin history.
create table game.names(player uuid not null references game.players on delete cascade,name text not null,primary key(player,name));
create function game.keep_name() returns trigger language plpgsql set search_path='' as $$
begin insert into game.names values(new.id,new.name) on conflict do nothing;return null;end $$;
create trigger keep_name after insert or update of name on game.players for each row execute function game.keep_name();
insert into game.names select p.id,p.name from game.players p;
-- A fingerprint of the email of anyone erased while banned, so erasing does not let them back in.
create table game.barred(email text primary key);
create function game.email_key(who uuid) returns text language sql stable set search_path='' as $$
 select encode(sha256(convert_to(lower(u.email),'UTF8')),'hex') from auth.users u where u.id=who $$;
create or replace function game.view(who uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',who,'name',p.name,'character',p.character,'level',coalesce(p.level,1),'xp',coalesce(p.xp,0),
 'points',coalesce(p.points,0),'tokens',coalesce(p.tokens,0),'energy',round(coalesce(p.energy,100),1),'tired',coalesce(p.tired,false),
 'stats',jsonb_build_object('strength',round(coalesce(p.strength,0),1),'stamina',round(coalesce(p.stamina,0),1),'agility',round(coalesce(p.agility,0),1)),
 'choresToday',coalesce((select jsonb_object_agg(ref,times) from game.ledger where player=who and day=game.today() and kind='chore'),'{}'),
 'status',case when p.status='kicked' and p.kicked_until<=clock_timestamp() then 'active' else coalesce(p.status,'active') end,
 'reason',coalesce(p.reason,''),'admin',exists(select 1 from game.admins a where a.id=who),
 -- The Google account's name, offered once to someone who has not joined yet.
 'suggested',case when p.id is null then game.google_name(who) end,
 'serverTime',floor(extract(epoch from clock_timestamp())*1000))
 from (select who) w left join game.players p on p.id=w.who $$;
create or replace function public.game_join(name text,looks jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid:=game.caller(); p game.players; label text; doubt boolean;
begin
 -- Only a known character is ever saved, because every other player's game loads it.
 looks:=jsonb_build_object('model',case when looks->>'model' in('arjun','ananya','dev','meera','kabir','sana','rahul','priya') then looks->>'model' else 'arjun' end);
 if exists(select 1 from game.players q where q.id=who) then
 p:=game.playing();
 if regexp_replace(btrim(game_join.name),'\s+',' ','g') is distinct from p.name and game_join.name is distinct from p.name then raise exception 'Your name stays the same after you join. An admin can correct it.';end if;
 update game.players q set character=game_join.looks where q.id=who;
 else
 if exists(select 1 from game.barred b where b.email=game.email_key(who)) then raise exception 'An admin removed you from the game';end if;
 label:=game.real_name(game_join.name);doubt:=game.doubtful(label);
 insert into game.players(id,name,character,status,reason) select who,label,game_join.looks,case when approval or doubt then 'pending' else 'active' end,
 case when doubt then 'An admin is checking your name. This page opens by itself once they let you in.' else '' end from game.settings;
 end if;
 return game.view(who);
exception when unique_violation then raise exception 'Someone already has that name. Add your surname or initial.';
end $$;
-- Everyone who has joined, by points. online tells the two lists apart, and last is when they were last here.
create or replace function public.game_leaderboard() returns jsonb language plpgsql security definer set search_path='' as $$
declare p game.players:=game.playing();
begin
 return (with ranked as (select row_number() over(order by u.points desc,u.xp desc,u.joined,u.id) as rank,
 coalesce(u.seen>clock_timestamp()-interval '45 seconds',false) as here,u.* from game.players u where u.status in('active','kicked'))
 select jsonb_agg(jsonb_build_object('rank',r.rank,'name',r.name,'level',r.level,'points',r.points,'tokens',r.tokens,
 'online',r.here,'last',floor(extract(epoch from coalesce(r.seen,r.joined))*1000),'me',r.id=p.id) order by r.rank)
 from ranked r where r.rank<=500 or r.here or r.id=p.id);
end $$;
create or replace function public.game_admin(search text default '') returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid:=game.admin();
begin
 return jsonb_build_object('owner',(select a.owner from game.admins a where a.id=who),'approval',(select s.approval from game.settings s),
 'players',coalesce((select jsonb_agg(to_jsonb(q)) from (select p.id,p.name,u.email,game.google_name(p.id) as google,p.level,p.points,p.tokens,p.joined,p.reason,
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
create function public.game_admin_rename(player uuid,name text) returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=game.admin(); old text; label text:=game.real_name(game_admin_rename.name);
begin
 select p.name into old from game.players p where p.id=game_admin_rename.player for update;
 if old is null then raise exception 'Player not found';end if;
 update game.players p set name=label where p.id=game_admin_rename.player;
 insert into game.admin_log(admin,action,target,reason) values(who,'rename',old,'now '||label);
exception when unique_violation then raise exception 'Someone already has that name. Add a surname or initial.';
end $$;
-- For a player who asks for their data to be removed. It deletes the account and everything saved under it.
create function public.game_admin_erase(player uuid,name text) returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=game.admin(true); old text; standing text; old_names text[];
 about text[]:=array['allow','kick','ban','make admin','remove admin','rename','let post','stop posting','close reports','take off event','let back on event'];
begin
 select p.name,p.status into old,standing from game.players p where p.id=game_admin_erase.player for update;
 if old is null then raise exception 'Player not found';end if;
 if game_admin_erase.name is distinct from old then raise exception 'Type the name exactly to erase this player';end if;
 if exists(select 1 from game.admins a where a.id=game_admin_erase.player) then raise exception 'Remove their admin role first';end if;
 if standing='banned' then insert into game.barred values(game.email_key(game_admin_erase.player)) on conflict do nothing;end if;
 -- Only rows about this player: other rows can hold the same word, like "ban Anil Kumar" or an event called "Dance".
 old_names:=array(select n.name from game.names n where n.player=game_admin_erase.player);
 update game.admin_log l set target='a former player',reason='' where l.target=any(old_names) and l.action=any(about);
 delete from game.post_log l where l.target=any(old_names) and l.action=any(about);
 delete from auth.users u where u.id=game_admin_erase.player;
 insert into game.admin_log(admin,action,target) values(who,'erase','a former player');
end $$;

alter table game.names enable row level security;
alter table game.barred enable row level security;
do $$ declare f regprocedure;begin
 for f in select p.oid::regprocedure from pg_proc p where p.pronamespace in('game'::regnamespace,'public'::regnamespace)
 and (p.pronamespace='game'::regnamespace or p.proname ~ '^game_') loop
 execute format('revoke all on function %s from public,anon,authenticated',f);
 if f::text !~ '^game\.' then execute format('grant execute on function %s to authenticated',f);end if;
 end loop;
end $$;
