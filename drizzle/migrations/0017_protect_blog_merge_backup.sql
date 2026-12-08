ALTER TABLE public.blog_merge_backup_20261207 ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.blog_merge_backup_20261207 TO service_role;
CREATE POLICY "Trusted backend maintains blog backup" ON public.blog_merge_backup_20261207 FOR ALL TO service_role USING (true) WITH CHECK (true);