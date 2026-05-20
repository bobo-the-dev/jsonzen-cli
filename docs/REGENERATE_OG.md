# Regenerate `docs/og.png`

The 1200×630 social card at `docs/og.png` is rendered by the same
`next/og` template that powers every tool card on
[jsonzen.dev](https://jsonzen.dev). Recipe:

1. Clone the (private) JSONZen web monorepo containing
   `apps/web/src/components/seo/OgImageTemplate.tsx`.
2. Add a throwaway route at `apps/web/src/app/og-export-tmp/route.ts`:

   ```ts
   import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from '@/components/seo/OgImageTemplate';

   export const runtime = 'edge';
   export const size = OG_SIZE;
   export const contentType = OG_CONTENT_TYPE;

   export function GET(): Response {
     return renderOgCard({
       eyebrow: 'CLI',
       heading: 'jsonzen',
       subheading:
         'JSON tools in your terminal. Format, validate, diff, query, convert — without leaving the shell.',
     });
   }
   ```

3. `pnpm --filter web dev`, then in another shell:

   ```bash
   curl -sS http://localhost:3000/og-export-tmp -o docs/og.png
   ```

4. Delete the throwaway route. Do not commit it.

5. Optional: optimize with `oxipng docs/og.png`.

> The directory name must not start with `_` — Next.js treats those as
> private folders and won't route to them.
