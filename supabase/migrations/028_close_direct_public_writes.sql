-- Public submissions go through the app's API routes, which validate input,
-- apply rate limits and write with the service role. Nothing in the browser
-- writes to these directly, so the public (anon) key must not be able to
-- either: otherwise anyone can bypass those checks by calling PostgREST.

-- 1. Election incidents: remove the direct-insert policy added in 017.
DROP POLICY IF EXISTS "Public can submit election incidents"
ON public.election_incidents;

REVOKE INSERT ON TABLE public.election_incidents FROM anon, authenticated;

-- 2. The submission rate limiter is only called from the server. Calling it
--    with the anon key lets anyone grow the limits table with junk rows.
DO $$
DECLARE
  fn regprocedure;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'consume_incident_submission_limit'
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn);
  END LOOP;
END
$$;
