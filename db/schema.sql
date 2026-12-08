-- =====================================================================
-- BS Meuble — schéma Supabase (produits, commandes, demandes de devis)
--
-- À exécuter une fois dans Supabase → SQL Editor → New query → Run.
-- Le script est ré-exécutable : il ne supprime aucune donnée existante.
--
-- Sécurité (Row Level Security) :
--   • le public (clé anon) peut LIRE le catalogue, rien d'autre ;
--   • le public crée commandes et devis uniquement via les fonctions
--     place_order() et submit_quote(), qui valident les données et
--     calculent les prix côté base (impossible de modifier un prix) ;
--   • seuls les comptes listés dans admin_users lisent et modifient
--     commandes, devis et produits ;
--   • un client connecté (compte créé sur le site) retrouve uniquement
--     SES commandes et SES devis via my_orders() et my_quotes() ;
--   • les réglages d'affichage (site_settings) sont lisibles par tous et
--     modifiables par les admins seulement.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Administrateurs
-- ---------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "admin_users: lire sa propre ligne" on public.admin_users;
create policy "admin_users: lire sa propre ligne"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- Horodatage automatique
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Date de livraison : posée quand le statut passe à « Livré », effacée s'il en
-- ressort. Le chiffre d'affaires compte une vente le jour de sa livraison
-- (paiement à la livraison).
create or replace function public.set_delivered_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'Livré' then
    if tg_op = 'INSERT' or old.status is distinct from 'Livré' then
      new.delivered_at := now();
    end if;
  else
    new.delivered_at := null;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Produits
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id             text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title          text not null check (char_length(title) between 1 and 120),
  category       text not null check (category in ('Cuisine', 'Porte d''entrée', 'Chambre', 'Dressing', 'Table TV', 'Bureau', 'Habillage mural')),
  price          numeric(12, 3) not null check (price >= 0),
  dimensions     text not null default '' check (char_length(dimensions) <= 120),
  materials      text[] not null default '{}',
  image_url      text not null default '' check (char_length(image_url) <= 1000),
  gallery        text[] not null default '{}' check (cardinality(gallery) <= 12),
  description    text not null default '' check (char_length(description) <= 2000),
  stock          text not null default 'En stock' check (stock in ('En stock', 'Sur commande', 'Rupture')),
  featured       boolean not null default false,
  badge          text check (badge is null or char_length(badge) <= 40),
  allow_standard boolean not null default true,
  allow_custom   boolean not null default true,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint products_sellable check (allow_standard or allow_custom)
);

-- Base créée avant les photos multiples et les catégories Bureau / Habillage mural :
-- « add column if not exists » et la contrainte recréée la mettent à jour.
alter table public.products
  add column if not exists gallery text[] not null default '{}'
  check (cardinality(gallery) <= 12);
alter table public.products drop constraint if exists products_category_check;
alter table public.products add constraint products_category_check
  check (category in ('Cuisine', 'Porte d''entrée', 'Chambre', 'Dressing', 'Table TV', 'Bureau', 'Habillage mural'));

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;

drop policy if exists "products: lecture publique" on public.products;
create policy "products: lecture publique"
  on public.products for select to anon, authenticated
  using (true);

drop policy if exists "products: ajout admin" on public.products;
create policy "products: ajout admin"
  on public.products for insert to authenticated
  with check ((select public.is_admin()));

drop policy if exists "products: modification admin" on public.products;
create policy "products: modification admin"
  on public.products for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "products: suppression admin" on public.products;
create policy "products: suppression admin"
  on public.products for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- Commandes (taille standard, paiement à la livraison)
-- ---------------------------------------------------------------------
create sequence if not exists public.order_reference_seq start 1001;

create table if not exists public.orders (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique
                   default ('CMD-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.order_reference_seq')::text, 5, '0')),
  customer_name    text not null check (char_length(customer_name) between 2 and 120),
  customer_phone   text not null check (char_length(customer_phone) between 6 and 30),
  customer_email   text check (customer_email is null or char_length(customer_email) <= 160),
  customer_city    text check (customer_city is null or char_length(customer_city) <= 80),
  customer_address text check (customer_address is null or char_length(customer_address) <= 300),
  -- Instantané des lignes : [{ "product_id", "title", "quantity", "unit_price" }]
  items            jsonb not null check (jsonb_typeof(items) = 'array'),
  total            numeric(12, 3) not null check (total >= 0),
  status           text not null default 'En attente'
                   check (status in ('En attente', 'Confirmé', 'En fabrication', 'Livré', 'Annulé')),
  notes            text check (notes is null or char_length(notes) <= 2000),
  admin_notes      text check (admin_notes is null or char_length(admin_notes) <= 4000),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Compte client qui a passé la commande (null = commande sans compte).
-- « add column if not exists » met aussi à jour une base créée avant les comptes clients.
alter table public.orders
  add column if not exists user_id uuid references auth.users (id) on delete set null;

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_user_id_idx on public.orders (user_id);
create index if not exists orders_status_idx on public.orders (status);

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- Date de livraison (voir set_delivered_at). Les commandes déjà livrées avant
-- cette colonne reprennent leur dernière mise à jour, sans la modifier.
alter table public.orders add column if not exists delivered_at timestamptz;
alter table public.orders disable trigger orders_set_updated_at;
update public.orders set delivered_at = updated_at
  where status = 'Livré' and delivered_at is null;
alter table public.orders enable trigger orders_set_updated_at;
create index if not exists orders_delivered_at_idx on public.orders (delivered_at);

drop trigger if exists orders_set_delivered_at on public.orders;
create trigger orders_set_delivered_at
  before insert or update of status on public.orders
  for each row execute function public.set_delivered_at();

alter table public.orders enable row level security;

drop policy if exists "orders: lecture admin" on public.orders;
create policy "orders: lecture admin"
  on public.orders for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "orders: modification admin" on public.orders;
create policy "orders: modification admin"
  on public.orders for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "orders: suppression admin" on public.orders;
create policy "orders: suppression admin"
  on public.orders for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- Demandes de devis (sur-mesure)
-- ---------------------------------------------------------------------
create sequence if not exists public.quote_reference_seq start 1001;

create table if not exists public.quote_requests (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique
                   default ('DEV-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.quote_reference_seq')::text, 5, '0')),
  source           text not null default 'produit' check (source in ('produit', 'contact')),
  product_id       text references public.products (id) on delete set null,
  product_title    text check (product_title is null or char_length(product_title) <= 120),
  product_category text check (product_category is null or char_length(product_category) <= 60),
  width_cm         numeric(7, 1) check (width_cm is null or width_cm between 1 and 2000),
  height_cm        numeric(7, 1) check (height_cm is null or height_cm between 1 and 2000),
  depth_cm         numeric(7, 1) check (depth_cm is null or depth_cm between 1 and 2000),
  material         text check (material is null or char_length(material) <= 80),
  budget           text check (budget is null or char_length(budget) <= 80),
  notes            text not null default '' check (char_length(notes) <= 2000),
  customer_name    text not null check (char_length(customer_name) between 2 and 120),
  customer_phone   text not null check (char_length(customer_phone) between 6 and 30),
  customer_city    text check (customer_city is null or char_length(customer_city) <= 80),
  customer_email   text check (customer_email is null or char_length(customer_email) <= 160),
  quoted_price     numeric(12, 3) check (quoted_price is null or quoted_price >= 0),
  admin_notes      text check (admin_notes is null or char_length(admin_notes) <= 4000),
  status           text not null default 'En attente'
                   check (status in ('En attente', 'Devis envoyé', 'Confirmé', 'En fabrication', 'Livré', 'Annulé')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

alter table public.quote_requests
  add column if not exists user_id uuid references auth.users (id) on delete set null;

create index if not exists quote_requests_created_at_idx on public.quote_requests (created_at desc);
create index if not exists quote_requests_user_id_idx on public.quote_requests (user_id);
create index if not exists quote_requests_status_idx on public.quote_requests (status);
create index if not exists quote_requests_product_id_idx on public.quote_requests (product_id);

drop trigger if exists quote_requests_set_updated_at on public.quote_requests;
create trigger quote_requests_set_updated_at
  before update on public.quote_requests
  for each row execute function public.set_updated_at();

alter table public.quote_requests add column if not exists delivered_at timestamptz;
alter table public.quote_requests disable trigger quote_requests_set_updated_at;
update public.quote_requests set delivered_at = updated_at
  where status = 'Livré' and delivered_at is null;
alter table public.quote_requests enable trigger quote_requests_set_updated_at;
create index if not exists quote_requests_delivered_at_idx on public.quote_requests (delivered_at);

drop trigger if exists quote_requests_set_delivered_at on public.quote_requests;
create trigger quote_requests_set_delivered_at
  before insert or update of status on public.quote_requests
  for each row execute function public.set_delivered_at();

alter table public.quote_requests enable row level security;

drop policy if exists "quote_requests: lecture admin" on public.quote_requests;
create policy "quote_requests: lecture admin"
  on public.quote_requests for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "quote_requests: modification admin" on public.quote_requests;
create policy "quote_requests: modification admin"
  on public.quote_requests for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "quote_requests: suppression admin" on public.quote_requests;
create policy "quote_requests: suppression admin"
  on public.quote_requests for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- Réglages d'affichage (page d'accueil : bandeau, image, carte
-- « Nouvelle collection », nombre de pièces en sélection)
-- ---------------------------------------------------------------------
create table if not exists public.site_settings (
  id         text primary key check (id = 'accueil'),
  content    jsonb not null default '{}'::jsonb
             check (jsonb_typeof(content) = 'object' and octet_length(content::text) <= 20000),
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values ('accueil') on conflict (id) do nothing;

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

alter table public.site_settings enable row level security;

drop policy if exists "site_settings: lecture publique" on public.site_settings;
create policy "site_settings: lecture publique"
  on public.site_settings for select to anon, authenticated
  using (true);

drop policy if exists "site_settings: modification admin" on public.site_settings;
create policy "site_settings: modification admin"
  on public.site_settings for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- Fonctions publiques : passer une commande / demander un devis
-- (security definer : elles écrivent à la place du visiteur, après contrôle)
-- ---------------------------------------------------------------------
create or replace function public.clean_text(value text, max_length integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(left(btrim(coalesce(value, '')), max_length), '');
$$;

create or replace function public.place_order(customer jsonb, items jsonb, notes text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name      text := public.clean_text(customer ->> 'name', 120);
  v_phone     text := public.clean_text(customer ->> 'phone', 30);
  v_email     text := public.clean_text(customer ->> 'email', 160);
  v_city      text := public.clean_text(customer ->> 'city', 80);
  v_address   text := public.clean_text(customer ->> 'address', 300);
  v_line      jsonb;
  v_quantity  integer;
  v_product   public.products%rowtype;
  v_snapshot  jsonb := '[]'::jsonb;
  v_total     numeric(12, 3) := 0;
  v_reference text;
begin
  if v_name is null or char_length(v_name) < 2 then
    raise exception 'Nom complet requis' using errcode = '22023';
  end if;
  if v_phone is null or char_length(regexp_replace(v_phone, '\D', '', 'g')) < 8 then
    raise exception 'Numéro de téléphone invalide' using errcode = '22023';
  end if;
  if v_address is null then
    raise exception 'Adresse de livraison requise' using errcode = '22023';
  end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 or jsonb_array_length(items) > 30 then
    raise exception 'Panier invalide' using errcode = '22023';
  end if;

  -- Anti-abus simple : 5 commandes maximum par téléphone et par heure.
  if (select count(*) from public.orders o
      where o.customer_phone = v_phone and o.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Trop de commandes récentes, merci de nous appeler' using errcode = '22023';
  end if;

  for v_line in select * from jsonb_array_elements(items) loop
    v_quantity := coalesce((v_line ->> 'quantity')::integer, 0);
    if v_quantity < 1 or v_quantity > 20 then
      raise exception 'Quantité invalide' using errcode = '22023';
    end if;

    select * into v_product from public.products p where p.id = (v_line ->> 'product_id');
    if not found then
      raise exception 'Produit introuvable : %', v_line ->> 'product_id' using errcode = '22023';
    end if;
    if not v_product.allow_standard or v_product.stock = 'Rupture' then
      raise exception '% n''est pas disponible en taille standard', v_product.title using errcode = '22023';
    end if;

    v_snapshot := v_snapshot || jsonb_build_array(jsonb_build_object(
      'product_id', v_product.id,
      'title', v_product.title,
      'quantity', v_quantity,
      'unit_price', v_product.price
    ));
    v_total := v_total + v_product.price * v_quantity;
  end loop;

  -- auth.uid() : compte du client connecté (null pour un visiteur sans compte).
  insert into public.orders (user_id, customer_name, customer_phone, customer_email, customer_city, customer_address, items, total, notes)
  values ((select auth.uid()), v_name, v_phone, v_email, v_city, v_address, v_snapshot, v_total, public.clean_text(notes, 2000))
  returning reference into v_reference;

  return v_reference;
end;
$$;

create or replace function public.submit_quote(request jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name      text := public.clean_text(request ->> 'customer_name', 120);
  v_phone     text := public.clean_text(request ->> 'customer_phone', 30);
  v_source    text := coalesce(public.clean_text(request ->> 'source', 20), 'produit');
  v_product   public.products%rowtype;
  v_has_prod  boolean := false;
  v_width     numeric(7, 1);
  v_height    numeric(7, 1);
  v_depth     numeric(7, 1);
  v_reference text;
begin
  if v_name is null or char_length(v_name) < 2 then
    raise exception 'Nom complet requis' using errcode = '22023';
  end if;
  if v_phone is null or char_length(regexp_replace(v_phone, '\D', '', 'g')) < 8 then
    raise exception 'Numéro de téléphone invalide' using errcode = '22023';
  end if;
  if v_source not in ('produit', 'contact') then
    raise exception 'Origine de la demande invalide' using errcode = '22023';
  end if;

  if (select count(*) from public.quote_requests q
      where q.customer_phone = v_phone and q.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Trop de demandes récentes, merci de nous appeler' using errcode = '22023';
  end if;

  if public.clean_text(request ->> 'product_id', 120) is not null then
    select * into v_product from public.products p where p.id = (request ->> 'product_id');
    v_has_prod := found;
    if v_has_prod and not v_product.allow_custom then
      raise exception '% n''est pas proposé en sur-mesure', v_product.title using errcode = '22023';
    end if;
  end if;

  begin
    v_width  := nullif(request ->> 'width_cm', '')::numeric;
    v_height := nullif(request ->> 'height_cm', '')::numeric;
    v_depth  := nullif(request ->> 'depth_cm', '')::numeric;
  exception when others then
    raise exception 'Dimensions invalides' using errcode = '22023';
  end;

  if v_source = 'produit' and (v_width is null or v_height is null) then
    raise exception 'Largeur et hauteur requises' using errcode = '22023';
  end if;

  insert into public.quote_requests (
    user_id, source, product_id, product_title, product_category,
    width_cm, height_cm, depth_cm, material, budget, notes,
    customer_name, customer_phone, customer_city, customer_email
  )
  values (
    (select auth.uid()),
    v_source,
    case when v_has_prod then v_product.id end,
    case when v_has_prod then v_product.title end,
    case when v_has_prod then v_product.category else public.clean_text(request ->> 'product_category', 60) end,
    v_width, v_height, v_depth,
    public.clean_text(request ->> 'material', 80),
    public.clean_text(request ->> 'budget', 80),
    coalesce(public.clean_text(request ->> 'notes', 2000), ''),
    v_name, v_phone,
    public.clean_text(request ->> 'customer_city', 80),
    public.clean_text(request ->> 'customer_email', 160)
  )
  returning reference into v_reference;

  return v_reference;
end;
$$;

-- ---------------------------------------------------------------------
-- Espace client : un compte connecté lit ses propres commandes et devis.
-- Les tables restent fermées aux clients ; ces fonctions ne renvoient que
-- les lignes du compte (auth.uid()) et jamais les notes internes de l'atelier.
-- ---------------------------------------------------------------------
create or replace function public.my_orders()
returns table (
  id uuid, reference text,
  customer_name text, customer_phone text, customer_email text,
  customer_city text, customer_address text,
  items jsonb, total numeric, status text, notes text,
  created_at timestamptz, updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.reference,
         o.customer_name, o.customer_phone, o.customer_email,
         o.customer_city, o.customer_address,
         o.items, o.total, o.status, o.notes,
         o.created_at, o.updated_at
  from public.orders o
  where o.user_id = (select auth.uid())
  order by o.created_at desc
  limit 200;
$$;

create or replace function public.my_quotes()
returns table (
  id uuid, reference text, source text,
  product_id text, product_title text, product_category text,
  width_cm numeric, height_cm numeric, depth_cm numeric,
  material text, budget text, notes text,
  customer_name text, customer_phone text, customer_city text, customer_email text,
  quoted_price numeric, status text,
  created_at timestamptz, updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select q.id, q.reference, q.source,
         q.product_id, q.product_title, q.product_category,
         q.width_cm, q.height_cm, q.depth_cm,
         q.material, q.budget, q.notes,
         q.customer_name, q.customer_phone, q.customer_city, q.customer_email,
         q.quoted_price, q.status,
         q.created_at, q.updated_at
  from public.quote_requests q
  where q.user_id = (select auth.uid())
  order by q.created_at desc
  limit 200;
$$;

-- ---------------------------------------------------------------------
-- Photos des produits (Supabase Storage)
-- Bucket public « produits » : chacun peut afficher une photo par son lien,
-- seuls les administrateurs peuvent en envoyer, remplacer ou supprimer.
-- JPG, PNG ou WebP, 5 Mo maximum (l'admin réduit les photos avant l'envoi).
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('produits', 'produits', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "produits: lecture admin" on storage.objects;
create policy "produits: lecture admin"
  on storage.objects for select to authenticated
  using (bucket_id = 'produits' and (select public.is_admin()));

drop policy if exists "produits: envoi admin" on storage.objects;
create policy "produits: envoi admin"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'produits' and (select public.is_admin()));

drop policy if exists "produits: remplacement admin" on storage.objects;
create policy "produits: remplacement admin"
  on storage.objects for update to authenticated
  using (bucket_id = 'produits' and (select public.is_admin()))
  with check (bucket_id = 'produits' and (select public.is_admin()));

drop policy if exists "produits: suppression admin" on storage.objects;
create policy "produits: suppression admin"
  on storage.objects for delete to authenticated
  using (bucket_id = 'produits' and (select public.is_admin()));

-- ---------------------------------------------------------------------
-- Droits d'accès (en plus des policies RLS ci-dessus)
-- ---------------------------------------------------------------------
revoke all on public.products, public.orders, public.quote_requests, public.admin_users, public.site_settings from anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant update on public.site_settings to authenticated;
grant insert, update, delete on public.products to authenticated;
grant select, update, delete on public.orders, public.quote_requests to authenticated;
grant select on public.admin_users to authenticated;

revoke all on function public.place_order(jsonb, jsonb, text) from public;
revoke all on function public.submit_quote(jsonb) from public;
revoke all on function public.is_admin() from public;
revoke all on function public.my_orders() from public, anon;
revoke all on function public.my_quotes() from public, anon;
grant execute on function public.place_order(jsonb, jsonb, text) to anon, authenticated;
grant execute on function public.submit_quote(jsonb) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.my_orders() to authenticated;
grant execute on function public.my_quotes() to authenticated;

-- =====================================================================
-- Après ce script :
--   1. exécutez db/seed.sql pour importer les 45 réalisations de départ
--      (base qui a encore les produits démo : db/catalogue-reel.sql, puis
--      db/nouveaux-produits.sql ; base qui a déjà les 14 premières
--      réalisations : db/nouveaux-produits.sql seulement) ;
--   2. créez votre compte admin dans Authentication → Users → Add user
--      (cochez « Auto Confirm User »), puis exécutez la requête ci-dessous.
--      Un compte client créé sur le site n'est jamais admin : seuls les
--      comptes ajoutés à admin_users le sont.
--
--      insert into public.admin_users (user_id)
--      select id from auth.users where email = 'VOTRE-EMAIL@exemple.com'
--      on conflict do nothing;
--
--   3. photos : dans l'admin › Produits, « Envoyer les photos dans
--      Supabase » copie les photos du site dans le bucket « produits ».
--      Les nouvelles photos s'envoient depuis la fiche de chaque produit.
--   4. comptes clients sans e-mail de confirmation : Authentication →
--      Sign In / Providers → laissez « Allow new users to sign up » activé
--      et désactivez « Confirm email » (fournisseur Email).
-- =====================================================================
