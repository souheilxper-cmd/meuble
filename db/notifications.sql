-- =====================================================================
-- BS Meuble — e-mails au propriétaire (Resend)
--
--   • chaque commande et chaque demande de devis envoie un e-mail ;
--   • chaque matin à 8 h (heure de Tunis), un récapitulatif liste ce qui est
--     « En attente » depuis plus de 24 h (aucun e-mail s'il n'y a rien).
--
-- À exécuter dans Supabase → SQL Editor, après db/schema.sql. Ré-exécutable :
-- les réglages déjà modifiés dans private.email_settings sont conservés.
--
-- Clé API Resend : ne l'écrivez JAMAIS dans ce fichier ni dans le code.
-- Supabase → Integrations → Vault → Add new secret, nom : resend_api_key
--
-- L'envoi part de la base, après l'enregistrement : une panne de Resend ne
-- bloque jamais une commande. Un e-mail perdu n'est pas renvoyé ; la commande
-- reste dans /admin et revient dans le récapitulatif.
-- =====================================================================

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- Schéma hors API : ni le site ni la clé anon n'y ont accès.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Réglages (une seule ligne) et journal des envois
-- ---------------------------------------------------------------------
create table if not exists private.email_settings (
  id          boolean primary key default true check (id),
  enabled     boolean not null default true,
  owner_email text not null,
  -- onboarding@resend.dev n'écrit qu'à l'adresse du compte Resend. Pour une
  -- autre adresse, vérifiez un domaine dans Resend puis changez l'expéditeur.
  sender      text not null default 'BS Meuble <onboarding@resend.dev>',
  -- Adresse du site (https://…). Vide = pas de bouton dashboard.
  site_url    text not null default '',
  -- Plafond par 24 h, sous le quota Resend, contre une rafale de fausses commandes.
  daily_limit integer not null default 80 check (daily_limit > 0)
);

insert into private.email_settings (owner_email)
values ('souheilxper@gmail.com')
on conflict (id) do nothing;

create table if not exists private.email_log (
  id         bigint generated always as identity primary key,
  kind       text not null,
  reference  text,
  -- Réponse de Resend : net._http_response.id (gardée quelques heures).
  request_id bigint,
  created_at timestamptz not null default now()
);
create index if not exists email_log_created_at_idx on private.email_log (created_at desc);

alter table private.email_settings enable row level security;
alter table private.email_log enable row level security;

-- ---------------------------------------------------------------------
-- Mise en forme
-- ---------------------------------------------------------------------
-- Tout texte saisi par un client passe par esc() avant d'entrer dans l'e-mail.
create or replace function private.esc(value text)
returns text language sql immutable set search_path = '' as $$
  select replace(replace(replace(replace(replace(coalesce(value, ''),
    '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;'), '''', '&#39;');
$$;

create or replace function private.format_dt(amount numeric)
returns text language sql immutable set search_path = '' as $$
  select replace(to_char(round(coalesce(amount, 0)), 'FM999,999,999,990'), ',', ' ') || ' DT';
$$;

create or replace function private.format_when(value timestamptz)
returns text language sql stable set search_path = '' as $$
  select to_char(value at time zone 'Africa/Tunis', 'DD/MM/YYYY "à" HH24:MI');
$$;

create or replace function private.url_encode(value text)
returns text language sql immutable set search_path = '' as $$
  select coalesce(string_agg(
    case when ch ~ '^[A-Za-z0-9_.~-]$' then ch
         else upper(regexp_replace(encode(convert_to(ch, 'UTF8'), 'hex'), '(..)', '%\1', 'g'))
    end, '' order by pos), '')
  from regexp_split_to_table(coalesce(value, ''), '') with ordinality as t (ch, pos)
  where ch <> '';
$$;

-- Même règle que toInternationalNumber() dans src/lib/contact.ts.
create or replace function private.intl_phone(phone text)
returns text language plpgsql immutable set search_path = '' as $$
declare
  v text := regexp_replace(coalesce(phone, ''), '\D', '', 'g');
begin
  if left(v, 2) = '00' then v := substr(v, 3); end if;
  if length(v) = 8 then v := '216' || v; end if;
  return case when length(v) between 10 and 15 then v end;
end;
$$;

-- Ligne « libellé : valeur », ou rien si la valeur est vide.
create or replace function private.email_row(label text, value text)
returns text language sql immutable set search_path = '' as $$
  select case when nullif(btrim(value), '') is null then '' else
    '<tr><td style="padding:7px 12px 7px 0;color:#85756a;font-size:13px;vertical-align:top;width:110px">'
    || private.esc(label)
    || '</td><td style="padding:7px 0;color:#2b211b;font-size:14px;font-weight:600;word-break:break-word">'
    || replace(private.esc(btrim(value)), chr(10), '<br>') || '</td></tr>' end;
$$;

create or replace function private.email_button(label text, href text, background text)
returns text language sql immutable set search_path = '' as $$
  select case when href is null then '' else
    '<a href="' || private.esc(href) || '" style="display:inline-block;margin:0 8px 8px 0;padding:13px 20px;'
    || 'border-radius:999px;background:' || background
    || ';color:#ffffff;font-size:14px;font-weight:700;text-decoration:none">'
    || private.esc(label) || '</a>' end;
$$;

create or replace function private.email_heading(label text)
returns text language sql immutable set search_path = '' as $$
  select '<h2 style="margin:26px 0 8px;font-size:15px;color:#2b211b">' || private.esc(label) || '</h2>';
$$;

create or replace function private.dashboard_button()
returns text language sql stable set search_path = '' as $$
  select private.email_button('Ouvrir le dashboard',
    (select rtrim(nullif(btrim(s.site_url), ''), '/') || '/admin' from private.email_settings s),
    '#2b211b');
$$;

create or replace function private.email_layout(title text, subtitle text, body text)
returns text language sql immutable set search_path = '' as $$
  select '<!doctype html><html lang="fr"><head><meta charset="utf-8">'
    || '<meta name="viewport" content="width=device-width,initial-scale=1"></head>'
    || '<body style="margin:0;background:#f4eee7;font-family:Arial,Helvetica,sans-serif">'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:20px 10px">'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden">'
    || '<tr><td style="background:#2b211b;padding:22px 20px;color:#ffffff">'
    || '<div style="font-size:13px;color:#d9bfa3">BS Meuble</div>'
    || '<div style="margin-top:6px;font-size:22px;font-weight:700">' || private.esc(title) || '</div>'
    || '<div style="margin-top:6px;font-size:13px;color:#d9cfc6">' || private.esc(subtitle) || '</div>'
    || '</td></tr><tr><td style="padding:22px 20px 24px">' || body || '</td></tr></table>'
    || '</td></tr></table></body></html>';
$$;

-- Boutons WhatsApp / Appeler / Dashboard.
create or replace function private.email_actions(phone text, message text)
returns text language sql stable set search_path = '' as $$
  select '<div style="margin-top:24px">'
    || private.email_button('Répondre sur WhatsApp',
         'https://wa.me/' || private.intl_phone(phone) || '?text=' || private.url_encode(message), '#1f7a4d')
    || private.email_button('Appeler', 'tel:+' || private.intl_phone(phone), '#8f5530')
    || private.dashboard_button()
    || '</div>';
$$;

-- « L 280 × H 295 × P 60 cm »
create or replace function private.format_size(width numeric, height numeric, depth numeric)
returns text language sql immutable set search_path = '' as $$
  select nullif(concat_ws(' × ',
    'L ' || trim_scale(width)::text,
    'H ' || trim_scale(height)::text,
    'P ' || trim_scale(depth)::text), '') || ' cm';
$$;

-- ---------------------------------------------------------------------
-- Envoi
-- ---------------------------------------------------------------------
create or replace function private.send_owner_email(
  kind text, reference text, subject text, html text, reply_to text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings private.email_settings%rowtype;
  v_key      text;
  v_body     jsonb;
  v_request  bigint;
begin
  select * into v_settings from private.email_settings;
  if not found or not v_settings.enabled then return null; end if;

  select btrim(s.decrypted_secret) into v_key
  from vault.decrypted_secrets s where s.name = 'resend_api_key' limit 1;
  if nullif(v_key, '') is null then
    raise warning 'E-mail non envoyé : secret resend_api_key absent du Vault';
    return null;
  end if;

  -- Le récapitulatif passe toujours : il rattrape ce que le plafond a retenu.
  if kind <> 'recap' and (select count(*) from private.email_log l
      where l.created_at > now() - interval '24 hours') >= v_settings.daily_limit then
    raise warning 'E-mail non envoyé : plafond quotidien atteint';
    return null;
  end if;

  v_body := jsonb_build_object(
    'from', v_settings.sender,
    'to', jsonb_build_array(v_settings.owner_email),
    -- Un retour à la ligne dans l'objet ferait refuser l'e-mail.
    'subject', left(regexp_replace(subject, '[[:cntrl:]]+', ' ', 'g'), 200),
    'html', html
  );
  -- Une adresse mal écrite ferait aussi refuser l'e-mail : on l'ignore.
  if reply_to ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$' then
    v_body := v_body || jsonb_build_object('reply_to', reply_to);
  end if;

  select net.http_post(
    url := 'https://api.resend.com/emails',
    body := v_body,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_key
    ),
    timeout_milliseconds := 10000
  ) into v_request;

  insert into private.email_log (kind, reference, request_id)
  values (send_owner_email.kind, send_owner_email.reference, v_request);
  return v_request;
end;
$$;

-- ---------------------------------------------------------------------
-- Nouvelle commande
-- ---------------------------------------------------------------------
create or replace function private.order_email_html(o public.orders)
returns text language plpgsql stable set search_path = '' as $$
declare
  v_cell  constant text := 'padding:11px 6px;border-bottom:1px solid #eee4da;font-size:14px;color:#2b211b;';
  v_head  constant text := 'padding:8px 6px;font-size:12px;color:#85756a;border-bottom:2px solid #2b211b;';
  v_rows  text;
  v_lines text;
begin
  select
    string_agg('<tr><td style="' || v_cell || 'font-weight:600">' || private.esc(i.line ->> 'title')
      || '</td><td align="center" style="' || v_cell || '">' || private.esc(i.line ->> 'quantity')
      || '</td><td align="right" style="' || v_cell || 'white-space:nowrap">'
      || private.format_dt((i.line ->> 'unit_price')::numeric)
      || '</td><td align="right" style="' || v_cell || 'white-space:nowrap;font-weight:600">'
      || private.format_dt((i.line ->> 'unit_price')::numeric * (i.line ->> 'quantity')::numeric)
      || '</td></tr>', '' order by i.pos),
    string_agg('• ' || (i.line ->> 'title') || ' × ' || (i.line ->> 'quantity'), chr(10) order by i.pos)
  into v_rows, v_lines
  from jsonb_array_elements(o.items) with ordinality as i (line, pos);

  return private.email_layout(
    'Nouvelle commande · ' || private.format_dt(o.total),
    o.reference || ' · ' || private.format_when(o.created_at),
    '<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">'
      || '<tr><th align="left" style="' || v_head || '">Produit</th><th style="' || v_head || '">Qté</th>'
      || '<th align="right" style="' || v_head || '">Prix</th>'
      || '<th align="right" style="' || v_head || '">Sous-total</th></tr>'
      || coalesce(v_rows, '')
      || '<tr><td colspan="2" style="padding:14px 6px;font-size:15px;font-weight:700;color:#2b211b">Total</td>'
      || '<td colspan="2" align="right" style="padding:14px 6px;font-size:18px;font-weight:700;color:#8f5530;white-space:nowrap">'
      || private.format_dt(o.total) || '</td></tr></table>'
      || '<p style="margin:0 6px;font-size:12px;color:#85756a">Paiement à la livraison. Frais de livraison non compris.</p>'
      || private.email_heading('Client')
      || '<table width="100%" cellpadding="0" cellspacing="0">'
      || private.email_row('Nom', o.customer_name)
      || private.email_row('Téléphone', o.customer_phone)
      || private.email_row('Ville', o.customer_city)
      || private.email_row('Adresse', o.customer_address)
      || private.email_row('E-mail', o.customer_email)
      || private.email_row('Notes', o.notes)
      || '</table>'
      || private.email_actions(o.customer_phone, concat_ws(chr(10),
           'Bonjour ' || split_part(btrim(o.customer_name), ' ', 1) || ',', '',
           'Merci pour votre commande ' || o.reference || ' chez BS Meuble :', v_lines,
           'Total : ' || private.format_dt(o.total), '',
           'Nous vous contactons pour convenir de la date de livraison et d''installation.', '',
           'Bien cordialement,', 'BS Meuble'))
  );
end;
$$;

create or replace function private.notify_new_order()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.send_owner_email(
    'commande', new.reference,
    concat_ws(' · ', 'Commande ' || new.reference, new.customer_name, new.customer_city,
      private.format_dt(new.total)),
    private.order_email_html(new), new.customer_email);
  return null;
exception when others then
  -- L'e-mail ne doit jamais faire échouer la commande.
  raise warning 'E-mail de commande non envoyé (%) : %', new.reference, sqlerrm;
  return null;
end;
$$;

drop trigger if exists orders_notify_owner on public.orders;
create trigger orders_notify_owner
  after insert on public.orders
  for each row execute function private.notify_new_order();

-- ---------------------------------------------------------------------
-- Nouvelle demande de devis
-- ---------------------------------------------------------------------
create or replace function private.quote_subject(q public.quote_requests)
returns text language sql immutable set search_path = '' as $$
  select coalesce(q.product_title, q.product_category, 'Projet sur-mesure');
$$;

create or replace function private.quote_email_html(q public.quote_requests)
returns text language sql stable set search_path = '' as $$
  select private.email_layout(
    'Demande de devis · ' || private.quote_subject(q),
    q.reference || ' · ' || private.format_when(q.created_at),
    '<h2 style="margin:0 0 8px;font-size:15px;color:#2b211b">Projet</h2>'
      || '<table width="100%" cellpadding="0" cellspacing="0">'
      || private.email_row('Meuble', q.product_title)
      || private.email_row('Catégorie', q.product_category)
      || private.email_row('Dimensions', private.format_size(q.width_cm, q.height_cm, q.depth_cm))
      || private.email_row('Bois / finition', q.material)
      || private.email_row('Budget', q.budget)
      || private.email_row('Notes', q.notes)
      || '</table>'
      || private.email_heading('Client')
      || '<table width="100%" cellpadding="0" cellspacing="0">'
      || private.email_row('Nom', q.customer_name)
      || private.email_row('Téléphone', q.customer_phone)
      || private.email_row('Ville', q.customer_city)
      || private.email_row('E-mail', q.customer_email)
      || '</table>'
      || private.email_actions(q.customer_phone, concat_ws(chr(10),
           'Bonjour ' || split_part(btrim(q.customer_name), ' ', 1) || ',', '',
           'Ici l''atelier BS Meuble, au sujet de votre demande ' || q.reference
             || ' (' || private.quote_subject(q) || ').', '',
           'Pouvons-nous convenir d''un moment pour affiner les détails de votre projet ?', '',
           'Bien cordialement,', 'BS Meuble'))
  );
$$;

create or replace function private.notify_new_quote()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.send_owner_email(
    'devis', new.reference,
    concat_ws(' · ', 'Devis ' || new.reference, new.customer_name, new.customer_city,
      private.quote_subject(new)),
    private.quote_email_html(new), new.customer_email);
  return null;
exception when others then
  raise warning 'E-mail de devis non envoyé (%) : %', new.reference, sqlerrm;
  return null;
end;
$$;

drop trigger if exists quote_requests_notify_owner on public.quote_requests;
create trigger quote_requests_notify_owner
  after insert on public.quote_requests
  for each row execute function private.notify_new_quote();

-- ---------------------------------------------------------------------
-- Récapitulatif du matin
-- ---------------------------------------------------------------------
create or replace function private.send_daily_recap()
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_cell  constant text := 'padding:11px 6px;border-bottom:1px solid #eee4da;font-size:14px;color:#2b211b;vertical-align:top;';
  v_count integer;
  v_rows  text;
  v_title text;
begin
  with waiting as (
    select o.reference, o.customer_name, o.customer_phone,
           private.format_dt(o.total) as detail, o.created_at
    from public.orders o
    where o.status = 'En attente' and o.created_at < now() - interval '24 hours'
    union all
    select q.reference, q.customer_name, q.customer_phone, private.quote_subject(q), q.created_at
    from public.quote_requests q
    where q.status = 'En attente' and q.created_at < now() - interval '24 hours'
  ), ranked as (
    select w.*, row_number() over (order by w.created_at) as pos, count(*) over () as total
    from waiting w
  )
  select max(r.total),
    string_agg('<tr><td style="' || v_cell || '"><strong>' || private.esc(r.customer_name) || '</strong><br>'
      || '<span style="font-size:12px;color:#85756a">' || private.esc(r.reference) || '</span></td>'
      || '<td style="' || v_cell || '">' || private.esc(r.detail) || '</td>'
      || '<td style="' || v_cell || 'white-space:nowrap">'
      || case when private.intl_phone(r.customer_phone) is null then private.esc(r.customer_phone)
              else '<a href="tel:+' || private.intl_phone(r.customer_phone)
                || '" style="color:#8f5530;font-weight:700">' || private.esc(r.customer_phone) || '</a>' end
      || '</td><td align="right" style="' || v_cell || 'white-space:nowrap">'
      || extract(day from now() - r.created_at)::integer || ' j</td></tr>', '' order by r.pos)
  into v_count, v_rows
  from ranked r where r.pos <= 50;

  if coalesce(v_count, 0) = 0 then return null; end if;

  v_title := v_count || case when v_count = 1 then ' demande attend' else ' demandes attendent' end
    || ' votre réponse';

  return private.send_owner_email('recap', null, v_title,
    private.email_layout(v_title, 'En attente depuis plus de 24 h, les plus anciennes en premier',
      '<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">'
      || v_rows || '</table>'
      || case when v_count > 50 then '<p style="font-size:13px;color:#85756a">Et ' || (v_count - 50)
           || ' autres dans le dashboard.</p>' else '' end
      || '<div style="margin-top:24px">' || private.dashboard_button() || '</div>'));
end;
$$;

-- 07:00 UTC = 8 h à Tunis (pas d'heure d'été en Tunisie).
select cron.schedule('bs-meuble-recap', '0 7 * * *', 'select private.send_daily_recap()');

-- ---------------------------------------------------------------------
-- E-mail d'essai : select private.send_test_email();
-- (commande fictive, rien n'est enregistré dans les commandes)
-- ---------------------------------------------------------------------
create or replace function private.send_test_email()
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  o public.orders%rowtype;
begin
  o.reference := 'CMD-ESSAI';
  o.customer_name := 'Client Essai';
  o.customer_phone := '20 000 000';
  o.customer_city := 'Sousse';
  o.customer_address := 'Adresse d''essai';
  o.items := '[{"title":"Meuble TV (essai)","quantity":1,"unit_price":1850},{"title":"Dressing (essai)","quantity":2,"unit_price":2400}]';
  o.total := 6650;
  o.notes := 'Ceci est un e-mail d''essai, pas une vraie commande.';
  o.created_at := now();
  return private.send_owner_email('essai', o.reference, '[ESSAI] Commande CMD-ESSAI · Client Essai',
    private.order_email_html(o));
end;
$$;

revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

-- =====================================================================
-- Après ce script :
--   1. Vault : ajoutez le secret resend_api_key (voir en haut) ;
--   2. update private.email_settings set site_url = 'https://VOTRE-SITE';
--   3. select private.send_test_email();
--      Vide (null) = clé absente du Vault, envois désactivés ou plafond atteint.
--   4. réponse de Resend, quelques secondes après (200 = accepté) :
--      select status_code, content from net._http_response order by created desc limit 5;
--
-- Couper les e-mails : update private.email_settings set enabled = false;
-- =====================================================================
