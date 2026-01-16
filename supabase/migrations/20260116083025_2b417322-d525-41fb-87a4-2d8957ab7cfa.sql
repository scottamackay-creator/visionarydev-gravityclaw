-- Create storage bucket for generated audio
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'generated-audio',
  'generated-audio',
  true,
  52428800, -- 50MB
  ARRAY['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg']
)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload to their own folder
CREATE POLICY "Users can upload their own audio"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'generated-audio' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow public read access for generated audio
CREATE POLICY "Public read access for generated audio"
ON storage.objects FOR SELECT
USING (bucket_id = 'generated-audio');

-- Allow users to delete their own audio
CREATE POLICY "Users can delete their own audio"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'generated-audio' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);