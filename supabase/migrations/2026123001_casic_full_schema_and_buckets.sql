-- CASIC.VN — Reproducible Supabase PostgreSQL Schema & 7 Storage Buckets
-- Project: casic-website (iwmoplzrzuvedmkwkajo, ap-southeast-1)
-- Applied via Supabase MCP migration: casic_full_schema_and_buckets
-- Tables: roles, profiles, news_categories, news, notifications, events,
--   event_days, event_activities, event_registrations, facilities, rooms,
--   room_bookings, consulting_requests, partners, media_library,
--   system_settings, audit_logs, casic_site_state, casic_media_files
-- Buckets: casic-news, casic-events, casic-partners, casic-banners,
--   casic-facilities, casic-media, casic-documents

-- Run via `supabase db push` or Supabase SQL Editor to recreate schema from scratch.
create extension if not exists pgcrypto;
