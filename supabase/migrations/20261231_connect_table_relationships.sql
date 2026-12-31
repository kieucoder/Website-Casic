-- Connect all 19 CASIC Supabase tables into a unified relational ERD with proper FKs & indexes
-- Applied to Supabase project iwmoplzrzuvedmkwkajo as connect_casic_table_relationships

ALTER TABLE public.media_library
  ADD COLUMN IF NOT EXISTS uploaded_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_media_library_uploaded_by_profile_id ON public.media_library(uploaded_by_profile_id);

ALTER TABLE public.casic_media_files
  ADD COLUMN IF NOT EXISTS media_library_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS uploaded_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_casic_media_files_media_library_id ON public.casic_media_files(media_library_id);
CREATE INDEX IF NOT EXISTS idx_casic_media_files_uploaded_by_profile_id ON public.casic_media_files(uploaded_by_profile_id);

ALTER TABLE public.facilities
  ADD COLUMN IF NOT EXISTS image_media_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_facilities_image_media_id ON public.facilities(image_media_id);

ALTER TABLE public.rooms
  ADD COLUMN IF NOT EXISTS image_media_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_rooms_image_media_id ON public.rooms(image_media_id);

ALTER TABLE public.partners
  ADD COLUMN IF NOT EXISTS logo_media_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS created_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_partners_logo_media_id ON public.partners(logo_media_id);
CREATE INDEX IF NOT EXISTS idx_partners_created_by_profile_id ON public.partners(created_by_profile_id);

ALTER TABLE public.news
  ADD COLUMN IF NOT EXISTS author_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cover_media_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_news_author_profile_id ON public.news(author_profile_id);
CREATE INDEX IF NOT EXISTS idx_news_cover_media_id ON public.news(cover_media_id);

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS facility_id uuid REFERENCES public.facilities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS created_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cover_media_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_events_facility_id ON public.events(facility_id);
CREATE INDEX IF NOT EXISTS idx_events_created_by_profile_id ON public.events(created_by_profile_id);
CREATE INDEX IF NOT EXISTS idx_events_cover_media_id ON public.events(cover_media_id);

ALTER TABLE public.consulting_requests
  ADD COLUMN IF NOT EXISTS facility_id uuid REFERENCES public.facilities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assigned_expert_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_consulting_requests_facility_id ON public.consulting_requests(facility_id);
CREATE INDEX IF NOT EXISTS idx_consulting_requests_assigned_expert_id ON public.consulting_requests(assigned_expert_id);

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS created_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS recipient_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS booking_id uuid REFERENCES public.room_bookings(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS consulting_request_id uuid REFERENCES public.consulting_requests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS image_media_id uuid REFERENCES public.media_library(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_created_by_profile_id ON public.notifications(created_by_profile_id);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_profile_id ON public.notifications(recipient_profile_id);
CREATE INDEX IF NOT EXISTS idx_notifications_event_id ON public.notifications(event_id);
CREATE INDEX IF NOT EXISTS idx_notifications_booking_id ON public.notifications(booking_id);
CREATE INDEX IF NOT EXISTS idx_notifications_consulting_request_id ON public.notifications(consulting_request_id);
CREATE INDEX IF NOT EXISTS idx_notifications_image_media_id ON public.notifications(image_media_id);

ALTER TABLE public.audit_logs
  ADD COLUMN IF NOT EXISTS actor_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_profile_id ON public.audit_logs(actor_profile_id);

ALTER TABLE public.system_settings
  ADD COLUMN IF NOT EXISTS updated_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_system_settings_updated_by_profile_id ON public.system_settings(updated_by_profile_id);

ALTER TABLE public.casic_site_state
  ADD COLUMN IF NOT EXISTS updated_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_casic_site_state_updated_by_profile_id ON public.casic_site_state(updated_by_profile_id);
