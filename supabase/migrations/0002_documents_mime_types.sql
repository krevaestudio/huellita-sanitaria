-- Restrict the documents bucket to the file types the upload form accepts.
update storage.buckets
set allowed_mime_types = array[
  'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'
]
where id = 'documents';
