-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.analytics_quotations (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  timestamp timestamp with time zone NOT NULL,
  user_email text NOT NULL,
  customer_name text NOT NULL,
  amount numeric,
  status text,
  action text,
  details text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  created_by uuid,
  CONSTRAINT analytics_quotations_pkey PRIMARY KEY (id),
  CONSTRAINT analytics_quotations_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);
CREATE TABLE public.audit_logs (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  user_id uuid NOT NULL,
  user_name text NOT NULL,
  user_role text NOT NULL,
  action_type text NOT NULL,
  component text NOT NULL,
  payload jsonb DEFAULT '{}'::jsonb,
  CONSTRAINT audit_logs_pkey PRIMARY KEY (id),
  CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.bnpl_branches (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name character varying NOT NULL UNIQUE,
  description text,
  location character varying,
  manager_name character varying,
  manager_phone character varying,
  manager_email character varying,
  is_active boolean DEFAULT true,
  created_at timestamp without time zone DEFAULT now(),
  updated_at timestamp without time zone DEFAULT now(),
  CONSTRAINT bnpl_branches_pkey PRIMARY KEY (id)
);
CREATE TABLE public.bnpl_customer_actions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL,
  action_type character varying NOT NULL,
  description text,
  due_date date,
  completed_date timestamp without time zone,
  status character varying DEFAULT 'PENDING'::character varying,
  assigned_to uuid,
  assigned_to_name character varying,
  created_by uuid,
  created_by_name character varying,
  created_at timestamp without time zone DEFAULT now(),
  updated_at timestamp without time zone DEFAULT now(),
  CONSTRAINT bnpl_customer_actions_pkey PRIMARY KEY (id),
  CONSTRAINT bnpl_customer_actions_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.bnpl_customers(id),
  CONSTRAINT bnpl_customer_actions_customer_id_fkey1 FOREIGN KEY (customer_id) REFERENCES public.bnpl_customers(id)
);
CREATE TABLE public.bnpl_customers (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name character varying NOT NULL UNIQUE,
  phone character varying,
  email character varying,
  sales_rep_id uuid,
  sales_rep_name character varying,
  credit_limit numeric DEFAULT 50000.00,
  current_balance numeric DEFAULT 0.00,
  total_debt numeric DEFAULT 0.00,
  total_credit numeric DEFAULT 0.00,
  risk_score integer DEFAULT 0,
  status character varying DEFAULT 'ACTIVE'::character varying,
  next_payment_due character varying DEFAULT 'من 15 الشهر'::character varying,
  notes text,
  created_at timestamp without time zone DEFAULT now(),
  updated_at timestamp without time zone DEFAULT now(),
  CONSTRAINT bnpl_customers_pkey PRIMARY KEY (id)
);
CREATE TABLE public.bnpl_documents (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  document_type character varying NOT NULL,
  name character varying NOT NULL,
  status character varying DEFAULT 'PENDING'::character varying,
  url text,
  file_size character varying,
  pages integer,
  required boolean DEFAULT true,
  signed_by character varying,
  signed_date timestamp without time zone,
  upload_date timestamp without time zone DEFAULT now(),
  created_at timestamp without time zone DEFAULT now(),
  updated_at timestamp without time zone DEFAULT now(),
  CONSTRAINT bnpl_documents_pkey PRIMARY KEY (id),
  CONSTRAINT bnpl_documents_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.bnpl_orders(id),
  CONSTRAINT bnpl_documents_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.bnpl_customers(id),
  CONSTRAINT bnpl_documents_order_id_fkey1 FOREIGN KEY (order_id) REFERENCES public.bnpl_orders(id),
  CONSTRAINT bnpl_documents_customer_id_fkey1 FOREIGN KEY (customer_id) REFERENCES public.bnpl_customers(id)
);
CREATE TABLE public.bnpl_orders (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  order_number character varying NOT NULL UNIQUE,
  customer_id uuid NOT NULL,
  customer_name character varying NOT NULL,
  branch_id uuid,
  sales_rep_id uuid,
  sales_rep_name character varying,
  total_amount numeric NOT NULL,
  paid_amount numeric DEFAULT 0.00,
  remaining_amount numeric,
  status character varying DEFAULT 'ACTIVE'::character varying,
  risk_score integer,
  start_date date NOT NULL,
  due_date date NOT NULL,
  notes text,
  created_at timestamp without time zone DEFAULT now(),
  updated_at timestamp without time zone DEFAULT now(),
  CONSTRAINT bnpl_orders_pkey PRIMARY KEY (id),
  CONSTRAINT bnpl_orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.bnpl_customers(id),
  CONSTRAINT bnpl_orders_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.bnpl_branches(id),
  CONSTRAINT bnpl_orders_customer_id_fkey1 FOREIGN KEY (customer_id) REFERENCES public.bnpl_customers(id)
);
CREATE TABLE public.bnpl_system_events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  action character varying NOT NULL,
  module character varying,
  severity character varying DEFAULT 'INFO'::character varying,
  user_id uuid,
  user_name character varying,
  details text,
  customer_id uuid,
  order_id uuid,
  metadata jsonb,
  created_at timestamp without time zone DEFAULT now(),
  CONSTRAINT bnpl_system_events_pkey PRIMARY KEY (id),
  CONSTRAINT bnpl_system_events_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.bnpl_customers(id),
  CONSTRAINT bnpl_system_events_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.bnpl_orders(id)
);
CREATE TABLE public.bnpl_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  amount numeric NOT NULL,
  reference_number character varying,
  transaction_date date NOT NULL,
  status character varying DEFAULT 'PAID'::character varying,
  notes text,
  created_by uuid,
  created_by_name character varying,
  created_at timestamp without time zone DEFAULT now(),
  updated_at timestamp without time zone DEFAULT now(),
  CONSTRAINT bnpl_transactions_pkey PRIMARY KEY (id),
  CONSTRAINT bnpl_transactions_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.bnpl_orders(id),
  CONSTRAINT bnpl_transactions_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.bnpl_customers(id),
  CONSTRAINT bnpl_transactions_order_id_fkey1 FOREIGN KEY (order_id) REFERENCES public.bnpl_orders(id),
  CONSTRAINT bnpl_transactions_customer_id_fkey1 FOREIGN KEY (customer_id) REFERENCES public.bnpl_customers(id)
);
CREATE TABLE public.calls_submit (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  user_id uuid NOT NULL,
  customer_id text NOT NULL,
  customer_name text NOT NULL,
  call_status text NOT NULL,
  call_duration_seconds integer,
  call_notes text,
  next_action text,
  requires_urgent_action boolean DEFAULT false,
  CONSTRAINT calls_submit_pkey PRIMARY KEY (id),
  CONSTRAINT calls_submit_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.cs_cart_admin_users (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  cs_cart_user_id text NOT NULL UNIQUE,
  email text UNIQUE,
  first_name text,
  last_name text,
  phone text,
  status text,
  created_at timestamp with time zone,
  last_login timestamp with time zone,
  user_type text,
  raw jsonb NOT NULL,
  profile_id uuid,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT cs_cart_admin_users_pkey PRIMARY KEY (id),
  CONSTRAINT cs_cart_admin_users_profile_id_fkey1 FOREIGN KEY (profile_id) REFERENCES auth.users(id),
  CONSTRAINT cs_cart_admin_users_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.cs_carts (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  cart_id text UNIQUE,
  user_id text,
  order_id text,
  total numeric,
  raw_payload jsonb,
  fetched_at timestamp with time zone DEFAULT now(),
  cs_cart_user_id uuid,
  CONSTRAINT cs_carts_pkey PRIMARY KEY (id),
  CONSTRAINT cs_carts_cs_cart_user_id_fkey FOREIGN KEY (cs_cart_user_id) REFERENCES public.cs_cart_admin_users(id)
);
CREATE TABLE public.cscart_customers (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  customer_id text,
  email text,
  username text,
  full_record jsonb,
  inserted_at timestamp with time zone DEFAULT now(),
  CONSTRAINT cscart_customers_pkey PRIMARY KEY (id)
);
CREATE TABLE public.cscart_orders (
  order_id text NOT NULL,
  issuer_id text,
  user_id text,
  is_parent_order boolean,
  parent_order_id text,
  company_id text,
  company text,
  timestamp timestamp with time zone,
  firstname text,
  lastname text,
  email text,
  phone text,
  status text,
  total numeric,
  issuer_name text,
  issuer_email text,
  status_name text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  cs_cart_user_id uuid,
  CONSTRAINT cscart_orders_pkey PRIMARY KEY (order_id),
  CONSTRAINT cscart_orders_company_id_fkey FOREIGN KEY (company_id) REFERENCES public.cscart_vendors_full(company_id),
  CONSTRAINT cscart_orders_cs_cart_user_id_fkey FOREIGN KEY (cs_cart_user_id) REFERENCES public.cs_cart_admin_users(id)
);
CREATE TABLE public.cscart_orders_audit (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  op text NOT NULL,
  changed_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  performed_by uuid,
  order_id text,
  old_row jsonb,
  new_row jsonb,
  CONSTRAINT cscart_orders_audit_pkey PRIMARY KEY (id)
);
CREATE TABLE public.cscart_products (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  product_id text,
  product_code text,
  product_name text,
  company_id text,
  price numeric,
  list_price numeric,
  raw_record jsonb,
  inserted_at timestamp with time zone DEFAULT now(),
  CONSTRAINT cscart_products_pkey PRIMARY KEY (id)
);
CREATE TABLE public.cscart_vendors_full (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  company_id text,
  company_name text,
  state_names text,
  full_record jsonb,
  inserted_at timestamp with time zone DEFAULT now(),
  CONSTRAINT cscart_vendors_full_pkey PRIMARY KEY (id)
);
CREATE TABLE public.customers_import (
  customerid text NOT NULL,
  customer_name text,
  district text,
  phone_number text,
  class text,
  city text,
  customer_location text,
  assignee text,
  call_assignee text,
  customer_email text,
  buildingtype text,
  companyaddress text,
  customer_type text,
  class_type text,
  CONSTRAINT customers_import_pkey PRIMARY KEY (customerid)
);
CREATE TABLE public.idle_order_comments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  order_id text NOT NULL,
  user_id uuid,
  user_name text NOT NULL,
  comment_text text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT idle_order_comments_pkey PRIMARY KEY (id),
  CONSTRAINT idle_order_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.location_tracking (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  user_id uuid NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  accuracy double precision,
  altitude double precision,
  heading double precision,
  speed double precision,
  role USER-DEFINED,
  CONSTRAINT location_tracking_pkey PRIMARY KEY (id),
  CONSTRAINT location_tracking_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  created_by uuid NOT NULL,
  created_by_name text DEFAULT 'Admin'::text,
  title text NOT NULL,
  message text NOT NULL,
  level text DEFAULT 'info'::text CHECK (level = ANY (ARRAY['info'::text, 'reminder'::text, 'urgent'::text, 'announcement'::text])),
  read_by ARRAY DEFAULT '{}'::uuid[],
  CONSTRAINT notifications_pkey PRIMARY KEY (id),
  CONSTRAINT notifications_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);
CREATE TABLE public.profiles (
  id uuid NOT NULL,
  full_name text,
  updated_at timestamp with time zone,
  role USER-DEFINED DEFAULT 'user'::user_role,
  email text,
  user_id text,
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id),
  CONSTRAINT profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.cs_cart_admin_users(cs_cart_user_id)
);
CREATE TABLE public.realtime_messages (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL,
  sender_id uuid NOT NULL,
  event text NOT NULL DEFAULT 'message_created'::text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT realtime_messages_pkey PRIMARY KEY (id),
  CONSTRAINT realtime_messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES auth.users(id)
);
CREATE TABLE public.targets (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  email text NOT NULL UNIQUE,
  target_visits integer,
  target_calls integer,
  target_reachability integer,
  target_gmv numeric,
  target_quotations integer,
  working_days integer,
  Name text,
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT targets_pkey PRIMARY KEY (id)
);
CREATE TABLE public.users (
  User text NOT NULL,
  Role text NOT NULL,
  Name text,
  user_id text,
  cs_cart_user_id uuid,
  CONSTRAINT users_pkey PRIMARY KEY (User),
  CONSTRAINT users_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.cs_cart_admin_users(cs_cart_user_id),
  CONSTRAINT users_cs_cart_user_id_fkey FOREIGN KEY (cs_cart_user_id) REFERENCES public.cs_cart_admin_users(id)
);
CREATE TABLE public.visits (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  user_id uuid NOT NULL,
  customer_id text NOT NULL,
  customer_name text NOT NULL,
  decision_maker_status text NOT NULL,
  interest_level text NOT NULL,
  next_action text NOT NULL,
  notes text,
  photo_url text,
  manager_phone_number text,
  rejection_reason text,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  requires_urgent_action boolean DEFAULT false,
  follow_up_scheduled timestamp with time zone,
  duration_seconds bigint,
  timestamp text NOT NULL,
  CONSTRAINT visits_pkey PRIMARY KEY (id),
  CONSTRAINT visits_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);