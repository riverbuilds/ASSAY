# ASSAY

Paste in a website URL and Assay tells you what that site is actually costing the planet — not a guess, a real measurement.

It runs a real pipeline: pulls actual performance data, checks if the site's host runs on renewable energy, calculates real carbon emissions using a peer-reviewed model, and then hands you a ranked list of fixes that would actually move the needle — not generic "optimize your images" advice.

This is a hackathon build, so keep that in mind. But every number on the results page is real. Nothing here is faked, mocked, or hardcoded — if a step fails, you'll see a clear error instead of the app quietly making something up.

## How it actually works

1. **Clean up the input.** Whatever URL you paste gets validated and normalized.
2. **Measure the real thing.** [Google PageSpeed Insights](https://developers.google.com/speed/docs/insights/v5/get-started) runs an actual Lighthouse audit on the site and hands back total page weight plus a list of concrete problems — unused JavaScript, unoptimized images, render-blocking resources — each with a real byte-savings number attached.
3. **Check if the hosting is green.** The [Green Web Foundation](https://www.thegreenwebfoundation.org/) has a public database of which hosts run on renewable energy. We check the site against it.
4. **Do the actual carbon math.** [`@tgwf/co2`](https://developers.thegreenwebfoundation.org/co2js/) is a real, peer-reviewed library from the Green Web Foundation that implements the **Sustainable Web Design model**. We feed it the byte weight and green-hosting status and get back real grams of CO2 per visit.
5. **Compare it to something.** A raw number doesn't mean much on its own, so we compare the page weight against a typical webpage (2 MB, a commonly cited average) and show it as a percentage heavier or lighter. Worth being upfront: this reference figure is a static benchmark, not a live dataset.
6. **Let AI make sense of it.** Gemini (`gemini-2.5-flash-lite`) takes everything collected above and does the part a human would otherwise have to do manually — ranks the opportunities by actual impact and writes specific recommendations that reference the real numbers, not boilerplate advice. It's told explicitly to only work with the real data it's given, not invent anything.
7. **Show the report.** Everything comes together on one results page: the CO2 number, the green-hosting badge, the benchmark comparison, and the AI's prioritized fix list.

## Built with

- Next.js (App Router) + TypeScript
- Tailwind CSS
- A single pipeline route: `app/api/audit/route.ts`
- `@tgwf/co2` for the real carbon calculations
- Gemini API for the synthesis step

## Running it yourself

**1. Install dependencies**
```bash
npm install
```

**2. Set up your own API keys**
```bash
cp .env.example .env.local
```
Then fill in:
- **`GOOGLE_PAGESPEED_API_KEY`** — free from [Google Cloud Console](https://console.cloud.google.com/). Create a project, enable the "PageSpeed Insights API," then grab a key under APIs & Services → Credentials.
- **`GEMINI_API_KEY`** — free from [Google AI Studio](https://aistudio.google.com/apikey).

`.env.local` is gitignored and never gets committed — don't paste real keys anywhere else, including `.env.example`.

**3. Run it**
```bash
npm run dev
```
Then open [http://localhost:3000](http://localhost:3000).

## A few things worth knowing

- PageSpeed scans aren't instant — expect 10 to 30 seconds. The loading state accounts for this, so it's not broken, just working.
- Bad URLs, sites that block the scanner, or a green-hosting check that fails all get their own clear, specific error message — never a raw crash, and never fake data pretending to be real.
- Meant to run on Vercel. Set both API keys as environment variables in your Vercel project settings — never commit them.
