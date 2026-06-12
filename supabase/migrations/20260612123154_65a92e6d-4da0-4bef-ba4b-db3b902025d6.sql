
-- Auto-grant admin to the first user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  user_count INT;
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), NEW.email)
  ON CONFLICT (id) DO NOTHING;

  SELECT COUNT(*) INTO user_count FROM public.user_roles;
  IF user_count = 0 THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;

-- Seed example event
DO $$
DECLARE ev_id UUID;
BEGIN
  INSERT INTO public.events (name, summary, description, location, starts_at, ends_at, price, max_workshops_per_registration, is_active)
  VALUES (
    'Congresso de Avivamento 2026',
    'Três dias de adoração, ensino e comunhão com líderes de todo o Brasil.',
    'Venha viver uma experiência transformadora com plenárias inspiradoras e oficinas práticas para a sua igreja.',
    'Centro de Convenções, São Paulo - SP',
    '2026-08-15 09:00:00-03', '2026-08-17 18:00:00-03',
    250.00, 2, true
  ) RETURNING id INTO ev_id;

  INSERT INTO public.workshops (event_id, title, speaker, description, capacity) VALUES
    (ev_id, 'Liderança Pastoral no Século XXI', 'Pr. João Silva', 'Princípios bíblicos para liderar com excelência em tempos desafiadores.', 50),
    (ev_id, 'Ministério com Jovens', 'Pra. Maria Santos', 'Estratégias práticas para alcançar e discipular a nova geração.', 40),
    (ev_id, 'Adoração e Cultura', 'Min. Carlos Lima', 'Como conduzir uma equipe de louvor que glorifica a Deus.', 35);
END $$;
