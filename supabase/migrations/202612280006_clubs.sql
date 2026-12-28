-- Club accounts, the club approval setting and sign-up management, on top of 202612280004_events.sql.

-- The student clubs and professional chapters in the menus of cmrtc.ac.in, December 2026. The same list as src/game/clubs.ts.
insert into game.groups(id,name,kind) values
('codeoholics','CodeOHolics Club','club'),('akriti','Akriti','club'),('luminous','Luminos Club','club'),('the-lexis','Lexis Club','club'),
('innovative','Innovative Club','club'),('robotics','Robotic Club','club'),('film-photography','Film and Photography Club','club'),
('sports','Sports Club','club'),('nss-unit','National Service Scheme (NSS)','club'),('intel','Intel Club','club'),('ai-club','AI Club','club'),
('datazoid','DataZoid Club','club'),('idea-genesis','Idea Genesis Community','club'),('ncc','National Cadet Corps (NCC)','club'),
('csi','CSI','club'),('iste','ISTE','club'),('ieee','IEEE','club'),('iete','IETE','club'),('sae','SAE','club'),('acce','ACCE','club'),('aimers','AIMERS','club')
on conflict(id) do update set name=excluded.name;
-- Not in those menus. Kept if somebody already uses them.
delete from game.groups g where g.id in('sahaya','parivartana','acse') and not exists(select 1 from game.posts p where p.grp=g.id) and not exists(select 1 from game.posters s where s.grp=g.id);

-- One address per club or department. Whoever signs in with it runs that group's posts. Only admins ever see it.
create table game.group_emails(grp text primary key references game.groups on delete cascade,
 email text not null check(email=lower(email) and length(email)<=254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'));
alter table game.group_emails enable row level security;
create index group_email on game.group_emails(email);
-- false: club posts are published at once. true: they wait for an admin.
alter table game.settings add club_approval boolean not null default false;
alter table game.posts add closed boolean not null default false; -- no new sign-ups
alter table game.going add came boolean not null default false; -- ticked by the organisers
-- Taken off an event by the organisers, and not allowed to sign up again.
create table game.turned_away(post uuid not null references game.posts on delete cascade,player uuid not null references game.players on delete cascade,primary key(post,player));
alter table game.turned_away enable row level security;

-- Helpers.
create function game.posts_for(who uuid) returns setof text language sql stable set search_path='' as $$
 select s.grp from game.posters s where s.player=posts_for.who
 -- Unconfirmed addresses don't count, or anyone could type in a club's address.
 union select e.grp from game.group_emails e join auth.users u on lower(u.email)=e.email where u.id=posts_for.who and u.email_confirmed_at is not null $$;
create function game.waits(grp text) returns boolean language sql stable set search_path='' as $$
 select (select s.club_approval from game.settings s) and exists(select 1 from game.groups g where g.id=waits.grp and g.kind='club') $$;
create or replace function game.card(p game.posts,who uuid) returns jsonb language sql stable set search_path='' as $$
 with r as (select * from game.roster(p.id))
 select jsonb_build_object('id',p.id,'kind',p.kind,'title',p.title,'body',p.body,'link',p.link,
 'group',g.id,'by',g.name,'from',g.kind,'starts',game.ms(p.starts),'ends',game.ms(p.ends),
 'place',p.place,'placeName',v.name,'level',coalesce(l.min_level,1),'setting',p.setting,'capacity',p.capacity,'pinned',p.pinned,
 'state',p.state,'reason',p.reason,'closed',p.closed,'removed',exists(select 1 from game.turned_away t where t.post=p.id and t.player=who),'changed',game.ms(p.changed),
 'going',(select least(count(*),p.capacity) from r),'waitlist',(select greatest(count(*)-p.capacity,0) from r),
 'mine',(select case when r.spot<=coalesce(p.capacity,r.spot) then 'going' else 'waiting' end from r where r.player=who),
 'position',(select greatest(r.spot-p.capacity,0) from r where r.player=who),
 'friends',coalesce((select jsonb_agg(r.name order by r.spot) from r where r.spot<=coalesce(p.capacity,r.spot) and game.friends(who,r.player)),'[]'))
 from game.groups g left join game.venues v on v.id=p.place left join game.places l on l.id=p.place where g.id=p.grp $$;
create or replace function game.person(who uuid,other uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',p.id,'name',p.name,'character',p.character,'level',p.level,'about',coalesce(f.about,''),
 'department',d.name,'year',coalesce(f.year,''),'link',coalesce(f.link,''),
 'online',coalesce(p.seen>clock_timestamp()-interval '45 seconds',false),
 'posts',coalesce((select jsonb_agg(g.name order by g.name) from game.groups g where g.id in(select game.posts_for(p.id))),'[]'),
 'friend',case when game.friends(who,p.id) then 'friends' when exists(select 1 from game.follows w where w.player=who and w.other=p.id) then 'asked'
 when exists(select 1 from game.follows w where w.player=p.id and w.other=who) then 'asks' else 'none' end,
 -- Only friends see where someone is.
 'place',case when p.seen>clock_timestamp()-interval '45 seconds' and game.friends(who,p.id) then coalesce((select v.name from game.places l join game.venues v on v.id=l.id
 where p.x between l.x1 and l.x2 and p.z between l.z1 and l.z2 order by (l.x2-l.x1)*(l.z2-l.z1) limit 1),'Campus') end)
 from game.players p left join game.profiles f on f.player=p.id left join game.groups d on d.id=f.grp where p.id=other $$;
create or replace function game.poster() returns uuid language plpgsql set search_path='' as $$
declare p game.players;
begin
 if game.is_admin(game.caller()) then return auth.uid();end if;
 p:=game.playing();
 if not exists(select 1 from game.posts_for(p.id)) then raise exception 'Ask an admin to let you post for your club or department';end if;
 return p.id;
end $$;
create or replace function game.may_post(who uuid,grp text) returns boolean language sql stable set search_path='' as $$
 select exists(select 1 from game.groups g where g.id=may_post.grp) and (game.is_admin(who) or may_post.grp in(select game.posts_for(who))) $$;

-- Player functions.
create or replace function public.game_posts() returns jsonb language plpgsql security definer set search_path='' as $$
declare me game.players:=game.playing(); t numeric:=ceil(extract(epoch from clock_timestamp())*1000);
begin
 return jsonb_build_object('at',t,'posts',(select coalesce(jsonb_agg(game.card(p,me.id)||jsonb_build_object('isNew',game.is_new(p,me.id),'gotPlace',game.got_place(p,me.id)) order by p.pinned desc,
 case when p.kind='event' then p.starts end,p.published desc),'[]') from game.shown(me.id) p),
 'canPost',game.is_admin(me.id) or exists(select 1 from game.posts_for(me.id)));
end $$;
create or replace function public.game_go(post uuid,going boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare me game.players:=game.playing(); p game.posts;
begin
 -- Locked, so an event can't be cancelled or edited halfway through.
 select * into p from game.posts q where q.id=game_go.post and q.kind='event' and q.state='published' for update;
 if p.id is null then raise exception 'This event is no longer on';end if;
 if p.ends<=clock_timestamp() then raise exception 'This event is over';end if;
 if game_go.going and not exists(select 1 from game.going g where g.post=p.id and g.player=me.id) then
 if exists(select 1 from game.turned_away t where t.post=p.id and t.player=me.id) then raise exception 'The organisers took you off this event';end if;
 if p.closed then raise exception 'Sign-ups are closed';end if;end if;
 if game_go.going then insert into game.going(post,player) values(p.id,me.id) on conflict do nothing;
 else delete from game.going g where g.post=p.id and g.player=me.id;end if;
 return game.card(p,me.id);
end $$;

-- Functions for admins and for people allowed to post.
create or replace function public.game_desk() returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid:=game.poster(); boss boolean:=game.is_admin(who);
begin
 return jsonb_build_object('admin',boss,'clubApproval',(select s.club_approval from game.settings s),
 'emails',case when boss then coalesce((select jsonb_object_agg(e.grp,e.email) from game.group_emails e),'{}') else '{}' end,
 'groups',(select jsonb_agg(jsonb_build_object('id',g.id,'name',g.name,'kind',g.kind) order by array_position(array['college','department','club'],g.kind),g.name) from game.groups g where game.may_post(who,g.id)),
 'venues',(select jsonb_agg(jsonb_build_object('id',v.id,'name',v.name,'level',coalesce(l.min_level,1),'built',v.x is not null) order by v.name) from game.venues v left join game.places l on l.id=v.id),
 'posts',coalesce((select jsonb_agg(game.card(q,who)||jsonb_build_object('author',coalesce((select p.name from game.players p where p.id=q.author),case when q.author is null then 'Former player' else 'Admin' end),
 'signups',coalesce((select jsonb_agg(jsonb_build_object('id',r.player,'name',r.name,'waiting',r.spot>coalesce(q.capacity,r.spot),'came',w.came,
 'department',d.name,'year',coalesce(f.year,'')) order by r.spot) from game.roster(q.id) r join game.going w on w.post=q.id and w.player=r.player
 left join game.profiles f on f.player=r.player left join game.groups d on d.id=f.grp),'[]'),
 'turnedAway',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name) order by p.name) from game.turned_away t join game.players p on p.id=t.player where t.post=q.id),'[]')) order by q.starts)
 from (select p.* from game.posts p where game.may_post(who,p.grp) and p.ends>clock_timestamp()-interval '90 days' order by p.state='waiting' desc,p.ends desc limit 300) q),'[]'),
 'posters',case when boss then coalesce((select jsonb_agg(jsonb_build_object('player',p.id,'name',p.name,'group',g.id,'groupName',g.name) order by g.name,p.name) from game.posters s join game.players p on p.id=s.player join game.groups g on g.id=s.grp),'[]') else '[]' end,
 'reports',case when boss then coalesce((select jsonb_agg(jsonb_build_object('player',p.id,'name',p.name,'status',p.status,
 'reports',(select jsonb_agg(jsonb_build_object('by',b.name,'reason',r.reason,'at',game.ms(r.at)) order by r.at desc) from game.person_reports r join game.players b on b.id=r.by where r.player=p.id)) order by p.name)
 from game.players p where exists(select 1 from game.person_reports r where r.player=p.id)),'[]') else '[]' end);
end $$;
-- Saves a new post (id empty) or changes one. Club posts wait for an admin only while that setting is on.
create or replace function public.game_post(id uuid,post jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid:=game.poster(); boss boolean:=game.is_admin(who); old game.posts; key uuid; t timestamptz:=clock_timestamp();
 v_kind text:=post->>'kind'; v_group text:=post->>'group'; v_title text:=regexp_replace(btrim(coalesce(post->>'title','')),'\s+',' ','g');
 v_body text:=btrim(coalesce(post->>'body','')); v_link text:=btrim(coalesce(post->>'link','')); v_from timestamptz; v_to timestamptz; v_cap int; v_state text;
begin
 if game_post.id is not null then
 select * into old from game.posts p where p.id=game_post.id for update;
 if old.id is null or not game.may_post(who,old.grp) then raise exception 'Post not found';end if;
 if old.state='cancelled' then raise exception 'This was cancelled. Make a new one.';end if;
 if not boss and old.state='published' and game.waits(old.grp) then raise exception 'An admin has to change this now that it is published';end if;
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
 v_state:=case when boss then coalesce(old.state,'published') when game.waits(v_group) then 'waiting' else 'published' end;
 if old.id is null then
 insert into game.posts(kind,grp,title,starts,ends,place,setting,state,author) values(v_kind,v_group,v_title,v_from,v_to,
 case v_kind when 'event' then post->>'place' end,case v_kind when 'event' then post->>'setting' end,v_state,who) returning posts.id into key;
 else key:=old.id;end if;
 update game.posts p set grp=v_group,title=v_title,body=v_body,link=v_link,starts=v_from,ends=v_to,capacity=v_cap,
 place=case v_kind when 'event' then post->>'place' end,setting=case v_kind when 'event' then post->>'setting' end,
 -- Only admins pin, and the pin covers the words they saw: anyone else who changes those loses it.
 pinned=case when boss then coalesce(post->'pinned'='true'::jsonb,false) else p.pinned and (p.grp,p.title,p.body,p.link)=(v_group,v_title,v_body,v_link) end,
 state=v_state,reason=case when v_state='waiting' then '' else p.reason end,changed=clock_timestamp(),
 published=case when v_state='published' then coalesce(p.published,clock_timestamp()) end where p.id=key;
 insert into game.admin_log(admin,action,target) values(who,case when old.id is null then 'new ' else 'change ' end||v_kind,v_title);
 return key;
end $$;
create function public.game_post_signups(id uuid,open boolean) returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=game.poster(); p game.posts;
begin
 select * into p from game.posts q where q.id=game_post_signups.id for update;
 if p.id is null or p.kind<>'event' or not game.may_post(who,p.grp) then raise exception 'Event not found';end if;
 if game_post_signups.open is null then raise exception 'Unknown action';end if;
 -- Leaves "changed" alone: people who signed up have nothing to read.
 update game.posts q set closed=not game_post_signups.open where q.id=p.id;
 insert into game.admin_log(admin,action,target) values(who,case when game_post_signups.open then 'open sign-ups' else 'close sign-ups' end,p.title);
end $$;
create function public.game_signup(post uuid,player uuid,action text) returns void language plpgsql security definer set search_path='' as $$
declare who uuid; p game.posts; person text;
begin
 -- Both players in id order, then the post: the order game_go locks in, and safe when two organisers take each other off.
 perform 1 from game.players u where u.id in(game.caller(),game_signup.player) order by u.id for update;
 who:=game.poster();
 select * into p from game.posts q where q.id=game_signup.post for update;
 if p.id is null or p.kind<>'event' or not game.may_post(who,p.grp) then raise exception 'Event not found';end if;
 select u.name into person from game.players u where u.id=game_signup.player;
 if game_signup.action='allow' then delete from game.turned_away t where t.post=p.id and t.player=game_signup.player;
 elsif not exists(select 1 from game.going g where g.post=p.id and g.player=game_signup.player) then raise exception 'They are not signed up any more';
 elsif game_signup.action='remove' then
 if p.ends<=clock_timestamp() then raise exception 'This event is over';end if;
 insert into game.turned_away values(p.id,game_signup.player) on conflict do nothing;
 delete from game.going g where g.post=p.id and g.player=game_signup.player;
 elsif game_signup.action in('came','not came') then
 if p.starts>clock_timestamp() then raise exception 'The event has not started';end if;
 update game.going g set came=game_signup.action='came' where g.post=p.id and g.player=game_signup.player;
 else raise exception 'Unknown action';end if;
 if game_signup.action in('remove','allow') and person is not null then
 insert into game.admin_log(admin,action,target,reason) values(who,case game_signup.action when 'remove' then 'take off event' else 'let back on event' end,person,p.title);end if;
end $$;
-- An empty address takes the group's account away.
create function public.game_admin_group_email(grp text,email text) returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=game.admin(); label text; address text:=lower(btrim(coalesce(game_admin_group_email.email,'')));
begin
 select g.name into label from game.groups g where g.id=game_admin_group_email.grp;
 if label is null then raise exception 'Choose a club or department';end if;
 if address='' then delete from game.group_emails e where e.grp=game_admin_group_email.grp;
 else
 if length(address)>254 or address !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then raise exception 'That is not an email address';end if;
 insert into game.group_emails as e(grp,email) values(game_admin_group_email.grp,address) on conflict on constraint group_emails_pkey do update set email=excluded.email;end if;
 insert into game.admin_log(admin,action,target) values(who,case address when '' then 'remove email of' else 'set email of' end,label);
end $$;
create function public.game_admin_club_approval(needed boolean) returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=game.admin();
begin
 if needed is null then raise exception 'Unknown action';end if;
 update game.settings set club_approval=needed where singleton;
 insert into game.admin_log(admin,action,target) values(who,case when needed then 'approval on' else 'approval off' end,'club posts');
end $$;

do $$ declare t text;f regprocedure;begin
 for t in select tablename from pg_tables where schemaname='game' loop execute format('alter table game.%I enable row level security',t);end loop;
 for f in select p.oid::regprocedure from pg_proc p where p.pronamespace in('game'::regnamespace,'public'::regnamespace)
 and (p.pronamespace='game'::regnamespace or p.proname ~ '^game_') loop
 execute format('revoke all on function %s from public,anon,authenticated',f);
 if f::text !~ '^game\.' then execute format('grant execute on function %s to authenticated',f);end if;
 end loop;
end $$;
