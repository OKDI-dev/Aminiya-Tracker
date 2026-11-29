-- Hausa versions of a promise's title and description.
-- Both are optional: the public site shows the Hausa when it exists and the
-- English otherwise, so promises without a translation still display.

ALTER TABLE public.political_promises
  ADD COLUMN IF NOT EXISTS title_ha text,
  ADD COLUMN IF NOT EXISTS description_ha text;

ALTER TABLE public.political_promises
  DROP CONSTRAINT IF EXISTS political_promises_title_ha_length;

ALTER TABLE public.political_promises
  ADD CONSTRAINT political_promises_title_ha_length
  CHECK (title_ha IS NULL OR char_length(title_ha) BETWEEN 2 AND 200);

ALTER TABLE public.political_promises
  DROP CONSTRAINT IF EXISTS political_promises_description_ha_length;

ALTER TABLE public.political_promises
  ADD CONSTRAINT political_promises_description_ha_length
  CHECK (description_ha IS NULL OR char_length(description_ha) <= 10000);

-- Hausa titles for the promises published so far. Matched on the exact
-- English title and never overwriting a Hausa title staff have entered.
-- Staff can correct any of them on the promise's admin page.
UPDATE public.political_promises AS p
SET title_ha = t.title_ha
FROM (VALUES
  ('Governance', 'Shugabanci'),
  ('Security & Environmental Sustainability', 'Tsaro da dorewar muhalli'),
  ('Technology & Digital Inclusion', 'Fasaha da shigar da kowa cikin tsarin dijital'),
  ('Commerce, Trade & Tourism', 'Kasuwanci, ciniki da yawon buɗe ido'),
  ('Agriculture & Rural Transformation', 'Noma da sauya rayuwar karkara'),
  ('People & Human Capital Development', 'Jama''a da raya ƙarfin ɗan Adam'),
  ('Manufacturing & Industrialisation', 'Ƙere-ƙere da bunƙasa masana''antu'),
  ('Infrastructure & Essential Services', 'Kayan more rayuwa da muhimman ayyuka')
) AS t(title, title_ha)
WHERE p.title = t.title
  AND p.title_ha IS NULL;
