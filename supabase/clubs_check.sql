-- Checks club accounts, the approval setting and sign-up management. Everything is rolled back.
-- psql "$DATABASE_URL" -f supabase/clubs_check.sql
\set ON_ERROR_STOP on
begin;
create function pg_temp.id(n int) returns uuid language sql as $$ select ('00000000-0000-4000-8000-00000000000'||n)::uuid $$;
create function pg_temp.act(who int) returns void language sql as $$
 select set_config('request.jwt.claims',json_build_object('sub',pg_temp.id(who),'role','authenticated')::text,true) $$;
create function pg_temp.fails(command text,message text) returns void language plpgsql as $$
begin
 begin execute command;
 exception when others then
 if sqlerrm not like message then raise exception 'Expected "%", got "%"',message,sqlerrm;end if;return;
 end;
 raise exception 'Should have failed: %',command;
end $$;
create function pg_temp.want(ok boolean,label text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAILED: %',label;end if;raise notice 'ok: %',label;end $$;
-- A post starting and ending this many hours from now.
create function pg_temp.post(kind text,grp text,title text,a numeric,b numeric,more jsonb default '{}') returns jsonb language sql as $$
 select jsonb_build_object('kind',kind,'group',grp,'title',title,'starts',game.ms(clock_timestamp())+a*3600000,'ends',game.ms(clock_timestamp())+b*3600000)
 ||case kind when 'event' then '{"place":"ground","setting":"game"}'::jsonb else '{}' end||more $$;
create function pg_temp.seen(kind text) returns void language sql as $$ select public.game_seen(kind,(public.game_posts()->>'at')::numeric) $$;
create function pg_temp.find(title text) returns jsonb language sql as $$
 select q from jsonb_array_elements(public.game_posts()->'posts') q where q->>'title'=find.title $$;
insert into auth.users(id,email,email_confirmed_at) select pg_temp.id(n),'check'||n||'@example.test',now() from generate_series(1,7) n;
insert into auth.users(id,email,email_confirmed_at) values(pg_temp.id(8),'Robots@Club.test',now()),(pg_temp.id(9),'robots@club.test',null);
do $test$
declare note jsonb; v jsonb; e uuid; key uuid; n int;
begin
 for n in 2..8 loop perform pg_temp.act(n);perform public.game_join('Checker '||chr(63+n),'{}');end loop;
 insert into game.admins(id) values(pg_temp.id(1));
 insert into game.players(id,name,character) values(pg_temp.id(9),'Impostor','{}');
 perform pg_temp.want((select count(*) from game.groups where kind='club')=21,'21 clubs and chapters');

 -- The club's address
 perform pg_temp.act(8);
 perform pg_temp.fails('select public.game_desk()','Ask an admin%');
 perform pg_temp.fails($q$select public.game_admin_group_email('robotics','robots@club.test')$q$,'Admins only');
 perform pg_temp.fails('select public.game_admin_club_approval(false)','Admins only');
 perform pg_temp.act(1);
 perform pg_temp.fails($q$select public.game_admin_group_email('robotics','not an email')$q$,'That is not%');
 perform pg_temp.fails($q$select public.game_admin_group_email('nobody','a@b.test')$q$,'Choose a club%');
 perform public.game_admin_group_email('robotics','old@club.test');
 perform public.game_admin_group_email('robotics',' ROBOTS@club.test ');
 perform pg_temp.want(public.game_desk()->'emails'='{"robotics":"robots@club.test"}','an admin sets one address per club');
 perform pg_temp.act(8);
 v:=public.game_desk();
 perform pg_temp.want(jsonb_array_length(v->'groups')=1 and v->'groups'->0->>'id'='robotics' and v->'emails'='{}' and (public.game_posts()->>'canPost')::boolean,'signing in with it opens that club only, and shows no addresses');
 perform pg_temp.act(9);
 perform pg_temp.fails('select public.game_desk()','Sign in first');
 perform pg_temp.want(not exists(select 1 from game.posts_for(pg_temp.id(9))),'an unconfirmed address opens nothing');
 perform pg_temp.act(2);
 perform pg_temp.want((public.game_people('checker')::text||public.game_person(pg_temp.id(8))::text||public.game_posts()::text) not ilike '%club.test%','players never see the address');
 perform pg_temp.want(public.game_person(pg_temp.id(8))->'posts'='["Robotic Club"]','a profile says which club it runs');

 -- Publishing without approval
 perform pg_temp.act(8);
 perform pg_temp.fails($q$select public.game_post(null,pg_temp.post('event','akriti','Dance',1,2))$q$,'You cannot post%');
 e:=public.game_post(null,pg_temp.post('event','robotics','Robot race',1,3,'{"capacity":1,"pinned":true}'));
 perform pg_temp.want((select state='published' and not pinned from game.posts where id=e),'a club publishes at once, but cannot pin');
 perform public.game_post(e,pg_temp.post('event','robotics','Robot race',1,4,'{"capacity":1}'));
 perform pg_temp.want((select state from game.posts where id=e)='published','and updates its own event');
 perform pg_temp.act(1);perform public.game_admin_club_approval(true);
 perform pg_temp.act(8);
 perform pg_temp.fails(format('select public.game_post(%L,pg_temp.post(''event'',''robotics'',''Other words'',1,2))',e),'An admin has to change%');
 key:=public.game_post(null,pg_temp.post('notice','robotics','Hello',0,2));
 perform pg_temp.want((select state from game.posts where id=key)='waiting','with approval on, club posts wait');
 perform pg_temp.act(1);perform public.game_admin_club_approval(false);

 -- Managing sign-ups
 for n in 2..4 loop perform pg_temp.act(n);perform public.game_go(e,true);end loop;
 perform pg_temp.act(5);
 perform pg_temp.fails(format('select public.game_signup(%L,pg_temp.id(2),''remove'')',e),'Ask an admin%');
 perform pg_temp.fails(format('select public.game_post_signups(%L,false)',e),'Ask an admin%');
 perform pg_temp.act(1);perform public.game_admin_poster(pg_temp.id(5),'akriti',true);
 perform pg_temp.act(5);
 perform pg_temp.fails(format('select public.game_signup(%L,pg_temp.id(2),''remove'')',e),'Event not found');
 perform pg_temp.fails(format('select public.game_post_signups(%L,false)',e),'Event not found');
 perform pg_temp.act(3);perform pg_temp.seen('event');
 perform pg_temp.act(8);
 perform pg_temp.fails(format('select public.game_signup(%L,pg_temp.id(2),''came'')',e),'The event has not started');
 perform public.game_signup(e,pg_temp.id(2),'remove');
 select q into v from jsonb_array_elements(public.game_desk()->'posts') q where q->>'id'=e::text;
 perform pg_temp.want(jsonb_array_length(v->'signups')=2 and v->'signups'->0->>'name'='Checker B' and not (v->'signups'->0->>'waiting')::boolean
 and (v->'signups'->1->>'waiting')::boolean and v->'turnedAway'->0->>'name'='Checker A','taking someone off gives the place to the next');
 perform pg_temp.fails(format('select public.game_signup(%L,pg_temp.id(2),''remove'')',e),'They are not signed up%');
 perform pg_temp.act(3);
 perform pg_temp.want((pg_temp.find('Robot race')->>'gotPlace')::boolean,'who is told');
 perform pg_temp.act(2);
 perform pg_temp.want((pg_temp.find('Robot race')->>'removed')::boolean,'the removed player is told');
 perform pg_temp.fails(format('select public.game_go(%L,true)',e),'The organisers took you off%');
 perform pg_temp.act(8);
 perform public.game_signup(e,pg_temp.id(2),'allow');
 perform public.game_post_signups(e,false);
 perform pg_temp.act(2);
 perform pg_temp.fails(format('select public.game_go(%L,true)',e),'Sign-ups are closed');
 perform pg_temp.act(4);
 perform pg_temp.want(public.game_go(e,true)->>'mine'='waiting' and public.game_go(e,false)->>'mine' is null,'closing keeps the people already signed up, who can still leave');
 perform pg_temp.act(8);
 perform public.game_post_signups(e,true);
 update game.posts set starts=clock_timestamp()-interval '1 minute' where id=e;
 perform public.game_signup(e,pg_temp.id(3),'came');
 perform pg_temp.want((select came from game.going where post=e and player=pg_temp.id(3)),'organisers tick who came');
 perform public.game_signup(e,pg_temp.id(3),'not came');
 perform pg_temp.want(not (select came from game.going where post=e and player=pg_temp.id(3)),'and untick');

 -- A pin covers the words the admin saw
 perform pg_temp.act(8);
 note:=jsonb_build_object('kind','notice','group','robotics','title','Pinned words','body','As approved','starts',game.ms(clock_timestamp()),'ends',game.ms(clock_timestamp())+86400000);
 e:=public.game_post(null,note);
 perform pg_temp.act(1);
 perform public.game_post(e,note||'{"pinned":true}');
 perform pg_temp.act(8);
 perform public.game_post(e,note||jsonb_build_object('ends',(note->>'ends')::numeric+60000));
 perform pg_temp.want((select pinned from game.posts where id=e),'a club can move the dates of a pinned post');
 perform public.game_post(e,note||'{"body":"Something else"}');
 perform pg_temp.want((select not pinned from game.posts where id=e),'but new words take the pin off');

 -- Taking the club away
 perform pg_temp.act(1);
 perform pg_temp.want((public.game_admin()->'log')::text not like '%club.test%','the admin history has no addresses');
 perform public.game_admin_group_email('robotics','');
 perform pg_temp.act(8);
 perform pg_temp.fails('select public.game_desk()','Ask an admin%');
 perform pg_temp.act(1);perform public.game_admin_group_email('robotics','robots@club.test');
 update auth.users set email='someone@else.test' where id=pg_temp.id(8);
 perform pg_temp.act(8);
 perform pg_temp.fails('select public.game_desk()','Ask an admin%');
 perform pg_temp.want(not has_table_privilege('authenticated','game.group_emails','SELECT') and not has_function_privilege('anon','public.game_admin_group_email(text,text)','EXECUTE')
 and not exists(select 1 from pg_class where relnamespace='game'::regnamespace and relkind='r' and not relrowsecurity),'tables and functions stay closed');
end $test$;
rollback;
