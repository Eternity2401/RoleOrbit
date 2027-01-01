# RoleOrbit

[RoleOrbit on Render](https://roleorbit.onrender.com/) · [Explore the recruiter demo](https://eternity2401.github.io/RoleOrbit/#demo) · [Guest-only mirror](https://eternity2401.github.io/RoleOrbit/)

An interactive job-search workspace. Open Quick JD, search Python, save a role, then edit the application stage. Reset demo restores the sample workspace. All examples are fictional. Changes stay in session storage in the current browser tab. Do not enter sensitive information in the demo.

## Run locally

Serve the docs folder with Python 3 using `python -m http.server 8080 -d docs`. Open http://localhost:8080/#demo in a modern browser. The demo has no cloud dependencies. The interface includes an application pipeline, follow-ups, filtering, coding links, résumé tools, outreach drafts and light/dark themes.

## Current deployment

Render builds the dedicated account site with npm ci --ignore-scripts && sh build.sh. It uses PROJECT_URL and PUBLISHABLE_KEY. Email registration requires confirmation. Google remains disabled pending OAuth setup. No signed-in data is written to the public repository. The GitHub Pages mirror is a separate guest-only build.

GitHub Actions runs .github/workflows/public-feed.yml at 08:00, 14:00, 18:00 and 22:00 IST. It uses GitHub’s temporary workflow token to commit only results.json to main. Manual dispatch supports all sources or one provider. The application reads this public file when no managed feed has been published. Dashboard samples remain independent. No public visitors can trigger the workflow. The scheduler is best effort. The scan covers a limited employer list, and the date is discovery time. A count of zero does not confirm that an employer is not hiring.

## Account deployment

The public demo starts with account sign-in disabled. Use a separate production origin for real accounts. Do not enable password collection on GitHub Pages. Deploy docs on a dedicated HTTPS host with a strict content security policy. Use a fresh Supabase project, run schema.sql once, and test row isolation with two distinct accounts. Profiles and applications use RLS and revision checks. Files use owner-specific paths in a private bucket.

Install @supabase/supabase-js v2 and esbuild. Bundle its browser SDK as docs/supabase.js using the build script. Set only the project URL and publishable key in docs/config.js. Enable email confirmation, configure production SMTP, set the site URL and allowed redirects, then configure Google OAuth in Supabase. Use the callback URL shown in the provider dashboard. Store the Google secret exclusively there. Switch google to true after validation. Never publish privileged keys or sessions.

## Discovery

Node 22+ runs `node scan.mjs --dry` locally against 15 Greenhouse, Ashby and Lever boards. Output goes to ignored review.json. The filters surface possible matches, not verified eligibility. Check the original employer listing for deadlines, pay, location and work authorization. Partial failures produce nonzero exit status. Recheck provider terms before redistribution.

An alternative Supabase-only workflow template in automation/discover.yml is disabled by default. To switch backends, disable the public workflow first and install the alternative in .github/workflows, then configure repository Actions secrets SUPABASE_URL and SUPABASE_SECRET_KEY for the new project only. Restrict workflow edits and set DISCOVERY_ENABLED=true after testing. Scheduled UTC slots correspond to 08:00, 14:00, 18:00 and 22:00 IST. Manual runs can select one provider. The worker uses one concurrency group, timeouts and a transient retry. A failed source is recorded independently. Feed entries age out after 30 days without a refresh. The latest 120 audit runs are retained. GitHub scheduling is best effort. No independent recovery scheduler, AI API or Telegram ingestion is active.

## Optional Chrome extension

Source only. The extension uses a reserved invalid origin until configured. Set the dedicated deployment origin in extension/background.js and extension/manifest.json, set extension to true in the web config, then load the folder unpacked for development. Only use with your own accounts and permitted portals. Review permissions and test isolation before rollout.

## Testing

Run python pack.py then python test.py with Python Playwright and Chromium installed. Set CHROMIUM_PATH if needed. Tests exercise the guest path. Cloud auth, file policies and the extension require separate live acceptance tests. Embedded DM Sans and Playfair Display fonts retain their license notices. Third-party names and marks belong to their owners.
