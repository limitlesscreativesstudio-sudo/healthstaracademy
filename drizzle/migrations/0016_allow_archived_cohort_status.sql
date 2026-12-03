ALTER TABLE public.cohorts DROP CONSTRAINT IF EXISTS cohorts_status_check;
ALTER TABLE public.cohorts ADD CONSTRAINT cohorts_status_check CHECK (status IN ('open','closed','full','archived'));