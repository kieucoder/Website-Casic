-- Migration: Enforce COMPLETED status lock and immutable status history logs in PostgreSQL
-- Applied to Supabase project iwmoplzrzuvedmkwkajo

CREATE TABLE IF NOT EXISTS public.request_status_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL CHECK (entity_type IN ('room_booking', 'consulting_request', 'contact_request', 'service_request')),
  entity_id text NOT NULL,
  entity_code text,
  room_booking_id uuid REFERENCES public.room_bookings(id) ON DELETE SET NULL,
  consulting_request_id uuid REFERENCES public.consulting_requests(id) ON DELETE SET NULL,
  previous_status text NOT NULL,
  new_status text NOT NULL,
  action_type text NOT NULL DEFAULT 'status_change' CHECK (action_type IN ('status_change', 'complete', 'reopen')),
  reason text NOT NULL DEFAULT '',
  actor_name text NOT NULL,
  actor_role text NOT NULL DEFAULT 'Admin',
  actor_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_request_status_logs_entity ON public.request_status_logs(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_request_status_logs_booking ON public.request_status_logs(room_booking_id);
CREATE INDEX IF NOT EXISTS idx_request_status_logs_consulting ON public.request_status_logs(consulting_request_id);
CREATE INDEX IF NOT EXISTS idx_request_status_logs_actor ON public.request_status_logs(actor_profile_id);

ALTER TABLE public.room_bookings
  ADD COLUMN IF NOT EXISTS completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS reopen_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_reopen_reason text,
  ADD COLUMN IF NOT EXISTS last_reopen_by text,
  ADD COLUMN IF NOT EXISTS last_reopen_at timestamptz;

ALTER TABLE public.consulting_requests
  ADD COLUMN IF NOT EXISTS completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS reopen_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_reopen_reason text,
  ADD COLUMN IF NOT EXISTS last_reopen_by text,
  ADD COLUMN IF NOT EXISTS last_reopen_at timestamptz;

CREATE OR REPLACE FUNCTION public.prevent_immutable_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'Không được phép chỉnh sửa hoặc xóa lịch sử xử lý đã ghi nhận (%).', TG_TABLE_NAME
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_request_status_logs_mutation ON public.request_status_logs;
CREATE TRIGGER trg_prevent_request_status_logs_mutation
  BEFORE UPDATE OR DELETE ON public.request_status_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_immutable_log_mutation();

DROP TRIGGER IF EXISTS trg_prevent_audit_logs_mutation ON public.audit_logs;
CREATE TRIGGER trg_prevent_audit_logs_mutation
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_immutable_log_mutation();

CREATE OR REPLACE FUNCTION public.enforce_completed_status_lock()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF lower(coalesce(OLD.status, '')) = 'completed'
     AND lower(coalesce(NEW.status, '')) IS DISTINCT FROM 'completed' THEN
    IF coalesce(NEW.reopen_count, 0) <= coalesce(OLD.reopen_count, 0)
       OR length(trim(coalesce(NEW.last_reopen_reason, ''))) < 5
       OR length(trim(coalesce(NEW.last_reopen_by, ''))) < 2 THEN
      RAISE EXCEPTION 'Yêu cầu đã ở trạng thái HOÀN THÀNH và đã bị khóa. Chỉ quản trị viên có thẩm quyền mới được Mở lại yêu cầu và phải nhập lý do điều chỉnh (tối thiểu 5 ký tự).'
        USING ERRCODE = '42501';
    END IF;
    NEW.last_reopen_at := coalesce(NEW.last_reopen_at, now());
  END IF;

  IF lower(coalesce(NEW.status, '')) = 'completed'
     AND lower(coalesce(OLD.status, '')) IS DISTINCT FROM 'completed' THEN
    NEW.completed_at := now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_room_bookings_completed_lock ON public.room_bookings;
CREATE TRIGGER trg_room_bookings_completed_lock
  BEFORE UPDATE ON public.room_bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_completed_status_lock();

DROP TRIGGER IF EXISTS trg_consulting_requests_completed_lock ON public.consulting_requests;
CREATE TRIGGER trg_consulting_requests_completed_lock
  BEFORE UPDATE ON public.consulting_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_completed_status_lock();

ALTER TABLE public.room_bookings DROP CONSTRAINT IF EXISTS room_bookings_status_check;
ALTER TABLE public.room_bookings
  ADD CONSTRAINT room_bookings_status_check
  CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed', 'rejected', 'canceled', 'cancelled', 'archived'));

ALTER TABLE public.consulting_requests DROP CONSTRAINT IF EXISTS consulting_requests_status_check;
ALTER TABLE public.consulting_requests
  ADD CONSTRAINT consulting_requests_status_check
  CHECK (status IN ('pending', 'confirmed', 'in_progress', 'proposed', 'completed', 'rejected', 'canceled', 'cancelled', 'archived'));

ALTER TABLE public.request_status_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "request_status_logs_select_all" ON public.request_status_logs;
CREATE POLICY "request_status_logs_select_all"
  ON public.request_status_logs
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "request_status_logs_insert_all" ON public.request_status_logs;
CREATE POLICY "request_status_logs_insert_all"
  ON public.request_status_logs
  FOR INSERT
  WITH CHECK (length(trim(coalesce(actor_name, ''))) >= 2);
