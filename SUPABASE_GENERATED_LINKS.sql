-- Create generated_links table for secure video sharing
DROP TABLE IF EXISTS public.generated_links CASCADE;
CREATE TABLE IF NOT EXISTS public.generated_links (
    id BIGSERIAL PRIMARY KEY,
    token uuid DEFAULT gen_random_uuid() NOT NULL,
    content_id BIGINT REFERENCES public.content(id) ON DELETE CASCADE,
    quick_media_id BIGINT REFERENCES public.quick_media(id) ON DELETE CASCADE,
    created_by uuid REFERENCES auth.users(id) NOT NULL,
    device_id TEXT, -- Null initially, set on first access
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    UNIQUE(token),
    CONSTRAINT check_content_or_quick_media CHECK (
        (content_id IS NOT NULL AND quick_media_id IS NULL) OR
        (content_id IS NULL AND quick_media_id IS NOT NULL)
    )
);

-- Enable RLS
ALTER TABLE public.generated_links ENABLE ROW LEVEL SECURITY;

-- Policies

-- 1. Admins and Sub-admins can insert (create links)
DROP POLICY IF EXISTS "Admins/Sub-admins can create generated links" ON public.generated_links;
CREATE POLICY "Admins/Sub-admins can create generated links" ON public.generated_links
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'sub_admin')
        )
    );

-- 2. Admins/Sub-admins can view their own created links (or all)
DROP POLICY IF EXISTS "Admins/Sub-admins can view generated links" ON public.generated_links;
CREATE POLICY "Admins/Sub-admins can view generated links" ON public.generated_links
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'sub_admin')
        )
    );

-- 3. Admins/Sub-admins can delete generated links
DROP POLICY IF EXISTS "Admins/Sub-admins can delete generated links" ON public.generated_links;
CREATE POLICY "Admins/Sub-admins can delete generated links" ON public.generated_links
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'sub_admin')
        )
    );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_generated_links_token ON public.generated_links(token);
CREATE INDEX IF NOT EXISTS idx_generated_links_content_id ON public.generated_links(content_id);
CREATE INDEX IF NOT EXISTS idx_generated_links_quick_media_id ON public.generated_links(quick_media_id);
CREATE INDEX IF NOT EXISTS idx_generated_links_expires_at ON public.generated_links(expires_at);

-- Database Function to Validate and Lock Link (Write/Stateful)
DROP FUNCTION IF EXISTS validate_and_lock_link(uuid, text);

CREATE OR REPLACE FUNCTION validate_and_lock_link(
    token_input uuid,
    device_id_input text
)
RETURNS TABLE (
    is_valid boolean,
    error_message text,
    content_id bigint,
    quick_media_id bigint,  -- Added output field
    video_link text,
    video_name text,
    video_file_name text,
    audio_file_name text,
    videopresent text,
    audiopresent text,
    speaker_name text,
    video_date date,
    guruhari_present text,
    guruhari_goshi text,
    goshi_location text,
    place_location text,
    created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    link_record RECORD;
BEGIN
    -- Find the link
    SELECT * INTO link_record
    FROM public.generated_links
    WHERE token = token_input;

    -- 1. Check if link exists
    IF link_record IS NULL THEN
        RETURN QUERY SELECT false, 'Invalid link', NULL::bigint, NULL::bigint, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::date, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz;
        RETURN;
    END IF;

    -- 2. Check if expired
    IF link_record.expires_at < now() THEN
        RETURN QUERY SELECT false, 'Link has expired', NULL::bigint, NULL::bigint, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::date, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz;
        RETURN;
    END IF;

    -- 3. Check Device Lock
    IF link_record.device_id IS NOT NULL THEN
        -- If lock exists, must match input
        IF link_record.device_id != device_id_input THEN
            RETURN QUERY SELECT false, 'Link is locked to another device', NULL::bigint, NULL::bigint, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::date, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz;
            RETURN;
        END IF;
    ELSE
        -- If no lock, SET the lock (First access)
        UPDATE public.generated_links
        SET device_id = device_id_input
        WHERE id = link_record.id;
    END IF;

    -- 4. Success - Return content details
    -- Logic: Check if it's content or quick_media
    IF link_record.content_id IS NOT NULL THEN
        -- Return Content details
        RETURN QUERY 
        SELECT 
            true, 
            NULL::text, 
            link_record.content_id,
            NULL::bigint, -- quick_media_id is null
            c.video_link::text,
            c.video_name::text,
            c.video_file_name::text,
            c.audio_file_name::text,
            c.videopresent::text,
            c.audiopresent::text,
            c.speaker_name::text,
            c.video_date,
            c.guruhari_present::text,
            c.guruhari_goshi::text,
            c.goshi_location::text,
            c.place_location::text,
            c.created_at
        FROM public.content c
        WHERE c.id = link_record.content_id;
    ELSE
        -- Return Quick Media details
        -- Map quick_media fields to logical equivalents
        RETURN QUERY 
        SELECT 
            true, 
            NULL::text, 
            NULL::bigint, -- content_id is null
            link_record.quick_media_id,
            NULL::text, -- no external link for quick_media usually
            q.media_name::text, -- maps to video_name
            q.video_file_name::text,
            q.audio_file_name::text,
            q.videopresent::text,
            q.audiopresent::text,
            NULL::text, -- no speaker_name
            q.created_at::date, -- use created_at as video_date fallback
            NULL::text, -- no guruhari_present
            NULL::text, -- no guruhari_goshi
            NULL::text, -- no goshi_location
            NULL::text, -- no place_location
            q.created_at
        FROM public.quick_media q
        WHERE q.id = link_record.quick_media_id;
    END IF;

END;
$$;

-- Database Function to Validate Access (Read-Only)
-- No changes needed here usually, but if needed, we can update it too.
-- Actually the logic is just checking link validity, which is same regardless of type.
-- So current implementation is fine.
CREATE OR REPLACE FUNCTION validate_link_access(
    token_input uuid,
    device_id_input text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    link_record RECORD;
BEGIN
    SELECT * INTO link_record
    FROM public.generated_links
    WHERE token = token_input;

    IF link_record IS NULL THEN
        RETURN false;
    END IF;

    IF link_record.expires_at < now() THEN
        RETURN false;
    END IF;

    IF link_record.device_id IS DISTINCT FROM device_id_input THEN
        RETURN false;
    END IF;

    RETURN true;
END;
$$;
