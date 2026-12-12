-- Uploaded documents are immutable in storage.
-- createDocument checks a file's first bytes (magic number) before creating its row. With an
-- UPDATE policy on storage.objects a member could overwrite (upsert) the object after that check
-- and replace a verified PDF with arbitrary content. The app only ever inserts new objects
-- (upsert: false) and deletes them; it never updates one, so the policy is dropped and storage
-- RLS now denies every update/upsert in the documents bucket.
drop policy if exists "members update documents" on storage.objects;
