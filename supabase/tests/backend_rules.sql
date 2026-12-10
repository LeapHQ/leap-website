-- Proves the daily drop against the real database, in the same style as game_rules.sql:
-- everything rolls back because the block ends by raising 'ALL PASS'. Any failed check raises
-- 'FAIL: ...' instead. Run with the Supabase MCP execute_sql tool or `psql -f`.
do $$
declare
  ana  uuid := gen_random_uuid();
  ben  uuid := gen_random_uuid();
  cy   uuid := gen_random_uuid();
  g public.groups;
  pair uuid;
  solo uuid;
  empty uuid;
  bomb uuid;
  mine uuid[];
  pid uuid;
  today date := (now() at time zone 'America/Toronto')::date;
  n int;
  failed boolean;
begin
  insert into auth.users (id, aud, role, raw_user_meta_data)
  values (ana, 'authenticated', 'authenticated', '{"display_name":"Ana"}'),
         (ben, 'authenticated', 'authenticated', '{"display_name":"Ben"}'),
         (cy,  'authenticated', 'authenticated', '{"display_name":"Cy"}');

  -- four groups: a pair, a solo player, a group with no items, and one that will fail
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', ana, 'role', 'authenticated')::text, true);
  g := public.create_group('Pair');
  pair := g.id;
  empty := (public.create_group('Empty')).id;
  insert into public.fear_items (group_id, user_id, title, difficulty) values (pair, ana, 'Go outside', 1);
  perform set_config('request.jwt.claims', json_build_object('sub', ben, 'role', 'authenticated')::text, true);
  perform public.join_group(g.invite_code);
  insert into public.fear_items (group_id, user_id, title, difficulty) values (pair, ben, 'Bike ride', 2);
  perform set_config('request.jwt.claims', json_build_object('sub', cy, 'role', 'authenticated')::text, true);
  solo := (public.create_group('Solo')).id;
  bomb := (public.create_group('Bomb')).id;
  insert into public.fear_items (group_id, user_id, title, difficulty) values (solo, cy, 'Cold shower', 4), (bomb, cy, 'Sing', 3);
  mine := array[pair, solo, empty, bomb];

  -- the public generator still rejects non-members and still works for members
  failed := false;
  begin perform public.generate_daily_prompt(pair, date '2031-01-01'); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'FAIL: non-member generated a prompt'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ana, 'role', 'authenticated')::text, true);
  pid := public.generate_daily_prompt(pair, date '2031-01-01');
  if (select count(*) from public.assignments where daily_prompt_id = pid) <> 2 then
    raise exception 'FAIL: member generate did not pair the group';
  end if;

  -- a client cannot reach the private engine or write the run log
  failed := false;
  begin perform private.run_daily_prompts(); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'FAIL: client called private.run_daily_prompts'; end if;
  failed := false;
  begin perform private.generate_daily_prompt_for(pair, today); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'FAIL: client called private.generate_daily_prompt_for'; end if;
  failed := false;
  begin insert into public.prompt_runs (group_id, prompt_date, status) values (pair, today, 'ok'); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'FAIL: client wrote prompt_runs'; end if;

  -- as cron runs it: the owner role, no JWT. The 'Bomb' group's insert blows up.
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  if has_function_privilege('anon', 'private.run_daily_prompts(date)', 'execute')
     or has_function_privilege('authenticated', 'private.run_daily_prompts(date)', 'execute')
     or has_schema_privilege('authenticated', 'private', 'usage') then
    raise exception 'FAIL: private schema is reachable by API roles';
  end if;
  if auth.uid() is not null then raise exception 'FAIL: test still has a JWT'; end if;
  execute format($f$
    create function public.test_boom() returns trigger language plpgsql as $b$
    begin
      if new.group_id = %L then raise exception 'boom'; end if;
      return new;
    end $b$ $f$, bomb);
  create trigger test_boom before insert on public.daily_prompts for each row execute function public.test_boom();

  perform private.run_daily_prompts();

  if (select count(*) from public.assignments a join public.daily_prompts p on p.id = a.daily_prompt_id
      where p.group_id = pair and p.prompt_date = today) <> 2 then raise exception 'FAIL: pair did not get 2 dares'; end if;
  if not exists (select 1 from public.assignments a join public.daily_prompts p on p.id = a.daily_prompt_id
      where p.group_id = solo and p.prompt_date = today and a.assignee_id = cy and a.picker_id is null) then
    raise exception 'FAIL: solo did not get a universe pick';
  end if;
  if exists (select 1 from public.assignments a join public.daily_prompts p on p.id = a.daily_prompt_id
      where p.group_id = empty and p.prompt_date = today) then raise exception 'FAIL: empty group got dares'; end if;
  if exists (select 1 from public.daily_prompts where group_id = bomb and prompt_date = today) then
    raise exception 'FAIL: failed group kept a partial prompt';
  end if;
  if (select count(*) from public.prompt_runs where group_id in (pair, solo, empty) and prompt_date = today and status = 'ok') <> 3 then
    raise exception 'FAIL: expected one ok row for each healthy group';
  end if;
  if not exists (select 1 from public.prompt_runs where group_id = bomb and prompt_date = today and status = 'error' and error = 'boom') then
    raise exception 'FAIL: failed group not logged as error';
  end if;
  if (select count(*) from public.prompt_runs where group_id = any (mine)) <> 4 then raise exception 'FAIL: expected one run row per group'; end if;

  -- a second run the same day adds no dares
  select count(*) into n from public.assignments where group_id = any (mine);
  perform private.run_daily_prompts();
  if (select count(*) from public.assignments where group_id = any (mine)) <> n then raise exception 'FAIL: second run added dares'; end if;
  if (select count(*) from public.prompt_runs where group_id = any (mine)) <> 8 then raise exception 'FAIL: second run not logged'; end if;

  -- members see their group's run log, outsiders do not
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', ana, 'role', 'authenticated')::text, true);
  if (select count(*) from public.prompt_runs where group_id = pair) <> 2 then raise exception 'FAIL: member cannot read run log'; end if;
  if exists (select 1 from public.prompt_runs where group_id = solo) then raise exception 'FAIL: outsider reads run log'; end if;

  raise exception 'ALL PASS';
end;
$$;
