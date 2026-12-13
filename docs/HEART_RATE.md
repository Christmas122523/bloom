# Heart rate from her watch: phase-2 design notes

Status: research and design only, nothing built yet (v1 scope says "don't build it"). Researched December 2026.
We don't know the watch brand yet, so this compares options per brand.

## TL;DR

1. **A Home Screen web app on iOS can't read Apple Health (HealthKit) and can't use Bluetooth.** So there is
   no live heart rate in the PWA.
2. **Recommended path for every brand: use Apple Health as the hub and an Apple Shortcut as the bridge.** The
   watch's own app syncs into Apple Health. A Bloom-triggered Shortcut reads the heart-rate samples for the
   workout window and copies them to the clipboard. Bloom pastes them into the workout history. This takes
   about 1 day of work and needs no Mac, no developer account and no server.
3. **Live heart rate on screen during the workout** needs a native app: a Capacitor wrapper plus a HealthKit
   or Bluetooth plugin. That requires a Mac (or a cloud Mac) and in practice the $99/yr Apple Developer
   Program. Only go this way if (2) isn't enough.

## What an iOS Home Screen web app can and can't do

| Capability | In Bloom (standalone PWA) | Notes |
|---|---|---|
| HealthKit / Apple Health | ❌ No | HealthKit is a native framework, and there is no web API for it. Apple only documents HealthKit access through app entitlements [1]. |
| Web Bluetooth (BLE heart-rate straps, watch "broadcast HR") | ❌ No | WebKit has closed Web Bluetooth requests as "not under consideration", and Google's Web Bluetooth lead noted in 2024 that WebKit remains opposed [2][3]. Third-party browsers like **Bluefy** implement it [4], but that means using Bloom *inside Bluefy*, not as her Home Screen app, and Bluefy keeps its own separate storage. |
| Screen Wake Lock (keep the screen on during a workout) | ✅ Yes, iOS 18.4+ | Safari supports it from 16.4. It was broken in Home Screen apps until **iOS 18.4**, which fixed it [5][6]. |
| Clipboard read (`navigator.clipboard.readText()`) | ✅ With a tap | It must be called from a user gesture, and iOS shows a small "Paste" confirmation. This is the transport we use. |
| Being opened by a URL from another app | ⚠️ Not reliably | A Shortcut's *Open URL* opens **Safari**, not the installed app. Home Screen apps also have **separate storage from Safari** [7]. So a "data in the URL fragment" import would land in Safari's copy of Bloom, not hers. Some people report that `webapp://` launches installed PWAs from Shortcuts but drops the path [8]. That is unofficial, so don't rely on it. |
| Opening a Shortcut from Bloom | ✅ Yes | `shortcuts://run-shortcut?name=…&input=text&text=…` is documented by Apple [9]. |

## Apple Watch: Shortcuts bridge (recommended, phase 2a)

**Why it works well:** with the Workout app running, Apple Watch measures heart rate *continuously* (roughly
every 5 seconds) and keeps going for 3 minutes after the workout ends. Outside a workout, readings are only
occasional [10][11]. So she should start a Workout on the watch, for example *Functional Strength Training*
or *HIIT*, when she starts in Bloom.

**Flow**

1. When the workout ends, the Bloom summary screen shows a **"Add heart rate ❤️"** button. Tapping it opens
   `shortcuts://run-shortcut?name=Bloom%20Heart%20Rate&input=text&text=<startISO>|<endISO>`.
2. The **"Bloom Heart Rate"** Shortcut (shared once via an iCloud link) runs these actions:
   - *Split Text* by `|`, then *Get Dates from Input*
   - *Find Health Samples* where **Type is Heart Rate**, Start Date is after `start` and before `end`,
     sorted by Start Date (no limit). Shortcuts can query heart rate samples by date range [12].
   - *Repeat with Each*, then *Get Details of Health Sample* (Start Date as Unix time, Value), then *Text*
     `t,bpm`
   - *Combine Text* with `;` and prefix `BLOOMHR1;<start>;`, then *Copy to Clipboard*, then *Show
     Notification* "Heart rate copied — switch back to Bloom".
3. Back in Bloom (on `visibilitychange`), she sees a **"Paste heart rate"** button. Tapping it calls
   `clipboard.readText()`. Bloom checks the `BLOOMHR1` header, then saves the samples on the history entry
   and shows avg/max, time in zones and a small chart.
4. Optional: a personal automation on **Apple Watch Workout → Ends** can run the same Shortcut without asking
   [13]. The Shortcut can't read the workout's own start time, because *Workout* isn't a sample type in
   *Find Health Samples* [12]. It would have to use "last N minutes", so the Bloom-triggered version is more
   precise.

**Data contract (proposal; this would change ARCHITECTURE.md):** add an optional `hr` field to the history
entry:
`hr?: { source: 'apple-health', avg, max, min, samples: [[secFromStart, bpm], …] }`. A 60-minute workout at
about 5 s per sample is about 720 samples, roughly 5 KB, which is fine for `localStorage`.

**Effort:** about 2 h to build and share the Shortcut, and 0.5–1 day for the Bloom import UI, parser and
chart.

## Native wrapper (phase 2b, only if live heart rate is a must)

- **How:** wrap the same web code with **Capacitor** and add a HealthKit plugin. Examples are
  `@capawesome-team/capacitor-health` (heart rate, workouts, sample records) or
  `@flomentumsolutions/capacitor-health-extended` (workouts with heart-rate data) [14][15]. For live
  heart rate from a broadcasting watch or strap, use a Capacitor BLE plugin with the standard Heart Rate
  service.
- **Needs:** **macOS + Xcode** to build and sign. Without a Mac, a cloud macOS runner such as GitHub Actions
  can build, but the setup is fiddly. A **free Apple ID** is very limited: apps expire **7 days** after
  install and must be rebuilt and reinstalled, with at most 3 apps per device [16]. Developers also report
  that free "Personal Team" profiles reject the HealthKit capability [17]. So budget for the **Apple
  Developer Program ($99/yr)**, which gives 1-year profiles and TestFlight [16].
- **Live Apple Watch heart rate on the phone** additionally needs a small **watchOS companion app** that runs
  an `HKWorkoutSession` and *mirrors* it to the iPhone (iOS 17+) [18].
- **Effort:** 3–5 days for "read heart rate after the workout" plus signing setup. Add 1–2 weeks for a watch
  companion with live heart rate. There is ongoing yearly cost and upkeep.

## Other brands

The common good news: Garmin, Google/Fitbit, Polar and WHOOP all write *some* heart rate into Apple Health,
so the **same Shortcut works** after she turns on the vendor's Apple Health sync. What differs is the
resolution.

| Brand | Into Apple Health? | Live BLE broadcast | Vendor API (for a later, richer import) |
|---|---|---|---|
| **Garmin** | Yes. Garmin Connect shares heart rate and workouts. Reports differ on activity detail (some say only high/low values per activity) [19][20]. | Yes, "Broadcast Heart Rate" (ANT+, and Bluetooth on newer models) [21] | The Connect Developer Program is business-only [22]. A **Personal API** token (Oct 2026, no approval step) returns activity **.FIT files with sample-by-sample heart rate**. It is pull-only, and browser/CORS support is unknown [23]. |
| **Fitbit / Pixel Watch** | **Yes, since Aug 2026.** The Google Health app (formerly Fitbit) syncs heart rate, sleep, steps and exercise to Apple Health [24]. | No | The legacy Fitbit Web API was **turned off on 2 Nov 2026**. Its successor, the Google Health API, uses restricted Google OAuth scopes. Testing mode allows up to 100 test users, but refresh tokens expire after 7 days [25][26]. |
| **Polar** | Yes, **workout heart rate only**. Continuous heart rate isn't synced [27]. | Yes (Polar straps; many watches can share heart rate) | AccessLink v3 (OAuth 2, self-serve) has exercise heart-rate samples, but exercises are only available for 30 days [28]. Needs a tiny backend to hold the client secret. |
| **WHOOP** | Heart rate only for workouts and sleep [29]. | Yes, "Heart Rate Broadcast" in Device Settings [30] | Developer API (OAuth 2) has workouts with summaries. Raw continuous samples aren't documented [31]. |

## Recommendation per watch

| Her watch | Do this | Effort |
|---|---|---|
| **Apple Watch** | Shortcuts bridge (phase 2a). She starts a Watch workout with each session. | ~1 day |
| **Garmin** | Turn on Garmin Connect → Apple Health, reuse the Shortcut, then check heart-rate density after one test workout. If it's too sparse, a Personal API + .FIT import through a small serverless proxy (e.g. a Cloudflare Worker) would give full samples. | 0.5 day, or +2–3 days for the API |
| **Fitbit / Pixel Watch** | Google Health app → Apple Health, then the same Shortcut. Skip the Google Health API (restricted scopes, 7-day tokens in testing). | ~1 day |
| **Polar** | Polar Flow → Apple Health (workout heart rate is exactly what we need), then the same Shortcut. | ~1 day |
| **WHOOP** | WHOOP → Apple Health, then the same Shortcut. Expect sparser data, so show avg/max rather than a detailed chart. | ~1 day |
| **Any brand, live heart rate on screen** | Native Capacitor app with BLE heart rate (needs a Mac or cloud Mac + Apple Developer Program). | 3–5 days + $99/yr |

## Sources

1. Apple, *Setting up HealthKit* — https://developer.apple.com/documentation/healthkit/setting-up-healthkit
2. WebKit Bug 101034 (Web Bluetooth) — https://bugs.webkit.org/show_bug.cgi?id=101034 · Bug 238049 — https://bugs.webkit.org/show_bug.cgi?id=238049
3. W3C public-web-bluetooth list, Sep 2024 — https://lists.w3.org/Archives/Public/public-web-bluetooth/2024Sep/0002.html
4. Bluefy – Web BLE Browser (App Store) — https://apps.apple.com/app/id1492822055
5. Safari 18.4 release notes ("Fixed Wake Lock API for Home Screen Web Apps") — https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes
6. WebKit Bug 254545 — https://bugs.webkit.org/show_bug.cgi?id=254545
7. WebKit Bug 181849, "Add to homescreen apps don't share storage with Safari" — https://bugs.webkit.org/show_bug.cgi?id=181849
8. Discourse Meta, "PWA launched via webapp:// always loads homepage" — https://meta.discourse.org/t/pwa-launched-via-webapp-always-loads-homepage-not-intended-path/375036
9. Apple, *Run a shortcut from a URL* — https://support.apple.com/guide/shortcuts/apd624386f42/ios
10. Apple, *Monitor your heart rate with Apple Watch* — https://support.apple.com/en-ie/HT204666
11. Macworld, Apple Watch heart-rate test (≈5 s during exercise) — https://www.macworld.com/article/3264004/how-accurately-does-the-apple-watch-measure-your-heart-rate-we-put-it-to-the-test.html
12. Matthew Cassinelli, *Export Heart Rate data* Shortcut — https://matthewcassinelli.com/shortcuts/export-heart-rate-data/ · MPU forum on workout types in Find Health Samples — https://talk.macpowerusers.com/t/struggling-to-extract-workout-data-from-watch-via-shortcuts/39152
13. Apple, *Event triggers in Shortcuts* (Apple Watch Workout) — https://support.apple.com/guide/shortcuts/apd932ff833f/ios
14. Capawesome, *Announcing the Capacitor Health plugin* — https://capawesome.io/blog/announcing-the-capacitor-health-plugin/
15. `@flomentumsolutions/capacitor-health-extended` — https://www.pkgstats.com/pkg:@flomentumsolutions/capacitor-health-extended
16. Apple, *Compare memberships* — https://developer.apple.com/support/compare-memberships/
17. Apple Developer Forums, HealthKit with free accounts — https://developer.apple.com/forums/thread/722522 · https://developer.apple.com/forums/thread/129806
18. WWDC23, *Build a multi-device workout app* — https://developer.apple.com/videos/play/wwdc2023/10023/
19. Notebookcheck, Garmin ↔ Apple Health — https://www.notebookcheck.net/Garmin-Fenix-8-and-others-to-receive-deeper-Apple-Health-integration.1040735.0.html
20. Lifestack, *Connect Garmin to Apple Health* — https://lifestack.ai/blog/connect-garmin-to-apple-health
21. Garmin manual, *Broadcasting Heart Rate Data* — https://www8.garmin.com/manuals/webhelp/GUID-D3621248-CC5B-4F04-B004-6F6FD9FDFEB0/EN-US/GUID-CC9D127C-E658-4856-93B2-678D82AE5EE3.html · DC Rainmaker — https://dcrainmaker.com/2020/04/garmin-wearable-broadcasting.html
22. Garmin Connect Developer Program overview — https://developer.garmin.com/gc-developer-program/overview
23. the5krunner, *Garmin personal API* (Oct 2026) — https://the5krunner.com/2026/10/22/garmin-personal-api/
24. MacRumors, *Fitbit Data Can Finally Sync to Apple Health* (3 Aug 2026) — https://www.macrumors.com/2026/08/03/fitbit-apple-health-syncing/
25. Google, *About the Google Health API* — https://developers.google.com/health/about
26. Google, *Set up Google Cloud and OAuth* — https://developers.google.com/health/setup
27. Polar, *Connecting Polar Flow with Apple Health* — https://support.polar.com/en/support/connecting_polar_flow_with_apple_health
28. Polar AccessLink API v3 — https://polar.com/accesslink-api · Open Wearables guide — https://openwearables.io/docs/providers/polar-api-integration
29. WHOOP community, Apple Health integration — https://www.community.whoop.com/t/issue-with-apple-health-integration-data-not-syncing/7615 · DC Rainmaker — https://dcrainmaker.com/2022/02/whoops-health-integration.html
30. Strava support, *WHOOP and Strava* (HR broadcast) — https://support.strava.com/hc/en-us/articles/360061592911
31. WHOOP Developer Platform — https://developer.whoop.com/docs/introduction · Terra, WHOOP API limitations 2026 — https://tryterra.co/blog/whoop-api-data-access-permissions-limitations-2026
