# Bloom

**Bloom is a personal workout coach that lives on her iPhone's Home Screen.** You pick how long you have and
what you want to train, and Bloom builds the session for you: warm-up, strength, conditioning and cool-down.
It shows an animation for every exercise, learns which moves she loves, and tracks her progress.

It's a *web app* (a PWA). You don't need the App Store or a Mac. You host it for free, add it to the Home
Screen from Safari, and from then on it opens full-screen like a real app and **works offline**.

## Features

- **Workouts built for you:** choose 15–75 minutes and the areas to train (Push, Pull, Legs, Core).
  Strength and HIIT can target different areas, for example strength = legs and HIIT = push.
- **Three-part sessions:** a cardio + mobility warm-up, 2–3 strength lifts with sets, reps, rest timers and
  weight logging, then AMRAP / EMOM / Tabata / interval conditioning, plus an optional cool-down stretch.
- **An animation for every exercise**, with the working muscles highlighted, and a front/back muscle map.
- **It learns her taste:** she rates exercises ("love", "like", "not for me"). Bloom favors her favorites and
  slips in moves she hasn't tried yet.
- **Dashboard:** streaks, progress, muscle balance, strength gains, affirmations and tips.
- **Private:** no account, no tracking, no server. Her data never leaves her phone.

## Run it on your Windows PC

You need [Python](https://www.python.org/downloads/) installed once (or run `winget install Python.Python.3.12`).

```powershell
cd path\to\bloom
python dev/serve.py
```

Then open **http://localhost:8642** in Chrome or Edge. Edits show up on refresh. The offline service worker
is turned off on `localhost` on purpose. To test offline mode locally, open http://localhost:8642/?sw=1.

> The phone can't use this local server: iPhone web apps need **HTTPS**. Put it online (next section) to try
> it on the phone.

## Put it on her iPhone (free, with GitHub Pages)

This is a one-time setup of about 15 minutes. After that, every change you save goes live automatically.

1. **Create a free GitHub account** at https://github.com/signup.
2. **Install GitHub Desktop** (https://desktop.github.com) and sign in. It's the easiest option on Windows.
3. In GitHub Desktop, choose **File → Add local repository…** and pick the `bloom` folder. When it says
   *"this directory does not appear to be a Git repository"*, click **create a repository** and then
   **Create repository**.
4. Click **Publish repository**. **Untick "Keep this code private"**, because free GitHub Pages needs a
   public repo. Only the app's code is public. Her workouts are never uploaded anywhere.
5. On github.com, open the repo, go to **Settings → Pages**, and under *Build and deployment → Source*
   choose **GitHub Actions**.
6. Open the **Actions** tab. The *Deploy Bloom to GitHub Pages* run turns green in 1–2 minutes. If it ran
   before step 5 and failed, click it and choose **Re-run all jobs**.
7. Your app is now live at **`https://<your-username>.github.io/bloom/`**. The repo name is the last part of
   the address.

<details>
<summary>Prefer the browser instead of GitHub Desktop?</summary>

Create a new **public** repo on github.com, click **uploading an existing file**, and drag in everything inside
the `bloom` folder. The web uploader can skip folders whose names start with a dot. So afterwards, check that
`.github/workflows/pages.yml` exists. If it doesn't, use **Add file → Create new file**, type
`.github/workflows/pages.yml` as the name, and paste in the file's contents. Then continue at step 5.
</details>

### Install it on her iPhone

1. Open the address above in **Safari**. It has to be Safari.
2. Tap **Share**. On iOS 26, first tap the **⋯** button next to the address bar, then **Share**.
3. Scroll down, tap **Add to Home Screen**, make sure **Open as Web App** is on, and tap **Add**.
4. From now on, open Bloom **from the Home Screen icon**. The first launch needs internet, and after that it
   works in airplane mode too.

> ⚠️ The Home Screen app and Safari keep **separate data**. If she tries Bloom in a Safari tab first, that
> history won't appear in the installed app. Install it first, then use only the icon.

### How updates reach her phone

1. You change something and click **Commit** then **Push origin** in GitHub Desktop.
2. GitHub rebuilds the site (about 1–2 minutes, visible in the **Actions** tab). The workflow runs
   `dev/stamp.mjs`, which gives the app a new version number.
3. The next time she opens Bloom (or returns to it after a while), it quietly downloads the new version and
   shows **"Update ready — tap to refresh"**. It never reloads by itself, so a workout in progress is safe.
   If she doesn't see the banner, she can close Bloom completely (swipe it away in the app switcher) and
   open it again.

## Her data and backups

- Everything (settings, history, ratings) is stored **only on her iPhone**, inside the installed app.
  GitHub, you, and any server never see it.
- **Deleting the Home Screen icon deletes her data.** The same happens if the address changes, for example
  when you rename the repo or switch hosts. In that case it becomes a new, empty app.
- **Back up regularly:** in Bloom, go to **Settings** and **export** a backup, then save it to Files or
  iCloud Drive, or AirDrop or email it to herself. **Import** the file to restore it on a new phone or after
  reinstalling. Always export before changing the address.

## Other free hosts

GitHub Pages is the recommended host because updates are automatic and it never expires. These hosts also
work:

| Host | How | Caveats |
|---|---|---|
| **Cloudflare** (Workers / Pages) | Free account. Connect the GitHub repo with build command `node dev/stamp.mjs --out _site` and output folder `_site`. Or upload a folder directly. | **Cloudflare Drop** works without an account, but the site **lasts 1 hour unless you claim it** (sign up). Drag-and-drop uploads allow at most 1,000 files. Cloudflare now suggests Workers for new static sites. |
| **Netlify** | Free account. Connect the repo with the same build settings, or drag a folder onto **Netlify Drop**. | Drops made without logging in are password-protected and **deleted quickly (within about an hour) unless claimed**. The free plan is credit-based. |

**Drag-and-drop uploads skip the automatic version stamp.** Before every upload, run
`node dev/stamp.mjs --out ..\bloom-site` and drag in the `bloom-site` folder it creates. This needs
[Node.js](https://nodejs.org), installed once with `winget install OpenJS.NodeJS.LTS`. If you skip it, her
phone may keep the old version.

## For developers

| Command | What it does |
|---|---|
| `python dev/serve.py` | Dev server on http://localhost:8642 (no caching, no service worker) |
| `node dev/stamp.mjs` | Writes the precache list + content-hash `VERSION` into `sw.js`. CI runs it on every deploy. |
| `node dev/stamp.mjs --check` | Fails if `sw.js` is out of date |
| `node dev/stamp.mjs --out DIR` | Also copies the deployable site (no `dev/`, `docs/`, `*.md`) to `DIR` |
| `node dev/make-icons.mjs` | Re-renders the app icons (pure Node, no image libraries) |

No build step, frameworks or dependencies: plain HTML, CSS and JavaScript modules. See
[`ARCHITECTURE.md`](ARCHITECTURE.md) for the full contract and [`docs/HEART_RATE.md`](docs/HEART_RATE.md) for
the phase-2 plan for heart rate from her watch.

### Project structure

| Path | What | Owner |
|---|---|---|
| `index.html`, `css/`, `js/app.js`, `js/ui.js`, `js/views/*` | App shell, design system, screens | App design |
| `js/store.js`, `js/engine/*`, `js/views/progress.js` | Storage, workout generator, taste profile, dashboard | Data & visuals |
| `js/data/*`, `js/anim/bodymap.js` | Exercises, muscles, tips, muscle map | Kinesiology |
| `js/anim/*` | Exercise animations | Lead + animators |
| `manifest.webmanifest`, `sw.js`, `js/pwa.js`, `icons/`, `dev/serve.py`, `dev/stamp.mjs`, `dev/make-icons.mjs`, `.github/workflows/` | Install, offline, icons, deploy | Release |
| `docs/` | Design notes (not deployed) | — |
