-- ECLIPSE 1.1 — Seed idempotente inicial (Fendas e Temporada de Chefe Mundial)

insert into public.catalog_rifts
  (id, name, region_id, chapter, category, recommended_rank, recommended_power, energy_cost, waves, boss_id, rewards, unlock_after_rift_id, sort_order, rules_version)
values
  ('rift_1', '1-1 · Beco das Sombras', 'reg_metropole', 1, 'Comum', 'E', 11500, 0, '[["e_rato","e_rato"],["e_rato","e_lodo","e_rato"]]'::jsonb, null, '{"gold":180,"ether":45,"materials":12,"xp":140,"reputation":25,"dropEquipmentIds":["eq_arm_1","eq_cap_1","eq_bot_1"]}'::jsonb, null, 1, '1.1.0'),
  ('rift_2', '1-2 · Viaduto Fraturado', 'reg_metropole', 1, 'Comum', 'D', 14800, 0, '[["e_caes","e_lodo","e_rato"],["e_sentinela","e_caes","e_atirador"]]'::jsonb, null, '{"gold":240,"ether":60,"materials":16,"xp":190,"reputation":35,"dropEquipmentIds":["eq_arm_2","eq_ard_1","eq_ace_1"]}'::jsonb, 'rift_1', 2, '1.1.0'),
  ('rift_3', '1-3 · Ponte Quebrada', 'reg_metropole', 1, 'Elite', 'C', 18500, 0, '[["e_sentinela","e_acólito","e_atirador"],["e_sentinela","boss_arauto"]]'::jsonb, 'boss_arauto', '{"gold":420,"ether":110,"materials":28,"xp":310,"reputation":60,"dropEquipmentIds":["eq_arm_3","eq_ard_2","eq_luv_2"]}'::jsonb, 'rift_2', 3, '1.1.0'),
  ('rift_4', '2-1 · Plataforma Sete', 'reg_subterraneo', 2, 'Comum', 'C', 21500, 0, '[["e_colosso","e_vulto"],["e_colosso","e_acólito","e_vulto"]]'::jsonb, null, '{"gold":480,"ether":90,"materials":34,"xp":360,"reputation":65,"dropEquipmentIds":["eq_cap_2","eq_bot_2","eq_ace_2"]}'::jsonb, 'rift_3', 4, '1.1.0'),
  ('rift_5', '2-2 · Túnel de Ressonância', 'reg_subterraneo', 2, 'Especial', 'B', 25800, 12, '[["e_arquimago","e_vulto","e_atirador"],["e_cavaleiro","e_arquimago","e_franco"]]'::jsonb, null, '{"gold":720,"ether":145,"materials":65,"xp":480,"reputation":85,"dropEquipmentIds":["eq_arm_3","eq_ard_3","eq_luv_3"]}'::jsonb, 'rift_3', 5, '1.1.0'),
  ('rift_6', '2-3 · Arquivo Inundado', 'reg_subterraneo', 2, 'Elite', 'B', 31000, 0, '[["e_cavaleiro","e_sereia","e_franco"],["e_titã","e_sereia","e_arquimago"]]'::jsonb, null, '{"gold":860,"ether":170,"materials":58,"xp":560,"reputation":100,"dropEquipmentIds":["eq_cap_3","eq_bot_3","eq_ace_3"]}'::jsonb, 'rift_4', 6, '1.1.0'),
  ('rift_7', '3-1 · Átrio de Obsidiana', 'reg_catedral', 3, 'Comum', 'A', 37500, 0, '[["e_titã","e_sereia"],["e_cavaleiro","e_serafim","e_franco"]]'::jsonb, null, '{"gold":1040,"ether":210,"materials":72,"xp":710,"reputation":120,"dropEquipmentIds":["eq_arm_4","eq_ard_4","eq_luv_4"]}'::jsonb, 'rift_6', 7, '1.1.0'),
  ('rift_8', '3-2 · Nave da Catedral Vazia', 'reg_catedral', 3, 'Especial', 'A', 45000, 15, '[["e_serafim","e_devorador"],["e_titã","boss_regente"]]'::jsonb, 'boss_regente', '{"gold":1450,"ether":320,"materials":110,"xp":940,"reputation":170,"dropEquipmentIds":["eq_cap_4","eq_bot_4","eq_ace_4"]}'::jsonb, 'rift_7', 8, '1.1.0'),
  ('rift_9', 'Fenda Abissal · Trono Partido', 'reg_catedral', 3, 'Abissal', 'S', 54000, 20, '[["e_devorador","e_serafim","e_sereia"],["e_titã","e_devorador","boss_regente"]]'::jsonb, 'boss_regente', '{"gold":2100,"ether":450,"materials":165,"xp":1280,"reputation":240,"dropEquipmentIds":["eq_arm_5","eq_ard_5","eq_luv_5"]}'::jsonb, 'rift_8', 9, '1.1.0'),
  ('rift_10', 'Fenda Mundial · Primeiro Eclipse', 'reg_catedral', 3, 'Mundial', 'SS', 66000, 25, '[["e_titã","e_serafim","e_devorador"],["e_serafim","boss_arconte"]]'::jsonb, 'boss_arconte', '{"gold":3200,"ether":720,"materials":240,"xp":1900,"reputation":400,"dropEquipmentIds":["eq_ace_5","eq_arm_5","eq_cap_5"]}'::jsonb, 'rift_8', 10, '1.1.0')
on conflict (id) do update set
  recommended_power = excluded.recommended_power,
  rewards = excluded.rewards,
  rules_version = excluded.rules_version;

insert into public.world_boss_seasons (id, name, title, max_hp, current_hp, max_daily_attempts, starts_at, ends_at, active)
values
  ('wb_arconte_s4', 'Arconte do Primeiro Eclipse', 'Entidade Dimensional · Temporada 4', 5000000, 3420000, 3, now(), now() + interval '30 days', true)
on conflict (id) do nothing;
