# Assay

A sustainability audit tool: paste a website URL and Assay runs a real,
multi-step pipeline to measure that site's actual environmental footprint,
then generates a prioritized, specific fix roadmap.

This is a hackathon MVP. Every number shown to the user comes from a real
calculation or real API response — nothing is faked, mocked, or hardcoded.
If a step fails, the app shows a clear error instead of silently falling
back to fake data.

## How it works

1. **Validate input** — the submitted string is checked and normalized into a URL.
2. **Measure real performance data** — [Google PageSpeed Insights](https://developers.google.com/speed/docs/insights/v5/get-started)
   runs a real Lighthouse audit against the URL and returns total page byte
   weight plus a list of concrete optimization opportunities (unused JS,
   unoptimized images, render-blocking resources, etc.), each with a real
   byte-savings figure.
3. **Check green hosting** — the [Green Web Foundation](https://www.thegreenwebfoundation.org/)
   Green Web Check API reports whether the site's host is verified as running
   on green energy.
4. **Calculate CO2 emissions** — [`@tgwf/co2`](https://developers.thegreenwebfoundation.org/co2js/),
   the Green Web Foundation's peer-reviewed carbon estimation library, applies
   the **Sustainable Web Design (SWD) model** to the measured byte weight and
   green-hosting status to produce real grams of CO2e per page visit.
5. **Benchmark comparison** — the measured page weight is compared against a
   static reference average (2 MB), expressed as a percentage heavier/lighter
   than a typical page. This reference figure is illustrative, not live data.
6. **AI synthesis** — Gemini (`gemini-2.5-flash-lite`, Google AI Studio API)
   is given all of the real data collected above and asked to rank the
   optimization opportunities by actual impact, write specific plain-language
   recommendations referencing the real byte-savings numbers, and summarize
   the site's footprint. The model is instructed to only reference the real
   numbers provided — it does not invent statistics.
7. **Return the report** — raw metrics, green hosting info, the CO2 number,
   benchmark comparison, and the AI-generated summary and recommendations are
   returned together and rendered on the results page.

## Tech stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- Next.js API routes (single pipeline route: `app/api/audit/route.ts`)
- `@tgwf/co2` for the real carbon math
- Google Gemini API (`gemini-2.5-flash-lite`) for the AI synthesis step

## Running locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the example env file and fill in your own keys:

   ```bash
   cp .env.example .env.local
   ```

   - **`GOOGLE_PAGESPEED_API_KEY`** — free from
     [Google Cloud Console](https://console.cloud.google.com/): create a
     project, enable the "PageSpeed Insights API", then create an API key
     under APIs & Services → Credentials.
   - **`GEMINI_API_KEY`** — free from [Google AI Studio](https://aistudio.google.com/apikey).

   `.env.local` is gitignored and never committed. Never paste real keys into
   `.env.example` or any other tracked file.

3. Run the dev server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Notes

- A PageSpeed Insights scan can take 10–30 seconds; the UI shows a loading
  state that accounts for this.
- Invalid URLs, PageSpeed failures (site down, blocking bots, etc.), and
  green-hosting-check failures are each handled with a distinct,
  human-readable error rather than a raw stack trace or fake fallback data.
- Deployment target: Vercel. Set `GOOGLE_PAGESPEED_API_KEY` and
  `GEMINI_API_KEY` as environment variables in the Vercel project
  settings — do not commit them.
