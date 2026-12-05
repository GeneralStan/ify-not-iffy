# Portfolio analytics

The live site at [ifynotiffy.com](https://www.ifynotiffy.com) sends product analytics to [PostHog](https://us.posthog.com) (US cloud, project 793626). Open [the project](https://us.posthog.com/project/793626) to see visitors, click heatmaps, session recordings, and where people drop off (scroll depth travels with `$pageleave`).

Analytics is built into the page only when `PUBLIC_POSTHOG_KEY` and `PUBLIC_POSTHOG_HOST` are set at build time. If either is missing, the tracker never loads. There is no fallback key in the source.

## What is tracked

- **`$pageview` and `$pageleave`**, including client-side address changes. Opening a case study in the home-page sheet updates the URL with the history API, so that counts as a pageview. Leaving the page (or replacing the address when the sheet closes) sends `$pageleave`, which includes scroll depth.
- **Autocapture** for clicks and similar interactions.
- **Heatmaps** of those clicks.
- **Session recordings**, with every form input masked (`maskAllInputs: true`).
- **`case_study_opened`**, with the case study `slug` (for example `leta-design-system`), when the sheet opens or a visitor lands on a case study address.
- **`case_study_closed`**, with `slug`, `time_open_ms`, and `scroll_depth_percent` (the furthest point reached in the sheet), when the sheet closes or the visitor switches to another study.

Person profiles are created only for identified users (`person_profiles: 'identified_only'`). This site does not identify visitors, so events stay anonymous.

The tracker loads after first paint (`requestIdleCallback`), so it should not delay the first screen or shift the layout. It does not honour Do Not Track: visitors on the live domain are counted.

## Where it does not run

The script only initialises when the hostname is `www.ifynotiffy.com` or `ifynotiffy.com`. Local development, `astro preview`, and the GitHub Pages preview at `generalstan.github.io` never send events. In a dev-server session only, `?ph_debug=1` can force a load so you can test without a production hostname.

## Configuration

Local builds read a gitignored `.env` in the repo root:

```
PUBLIC_POSTHOG_KEY=phc_…
PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

Production builds get the same values from GitHub Actions repository variables, passed through `.github/workflows/deploy.yml`. Update them with:

```sh
gh variable set PUBLIC_POSTHOG_KEY -R GeneralStan/ify-not-iffy
gh variable set PUBLIC_POSTHOG_HOST -R GeneralStan/ify-not-iffy
```

## How to turn it off

- **Immediately, for live traffic:** in PostHog, pause or disable the project, or turn off autocapture, heatmaps, and session replay under project settings. Existing recordings stay in PostHog.
- **Stop shipping the tracker:** clear or delete the `PUBLIC_POSTHOG_KEY` and `PUBLIC_POSTHOG_HOST` repository variables and redeploy. The built site will omit PostHog entirely. Removing `src/scripts/analytics.ts` and its import in `BaseLayout.astro` has the same effect.

The site service worker only caches same-origin files, so requests to `us.i.posthog.com` and `us-assets.i.posthog.com` are left alone. There is no Content-Security-Policy on the site that would block those hosts.

## PostHog project settings to check

Session replay runs only when it is also enabled in the project: [Record user sessions](https://us.posthog.com/settings/project-replay). Confirm heatmaps are allowed under project settings if the dashboard looks empty. Add `https://www.ifynotiffy.com` and `https://ifynotiffy.com` to the project's authorized / recorded domains if that list is in use, so the toolbar and recordings attach to the live site.
