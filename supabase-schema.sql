-- Schema & RPC Functions cho Supabase — Quỹ khối bảo hành Bravo
-- Hướng dẫn: Mở Supabase -> SQL Editor -> dán toàn bộ mã này và nhấn Run.

create table if not exists public.bravo_fund_rooms (
  room_key text primary key,
  secret text not null default '',
  payload jsonb not null,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);

-- Bật Row Level Security và không cấp quyền đọc/ghi trực tiếp bảng cho anon;
-- Mọi truy cập đều đi qua 2 hàm RPC bảo mật theo mã phòng & mã bí mật bên dưới.
alter table public.bravo_fund_rooms enable row level security;

create or replace function public.bravo_get_fund(
  p_room text,
  p_secret text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.bravo_fund_rooms%rowtype;
begin
  if coalesce(trim(p_room), '') = '' then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ROOM', 'message', 'Thiếu mã phòng quỹ.');
  end if;

  select * into v_row
  from public.bravo_fund_rooms
  where room_key = trim(p_room);

  if not found then
    return jsonb_build_object('ok', true, 'empty', true, 'version', 0, 'updatedAt', null, 'data', null);
  end if;

  if v_row.secret <> '' and v_row.secret <> coalesce(p_secret, '') then
    return jsonb_build_object('ok', false, 'error', 'WRONG_SECRET', 'message', 'Mã bảo mật phòng không đúng.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'empty', false,
    'version', v_row.version,
    'updatedAt', v_row.updated_at,
    'data', v_row.payload
  );
end;
$$;

create or replace function public.bravo_save_fund(
  p_room text,
  p_secret text,
  p_payload jsonb,
  p_expected_version bigint,
  p_force boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room text := trim(coalesce(p_room, ''));
  v_secret text := coalesce(p_secret, '');
  v_row public.bravo_fund_rooms%rowtype;
  v_new_version bigint;
  v_now timestamptz := now();
begin
  if v_room = '' then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ROOM', 'message', 'Thiếu mã phòng quỹ.');
  end if;

  select * into v_row
  from public.bravo_fund_rooms
  where room_key = v_room
  for update;

  if not found then
    insert into public.bravo_fund_rooms (room_key, secret, payload, version, updated_at)
    values (v_room, v_secret, coalesce(p_payload, '{}'::jsonb), 1, v_now)
    on conflict (room_key) do nothing;

    select * into v_row
    from public.bravo_fund_rooms
    where room_key = v_room
    for update;

    if v_row.version = 1 and v_row.updated_at = v_now then
      return jsonb_build_object('ok', true, 'version', 1, 'updatedAt', v_now);
    end if;
  end if;

  if v_row.secret <> '' and v_row.secret <> v_secret then
    return jsonb_build_object('ok', false, 'error', 'WRONG_SECRET', 'message', 'Mã bảo mật phòng không đúng.');
  end if;

  if not coalesce(p_force, false) and v_row.version <> coalesce(p_expected_version, 0) then
    return jsonb_build_object(
      'ok', false,
      'conflict', true,
      'version', v_row.version,
      'updatedAt', v_row.updated_at,
      'data', v_row.payload
    );
  end if;

  v_new_version := v_row.version + 1;

  update public.bravo_fund_rooms
  set payload = coalesce(p_payload, '{}'::jsonb),
      version = v_new_version,
      updated_at = v_now
  where room_key = v_room;

  return jsonb_build_object('ok', true, 'version', v_new_version, 'updatedAt', v_now);
end;
$$;

grant execute on function public.bravo_get_fund(text, text) to anon, authenticated;
grant execute on function public.bravo_save_fund(text, text, jsonb, bigint, boolean) to anon, authenticated;
