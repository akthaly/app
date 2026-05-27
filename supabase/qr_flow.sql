-- =============================================
-- QR FLOW SEGURO PARA PUNTOSAPP
-- =============================================

create table if not exists qr_sessions (
  token text primary key,
  business_id uuid references businesses(id) on delete cascade not null,
  amount numeric(10,2) not null,
  expires_at timestamptz not null,
  used_at timestamptz default null,
  created_at timestamptz default now()
);

grant select, insert, update on qr_sessions to authenticated;

alter table qr_sessions enable row level security;

drop policy if exists "dueño crea sesiones qr" on qr_sessions;
create policy "dueño crea sesiones qr" on qr_sessions
  for insert with check (
    auth.uid() = (select owner_id from businesses where id = business_id)
  );

drop policy if exists "dueño ve sus sesiones qr" on qr_sessions;
create policy "dueño ve sus sesiones qr" on qr_sessions
  for select using (
    auth.uid() = (select owner_id from businesses where id = business_id)
  );

drop policy if exists "insertar transaccion autenticado" on transactions;
create policy "insertar transaccion autenticado" on transactions
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1
      from qr_sessions
      where token = qr_token
        and business_id = transactions.business_id
        and used_at is null
        and expires_at > now()
    )
  );

create unique index if not exists qr_sessions_token_idx on qr_sessions(token);
create index if not exists qr_sessions_business_id_idx on qr_sessions(business_id);
create index if not exists qr_sessions_expires_at_idx on qr_sessions(expires_at);

create or replace function consume_qr_session(p_token text)
returns table (
  transaction_id uuid,
  business_id uuid,
  business_name text,
  category text,
  amount numeric,
  points_earned integer
) as $$
declare
  v_session qr_sessions%rowtype;
  v_business_name text;
  v_business_category text;
  v_points integer;
  v_transaction_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select *
  into v_session
  from qr_sessions
  where token = p_token
  for update;

  if not found then
    raise exception 'QR no encontrado';
  end if;

  if v_session.used_at is not null then
    raise exception 'QR ya usado';
  end if;

  if v_session.expires_at <= now() then
    raise exception 'QR vencido';
  end if;

    select b.name
      , b.category
  into v_business_name, v_business_category
  from businesses b
  where b.id = v_session.business_id
    and b.is_active = true;

  if not found then
    raise exception 'Negocio no disponible';
  end if;

  v_points := calculate_points(v_session.business_id, v_session.amount);

  if v_points <= 0 then
    raise exception 'Ese monto no genera puntos';
  end if;

  insert into transactions (
    user_id,
    business_id,
    amount,
    points_earned,
    qr_token
  ) values (
    auth.uid(),
    v_session.business_id,
    v_session.amount,
    v_points,
    v_session.token
  )
  returning id into v_transaction_id;

  update qr_sessions
  set used_at = now()
  where token = p_token;

  return query
  select
    v_transaction_id as transaction_id,
    v_session.business_id as business_id,
    v_business_name as business_name,
    v_business_category as category,
    v_session.amount as amount,
    v_points as points_earned;
end;
$$ language plpgsql security definer set search_path = public;

grant execute on function consume_qr_session(text) to authenticated;