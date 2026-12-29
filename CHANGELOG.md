# Changelog

The version shows in Settings → About and in "Report a problem", so a report
can be matched to what was live. The number lives in `package.json`; update it
on the branch, before merging.

## 1.12.1 — 30 December 2026

- **"Thinking about a clear January?"** Check-in asks from 31 December to
  7 January. "Take a look" opens Challenges with January picked in the list,
  not yet added; it shows until January is added, a drinking day in January is
  logged, or "Not now". The update note and backup reminder wait behind it.

## 1.12.0 — 30 December 2026

- **Challenges is only challenges.** The milestone badges under Clear weekends
  and Clear weeks are gone: the page shows what's under way and Your record.
  The milestones challenges earn are on Milestones and All milestones, as before.
- **A clear month can be chosen after it starts,** while every day of it logged
  so far is clear. Logging a clear January 1 first used to rule out January.
- **"Your December and 2026 in review are ready."** In the first week of January
  Check-in's note offers the year's review too, unless the year holds only December.
- **Counted from the first logged day.** "Days logged" in Reports and Trends no
  longer counts days before tracking began ("116 of 116", not "116 of 365").
- **Ready for the new year.** On 1 January:
  - Trends' streak cards said "Best 0 · 2027" beside a streak still running.
    A streak now counts in every year it ran in, at the length it had reached
    by the end of that year, so 2026 keeps its best too when a streak runs on.
  - The line on Check-in for a milestone dated in December opened Milestones on
    an empty 2027; it now opens on the milestone's own year.
  - "1 fewer clear day than the same time last year" showed before today was
    logged; the comparison now runs to yesterday until it is.
  - Until Monday 4 January, Trends → Week by week says when 2027's first week
    starts, and weeks met shows a dash rather than "0 / 0" (Reports too).
  - Dates from earlier years show the year on All milestones and in the
    Challenges record ("Reached Nov 8, 2026").

## 1.11.0 — 29 December 2026

- **Share Clear Tracker, first in Settings.** One tap opens the device's
  share sheet with a short line and the app's address; where there's no
  share sheet, the link is copied. Nothing logged goes with it, and the row
  says so. It's only in Settings: no everyday screen asks.
- **Show a code**, under it: the address as a QR code for someone beside you,
  with Copy link. Always dark on white, so any camera can read it.
- **Links have a preview.** A link sent to someone now shows a picture, the
  name and a line about the app (`public/share.png`, not cached offline).
- English, German and French; the German and French are for the reviewers to
  check.

## 1.10.2 — 29 December 2026

- **A nudge names the app once.** The words ("How was today?") are now the
  notification's title; it was "Clear Tracker", which the iPhone also adds
  by itself.

## 1.10.1 — 10 December 2026

- **Reports → Week by week lists each week.** One line a week, worded as on
  Trends ("Week of Nov 16: 3 of 5 clear days, partial"), so a different
  intention every week reads as easily as one. The summary ("Met in 3 of 4
  weeks.") stays above; the "Aiming for …, then … from …" sentence is gone.
  A year lists one line for each intention instead ("5 clear days a week:
  met in 26 of 48 weeks"), fewest first; a year of one intention just says
  "Aiming for 5 clear days a week" under the summary.
- **This week counts too.** It used to wait until Sunday ended. Now it's
  listed as "so far" and counted once its intention is met, never as missed.
  Saved PDFs say the same.

## 1.10.0 — 9 December 2026

**Nudges: a daily notification, free and with no account.**

- **Settings → Reminder → Daily nudge.** "Turn on nudges" asks to allow
  notifications (only after the tap), then nudges come every day at 18:00
  until changed: the time, the words (three discreet lines, none mentioning
  drinking: "How was today?", "A moment to check in.", "Time for your
  check-in."), and **Skip days already checked in** (on by default). **Stop
  nudges** deletes the server's entry. The phone's own reminder steps fold
  away below ("Or use your phone's own reminders"), open where nudges can't
  work.
- **Settings regrouped:** Appearance and sound, Language and region,
  Milestones, Savings estimate, Reminder, Keeping your data (this device +
  backups), Erase. Fewer one-card sections.
- **Nudge time picker** saves when it closes, not on every turn of the
  wheel, so the iPhone picker no longer closes mid-change.
- **Sent by Float** (bitScribbles' server, 0.5.0+) as a Web Push. The server
  keeps a push address, the time and the time zone; the words stay on the
  device, in Cache Storage (`ct-nudge`, never in a backup), and the service
  worker (`public/nudge-sw.js`, imported by the generated `sw.js`) writes
  the notification. Tapping it opens Check-in.
- **Kept going quietly:** on opening (and coming back, at most every half
  hour) the app renews the push address, time zone, today's skip and the
  words in the current language; each nudge that arrives reports the
  phone's time zone, so a traveller's nudges follow the local clock.
  Checking in today moves today's nudge to tomorrow (with skip on) and
  clears one still showing; un-logging today brings it back.
- **iPhone and iPad:** only in the Home Screen app; a Safari tab says so and
  links to how to add it. Notifications blocked: the card says where to
  allow them. Erase all data stops nudges too.
- **Privacy:** Help has a Nudges article (what the server keeps, what skip
  tells it, half-hour expiry, two-month cleanup) and the Privacy article and
  privacy pages (all three languages) say what changes when nudges are on.
  The security policy allows `https://sync.bitscribbles.com`.
- Help opens a second topic linked from inside Help (it opened only the
  first before).

## 1.9.0 — 9 December 2026

**New in this update, and backups every two weeks.**

- **"Clear Tracker was updated to 1.9.0."** After an update with something
  to say, Check-in shows a small note once, with its first line and "See
  what's new" or "Got it". One note at a time: the backup reminder waits
  until the next visit. A quiet fix with nothing to say shows nothing.
- **What's new** (`/whats-new`, linked under the version in About): recent
  releases in plain words, newest first, in all three languages. The lines
  live in `src/data/whatsNew.ts` and the language files; add an entry for
  each release people would notice.
- A new install starts as having seen everything; a device that had the
  app before hears about the newest release only. Which version was last
  seen stays on the device (not in backups).
- **Backup reminder every two weeks** (was 30 days), and after two weeks of
  records when there's never been a backup. "Later" still waits a week.
  Onboarding and Help say "every two weeks".
- Help (Installing) says where to find what's new.
- `checks/whats_new.py`; unit tests for which release to tell about.

## 1.8.1 — 9 December 2026

**Challenges keep a record.**

- **Your record**, at the bottom of Challenges: every weekend, week and
  month taken on, once it's over, marked Clear, Not this time, or Not all
  logged. One folded line for each kind ("Clear weekends · 6 of 9 clear"),
  opening to every one, newest first. Nothing is shown for a kind never
  taken on.
- A chosen month that's over and settled (earned or ended) moves from "A
  clear month" into the record, so it can no longer be removed by mistake
  (removing an earned month used to take its milestone away). A month with
  days still to log stays where it is.
- Milestones: a little room between "Up next" and its first card.
- The hairline along the top of the Clear weekends card could vanish on
  iPhone: the Milestones | Challenges switch (and Trends | Reports) ended
  half a pixel down. Its line height is now a whole number of pixels, as are
  the challenge cards' titles, so the cards sit on whole pixels.
- Help says where the record is (all three languages).
- `checks/challenge_record.py`; unit tests for the record.

## 1.8.0 — 9 December 2026

**Reports save as a real PDF, as in Fudge Drops.**

- **"Save as PDF"** on a month or year in review makes the PDF on the
  device; nothing is sent anywhere. On a phone it opens the share sheet (save
  to Files, print, send); on a computer it goes to Downloads. If the PDF
  can't be made, the browser's print dialog opens as before.
- It holds what's chosen under "What to include", in the app's wording,
  with one legend with counts. Letter paper in Canada and the US, A4
  elsewhere, from the region in Settings. A discreet file name:
  `review-2026-11.pdf`, `review-2025.pdf`.
- **In the app's own fonts** (Inter, and Space Grotesk for the title and
  big numbers), cut down to the letters used: a month is about 17 KB. They
  are cached for offline use; without them it uses Helvetica.
- Help and the hint under the button say what happens on each device (all
  three languages); the old print-preview steps are gone.
- New components pdf-lib and @pdf-lib/fontkit (MIT), loaded only when a
  report is opened. fontkit's package lacks its licence file, so it's added
  by hand in `licences/` and picked up by the licences list.
- `checks/report_pdf.py`: the download, its name, fonts and paper size, and
  the share sheet on a phone.

## 1.7.0 — 8 December 2026

**The studio's layout, as in Dangerous Goods and Soundings.**

- **Settings is the gear** at the top right of every page head, with About
  beside it (Settings | About as before). **Help is the ?** next to it. Both
  stay with the head as the page scrolls, and neither prints.
- **Resources is now Support** (German keeps "Hilfsangebote"; French
  "Soutien", for the reviewer to confirm) and has its own tab, with a heart,
  where Settings was. Help no longer pairs with it (Help | Resources is
  gone); Settings' Help and Resources links are gone, as both are always in
  reach.
- **"Saved on this iPhone"** (or iPad, Mac, PC…) in a thin line above the
  tabs, following the device in Settings. Float's sync status will go there.
- New addresses `/help` and `/support`; the old `/settings/help` and
  `/settings/resources` still work, keeping `?topic=` and `#section`.
- Wording that said where Help and Resources are now says the new places.
- **Privacy statement:** names Proton Mail for support email (all three
  languages, dated 8 December 2026).
- `checks/layout.py`: tabs in three languages, the head's Help and Settings
  on every page, the status line, old addresses, print.

## 1.6.1 — 8 December 2026

**Polish, and every challenge counted.**

- **Challenges:** every clear weekend and clear week earned is now a
  milestone of its own ("3 clear weekends"), dated the Sunday that completed
  it. Before, only the tiers counted (1, 5, 15, 40 weekends; 1, 3, 10, 25
  weeks). Counts earned before this update arrive as already shown, so they
  don't all appear on Check-in at once; tiers not yet shown still show.
- **Check-in:** the Intention card moved above the month, so the weekday
  letters now stop under the head together with the month line.
- **Report:** "October 2026 in review" is now the size of Check-in's month
  line (17 instead of 20), no longer larger than the page title. Printed, it
  stays 20.
- **Card corners** 14px (were 10px), the brand guide's 14–20px.
- **Backups:** the file is `backup-<date>.json`, without the app's name, and
  shares as "Backup". It no longer carries "logged at" times: a drinking day
  logged on the day itself says so (`same_day`), which is all the "decided
  on the day" milestones need; intentions are listed oldest first; the
  backup's date has no time. Backups from 1.6.0 and earlier still restore.

## 1.6.0 — 14 November 2026

**How-to clips for installing on iPhone.** Under the written install steps,
in onboarding and in Help → Installing, "Show me how · 26 s video" opens a
short clip of the same steps, drawn from Hugh's own screen recordings: the
Safari clip for Safari 27 and later on iPhone, the Chrome clip for Chrome on
iPhone. Beside the written steps, never instead of them.

- Closed until tapped (Hugh's choice over playing by itself), so the step
  looks as before and only people who want help download it (about 0.5 MB).
  "Hide the video" closes it.
- Muted, looping, inline, with a still frame first; with reduced motion it
  stays still, with play controls. A label for screen readers says the
  steps; the written steps stay the full version.
- Downloaded whole and played from memory, so it doesn't depend on how the
  server answers the byte-range requests iPhone Safari makes for streamed
  video. Not stored for offline use; offline, a short note says the steps
  above say the same.
- Only in a browser tab (not in the installed app), and in English for now:
  German and French keep the written steps until the reviewers confirm
  Apple's labels. iPad, Safari 26 and other paths keep the written steps.
- New check: `checks/clips.py`.

## 1.5.0 — 14 November 2026

**Text follows the phone's text size.** On iPhone and iPad, Clear Tracker
now follows Settings → Accessibility → Display & Text Size → Larger Text, in
Safari and in the Home Screen app, up to twice the usual size (the size the
studio's phone standard is tested at). At the usual size nothing moves:
every screen was compared pixel by pixel with 1.4.3, in English at 390 and
320 px and in German. Android's font size already applied; a computer
browser's own font size setting now applies too.

- Every text size is written against the phone's base size (`--t` in
  `base.css`): 1/17 of Safari's `-apple-system-body` on iPhone and iPad,
  1/16 of the browser's base size elsewhere; Mac Safari is left out.
- So large text still fits: Check-in's month arrows stay beside the month
  and Today moves to its own line; the report's three figures stack; the
  labels beside bars and week rows widen with the text; long addresses wrap.
- Numbers in the calendar cells and week tiles stop growing at 135%, and
  milestone badges at 150%, so they keep clear of the marks; the tab bar's
  labels stop at 120%, as iOS's own tab bars barely grow.
- Settings' app address wraps instead of scrolling sideways.
- Help → Accessibility says where the setting is.
- New check: `checks/larger_text.py`; `snapshots.py` takes `SNAP_TEXT`.

## 1.4.3 — 14 November 2026

The iPhone install steps match what people see now (from Hugh's screen
recordings on iOS 27.2.1):

- **Safari's steps follow the Safari version.** From Safari 27 the page menu
  is **≡ at the left of the address bar** (the bottom-right button now opens
  the tabs), then Share, **View More** and Add to Home Screen; Safari 26
  keeps ⋯. Read from Safari's "Version/" token, since the iOS version in its
  user agent is frozen. Every version still says "If Share is already in the
  toolbar, tap it there".
- **Chrome on iPhone:** Share is in the address bar (at its left, and the
  bar can be at the top or the bottom), then View More, then Add to Home
  Screen in the second group, below Print.
- Both end with: keep **Open as Web App** on, then tap Add. Help's "Other
  devices" line says the same.
- German and French describe the "View More" step without quoting Apple's
  label until the reviewers confirm it from their phones.

## 1.4.2 — 13 November 2026

The studio's new phone standard ("Designing for phones — the bitScribbles
way", brand guide, 12 November 2026), applied:

- **Everything you tap is at least 44 × 44.** The text tabs and period
  choices (from 1.4.1), the ‹ › arrows, ✕ and back, Today, Later, the
  switches, the slider, Back up now, How logging works and the other
  stand-alone links, the programme links on Resources, the report's
  "Choose what's included" and its ticks, Settings' theme and Copy link
  buttons, the fields and the Add button. Most grow into the space around
  them, so the screens look the same; the day-of-week rows on Trends are
  now 44px apart (they were 22px, under the 24px minimum). The week tiles
  stay 40 × 40, with space between them.
- **Zoomed in to 200%, nothing runs off the side:** Check-in's month line
  and stat cards, the tabs, and Challenges' month and Add wrap instead.
- **Every field has a visible label:** "Search help" on Help and "Month to
  add" on Challenges were only for screen readers.
- **Small grey text is Ink at 65%** on light backgrounds (the studio's
  colour rule); dark mode is unchanged.
- **Erase all data has its own place at the bottom of Settings,** away from
  Back up and Restore.
- The line under the chosen tab or period sits under the word, not the
  wider tap area (a border again in Windows high contrast).
- `checks/phone_standard.py`; the checks README lists the standard's
  by-hand checks for each release.

## 1.4.1 — 11 November 2026

- **Section headings stop under the page head as they pass.** Scrolling
  Trends from "2026 at a glance" into "Month by month · 2026", the new
  heading takes the old one's place just under the head; the same for
  Reports' sections, Milestones, All milestones, Settings, About and
  Resources. On Check-in the month line (‹ November 2026 › Today) stops
  under the title, where the page is long enough to scroll that far. The
  hairline moves under whichever heading is showing; earlier headings wait
  underneath, transparent, so screen readers still find them. Links to a
  section land with its heading in that place. (Hugh's request.)
- **Tabs and period choices are text** with a line under the one shown, as
  in D.Goods: Trends | Reports and the other pairs, the year choice on
  Trends and Milestones, and Month / Year on Reports. Slimmer, so the head
  takes less of the screen. (Hugh: "if we're short on space".)

## 1.4.0 — 11 November 2026

- **Page titles and tabs stay in view.** On every screen with a title, the
  title and its tabs (Trends | Reports, Milestones | Challenges, Settings |
  About, Help | Resources) stay at the top while the page scrolls, with a
  hairline once something passes underneath. Trends and Milestones keep
  their year pills there too, and Reports its Month / Year choice and the
  ‹ October 2026 in review › arrows. Check-in keeps its "Check-in" title;
  All milestones and Intention keep their back and ✕ buttons. Nothing moves
  before scrolling, except that Milestones' opening line now sits under the
  year pills. Links to a section (#savings, #drink, Help topics) land below
  the head. Not sticky when printing or on a short landscape screen.
  `PageHead` component; `checks/sticky_heads.py`.

## 1.3.9 — 4 November 2026

- **About's Contribute link goes to the Take part page**
  (bitscribbles.com/takepart.html), which now holds bitScribbles'
  Contribute section; it used to point at the Up next page
  (`upnext.html#contribute`, which forwards there). Wording unchanged.

## 1.3.8 — 3 November 2026

- **About: "Contribute" replaces "Buy me a coffee".** The support line now
  links to the Contribute section of bitScribbles' Up next page
  (bitscribbles.com/upnext.html#contribute), where one-time and yearly
  contributions are taken by Stripe. It says plainly that contributing is
  optional and unlocks nothing; in German and French it notes the page is
  in English. Still a plain link on About only: nothing loads from
  elsewhere unless it's tapped, and nothing about payments is in the app.

## 1.3.7 — 26 October 2026

- **bitScribbles Studio Ltd.** Clear Tracker now belongs to bitScribbles
  Studio Ltd., incorporated in British Columbia on 26 October 2026
  (BC1613702). The LICENSE and README name the company; About adds
  "© 2026 bitScribbles Studio Ltd." under Credits, and "bitScribbles" in
  "Made by bitScribbles" links to bitscribbles.com. The privacy statement
  (English, German and French) gains a short "Who's responsible" section
  naming the company — which German readers expect („Verantwortlich") — and
  a new date. Nothing about data changes.

## 1.3.6 — 25 October 2026

- **About's storage line on iPhone, iPad and Mac Safari.** Installed there,
  it said "– Persistent storage not granted", which looked like a warning.
  Since Safari 17, Safari answers "not granted" even for installed apps
  (WebKit bug 271401), and its seven-day rule doesn't apply to them. It now
  reads "✓ Kept by the Home Screen app (Safari doesn't offer persistent
  storage, and doesn't need to here)" — or "the Dock app" on a Mac. Browser
  tabs, and Chrome and Edge, keep the plain answer. Noticed by Hugh.

## 1.3.5 — 20 October 2026

- **Week milestones count a week as soon as it's met** (Hugh's call), like
  Trends' streak and Check-in already did: week streaks, first week met,
  beyond your intention and back on track. Each is dated the day the week
  got there, so the date doesn't move when the week ends. Changing that day
  back the same evening takes it back, as the record no longer shows it.
- **Changing the intention twice** no longer lets an earlier "from next
  Monday" choice take over after a newer "right away" one: the newest
  choice replaces anything still scheduled.
- **Restore refuses odd files** before doing any work: unknown versions,
  other encryption settings, too few or far too many rounds, wrongly sized
  salt or IV, impossible dates (30 February), days logged ahead, and
  intentions that don't start on a Monday.
- **Sounds about 90% smaller:** the four tones are now MP3, with their
  silent tails trimmed — about 115 KB instead of 1.25 MB, so the first
  download roughly halves. They sound and start the same.

## 1.3.4 — 20 October 2026

- **Clear month challenge: this month only before any of it is logged.** The
  month list offered the current month even with days already logged, so a
  month could be taken on after the fact. Now, as with weekends and weeks,
  this month can be chosen only while none of its days is logged; otherwise
  the list starts with next month (`monthOptions` in `challenges.ts`). The
  month challenge's description says so. Noticed by Hugh.

## 1.3.3 — 20 October 2026

- **Week by week**: the weekly chart (Trends) and its report section are
  renamed from "Weeks by intention", and each tile now shows clear days
  against that week's intention — "5/6" — so how close a week came is
  visible without tapping it. Colours are unchanged; weeks before the
  first intention show the count alone. The key under the chart and Help
  explain it. English, German („Woche für Woche“) and French (« Semaine par
  semaine »).

## 1.3.2 — 19 October 2026

- **Open-source credits in full.** About → Credits now names what the app is
  built with (React, React Router, Dexie, Workbox), the fonts and the sounds,
  and links to **licenses.txt**: every open-source component that ships, with
  its full licence text and Dexie's notice. It's written by every build from
  the code actually in it (`licences.ts`), so it can't fall behind, and it
  works offline. `checks/licences.py` compares it with the built files.
- **Sounds credited correctly.** The Clear chime and the A lot hum are from
  Mixkit (free licence, no credit required); the other two are made from
  them. About said they were made for Clear Tracker. The README and
  `src/assets/sounds/README.md` say they aren't covered by the MIT licence.

## 1.3.1 — 19 October 2026

- **Singular and plural counts fixed**: « 0 jour sans alcool sur 3 » (French
  uses the singular for 0 and 1) on the Check-in intention card, the weeks
  chart, days logged, milestone progress and more; and in English and German
  for 1 ("Aiming for 1 clear day a week", "Clear day streak: 1 day",
  "1 day/week", „Vorhaben: 1 alkoholfreier Tag“).
- `src/i18n/README.md` records the decision on "Clear" in other languages
  (the name stays English; each language uses its own words for the day;
  the welcome card and Help say what Clear means), and that any number
  before a noun needs singular and plural forms.
- The French glossary notes the reviewer's positive review.

## 1.3.0 — 19 October 2026

- **French**, addressing people as « vous », including Help and the privacy
  statement. A device set to French gets it straight away; anyone can choose
  it in Settings → Language. With Canada as the region it uses Quebec's
  words where they differ (« fin de semaine », « courriel », « signets »)
  and Canadian formats (« 12 $ »); elsewhere, France's (« 12 € »).
- **France** as a country: 15 (SAMU), the 3114 national suicide prevention
  line, Alcool Info Service and Alcooliques anonymes, Alcool Info Service's
  site and local help finder, and its « repères de consommation » (10 g),
  checked 17 October 2026. A device on Paris time starts on France.
- Canadian links open their French versions for French readers (Boire moins,
  c'est mieux; the CCSA's standard-drink poster).
- `src/i18n/glossary-fr.md` records the key terms, for review.
- **Language and region on the welcome screen**, under the device line and
  in the same way: what the app guessed, with "Not right? Change" to pick
  another language, country and province. The separate "Where are you?"
  step is gone, so setup is one step shorter. A French-language phone on
  Toronto time now starts on Quebec (Quebec reports Toronto's time zone).
- **Reports: month-by-month trends**, as an option under "Choose what's
  included" (left out until ticked): clear days each month, and estimated
  drinks a week each month, over the 12 months ending with the report (a
  year report: its own months). Each has a chart with the values written on
  it, so it prints, and the last 3 and 6 months against the same before
  (clear days as a share of logged days, so months with gaps compare fairly).
- Report sections in a new order: the days, by day of week, clear days
  month by month, drinks, drinks month by month, then weeks by intention,
  savings, challenges and milestones.
- **iPhone install steps for Safari 26:** tap ⋯ next to the address bar
  first, then Share (in the default Compact tab layout Share sits under ⋯),
  and keep "Open as Web App" on when it's offered (off, it saves a bookmark
  that opens Safari instead). Help's summary says the same.
- **Why "Clear"**: a short note on the welcome screen and in Help (Logging
  your days): a clear day is a day without alcohol, and the name means a
  little more — a clearer head, and a choice that's yours. German and French
  keep "Clear" in English and say what it means (the French reviewer's
  suggestion), rather than « clair » or „klar“ in the wording.

## 1.2.0 — 17 October 2026

- **German**, addressing people as „Sie“. A device set to German gets it
  straight away; anyone can choose in **Settings → Language** (Automatic,
  English, Deutsch). Dates, numbers and money follow German style, and in
  Austria the months too („Jänner“). Help lines keep their own names, with
  hours and notes in German. Help and the privacy statement are in German
  too (`src/help/de.tsx`, `public/privacy-de.html`), each linking to its
  English version.
- Reviewed by a German speaker in Austria: „Ihre Einträge“, „Wenig“ and
  „Vorhaben“ are her choices.
- `src/i18n/glossary-de.md` records the key terms. Fixed in both languages:
  "1 day logged" (was "1 days logged").

## 1.1.3 — 16 October 2026

- Milestones already shown on Check-in are remembered by a fixed id instead
  of their title, which will change with the language. Nothing looks
  different: on first open, everything already earned counts as shown, as it
  did when the new-milestone line arrived in rc.5.

## 1.1.2 — 16 October 2026

Groundwork for German. Nothing looks different (screenshots and the page
text of every screen were compared before and after), apart from this number.

- **All app wording in one file**, `src/i18n/en.json`, with dates, month and
  weekday names, and plurals from the browser's built-in formats. A second
  language becomes a second file. Help and the privacy page stay as pages;
  each language will get its own.
- **Help lines and links, one file per country** (`src/resources/`), each
  entry with where and when it was checked. `python3 checks/stale_resources.py`
  lists anything not checked for six months. "Numbers checked" on Resources
  now comes from the oldest entry shown.
- The Reports screen loads when it's opened rather than with the app, as the
  other secondary screens do.

## 1.1.1 — 16 October 2026

- Savings show the region's currency everywhere. In 1.1.0 the monthly savings
  chart, its month details and the "saving about … more a week" lines still
  showed $ in the UK, Ireland, Germany and Austria.

## 1.1.0 — 16 October 2026

More countries, tested on a preview by testers in Austria and the UK.

- **New countries**, in English: Germany, Austria, Ireland and New Zealand.
  Each has its emergency number, someone to talk to, help with drinking and
  programmes, checked against official sources on 14–15 October 2026. German
  and Austrian lines are in German and say so. Austria has no national alcohol
  helpline, so AA Austria and the 1450 health line stand in. A device on
  Berlin, Vienna, Dublin or Auckland time starts on that country.
- **UK nations:** choosing the United Kingdom now asks for the nation, as
  Canada asks for the province. England keeps Drinkline; Wales gets DAN 24/7;
  Scotland gets Drinkline Scotland and Breathing Space; Northern Ireland adds
  Lifeline. A UK region saved before this reads as England.
- **Caution about stopping suddenly**, in Resources, Help and Challenges:
  stopping suddenly after heavy daily drinking can be dangerous, so talk to a
  doctor or a help line first (NHS, HealthLink BC, NIAAA).
- **What counts as one drink:** Resources links to the country's official
  guide (none found for Austria yet). The app still doesn't count drink sizes;
  Help's logging topic says so and points there.
- **Savings in the region's currency:** € for Ireland, Germany and Austria,
  £ for the UK (which showed $ before), $ elsewhere. Nothing is converted.
  Prices and baselines accept a comma decimal ("4,50") and a typed symbol, and
  changing region in Settings updates the savings line straight away.

## 1.0.0 — 12 October 2026

The first release. Tested on iPhone, Mac and other platforms by several
testers through thirteen release candidates.

- Trends reads months, weeks, days: at a glance, then Month by month,
  Weeks by intention and By day of week, with Estimates last.
- Tap a month on either monthly chart (clear days, drinks a week) to see
  its details, as with weeks and days — a plain tap, which iPhone Safari
  handles reliably, with a "Tap a month for its details." hint. The arrows
  and the keyboard still work.

## 1.0.0-rc.13 — 12 October 2026

Clear days first, and each level its own look.

- Every check-in level has its own colour and mark: Clear teal with a round
  dot; A few sand, Moderate clay and A lot terracotta, with 1, 2 and 3 square
  ticks. A few was an outline, and Moderate and A lot shared a colour. The
  calendar legend, Trends and report bars (now four parts) and legends
  follow; high contrast and print have their own stronger versions.
- Trends leads with clear days and intentions: "2026 at a glance" shows
  clear days and weeks met large, days logged and each level's total
  below; then Weeks by intention; Month by month is clear days per month
  (each month's details add a quiet drinks estimate); By day of week. The
  drinks estimate, its chart and comparisons, and savings move to an
  "Estimates" section at the end — still all there, for context.
- Reports follow: the summary card has clear days, weeks met and level
  totals; Estimated drinks is its own section again, after By day of week.

## 1.0.0-rc.12 — 9 October 2026

Trends and reports, reorganised so each thing is said once.

- Trends opens with "2026 at a glance" (or "All time at a glance"): clear
  days, days logged, weeks met, each level's total and estimated drinks a
  week, with how it's counted. The level totals are no longer repeated
  above By day of week.
- Month by month is now the drinks chart, with each month's levels, days
  logged, the change from the month before, and links to its review and to
  Check-in. The separate month bars are gone (under All time: the last 12
  months).
- By day of week: a day's details are its counts and % clear; the "typical
  Friday" line is gone.
- Intention is now "Weeks by intention".
- Reports match: the summary card carries the level totals and, when
  Estimated drinks is included, the drinks figure and change; sections read
  The days, Weeks by intention, By day of week.

## 1.0.0-rc.11 — 9 October 2026

Estimates, said once and plainly.

- No repeated period names: under a heading that already says "October 2026
  (so far)" or "September 2026", the estimate reads "About 19 drinks a week"
  and the comparison "About 5 more drinks a week than September" — on the
  Estimated drinks chart, Month by month, Estimated savings and the reports.
  "Last 3 months" and "Last 6 months" keep their names, being periods of
  their own.
- No "or more" on the figure. A lot still counts as 5, its minimum; the
  footnote says a period with an A lot day could be higher.

## 1.0.0-rc.10 — 9 October 2026

One estimate of drinks a week, wherever it shows.

- The same month could read differently in different places: September at
  "about 14" on the Estimated drinks chart but "about 12 or more" in Month
  by month (low ends of each level's range). Now every estimate — the year
  or All time line, the chart and its month details, Month by month, and
  the reports — counts each logged day at its level's middle value (A few
  1.5, Moderate 3.5) and A lot at 5, its minimum, adding "or more" whenever
  the period has an A lot day.
- Each estimate names its period: "2026: about 19 or more drinks a week",
  "September: about 14 or more drinks a week", "October so far: …".
- The footnotes and Help → How the estimates work say how it's counted.
  Savings estimates are unchanged.

## 1.0.0-rc.9 — 9 October 2026

Getting ready for 1.0.

- A privacy statement, at `/privacy.html`: a plain page that works without
  the app (and offline), for linking from bitscribbles.com. About and Help →
  Privacy link to it.
- Security headers (`public/_headers`, applied by Cloudflare Pages): the app
  may load only its own files, can't be framed by another site, sends no
  referrer, and the service worker is never cached, so updates arrive.
  The pre-paint theme script moved from `index.html` to
  `public/theme-init.js` so no inline script is needed.
- About: "export a backup" now reads "back up".
- National help lines re-checked against official sources (988.ca,
  samhsa.gov, nhs.uk, health.gov.au, Lifeline).

## 1.0.0-rc.8 — 8 October 2026

- A new app icon: the clear-day mark — a light day cell with a teal dot — on
  the app's own teal, filling the tile. It replaces the small steel-blue cell
  with a "Clear" label too small to read. Home Screen, Dock, install,
  favicon, and the icon on the welcome screen, Check-in and About all use it.
  The source drawing and the script that makes every size are in `design/`.
- An iPhone or Mac Safari Home Screen/Dock app keeps the old icon until it's
  removed and added again; Chrome and Android pick it up on their own, in time.

## 1.0.0-rc.7 — 8 October 2026

The month/year report, reviewed for sharing with a counsellor or doctor.

- Estimated savings, Milestones and a new Challenges section are left out by
  default — tick them in under "Choose what's included". Challenges lists
  clear weekends and weeks earned in the period and any chosen clear month
  (earned, under way, days still to log, or "not this time"); they're no
  longer repeated under Milestones.
- The summary card follows your choices: "weeks met intention" only appears
  when the Intention section is included.
- The Intention section names weeks with too few days logged to say, instead
  of counting them as not met without comment.
- Estimated drinks adds the direction against the previous period ("August
  2026: about 1 more drink a week than July"), when both have 7+ logged days.
- The footer says the report is from days the person logged themselves
  (self-reported).
- About: an optional "buy me a coffee ☕" link to support bitScribbles — a
  plain link (no embedded script), and nowhere else in the app.

## 1.0.0-rc.6 — 8 October 2026

- Partly logged weeks are judged fairly. Unlogged days assume nothing, so a
  finished week is met (or beyond) with enough clear days logged, missed
  ("Partial") only if it couldn't have been met even with every unlogged day
  clear, and otherwise "Not enough logged" — a neutral, dashed tile. Logging
  the missing days settles it. A "Not enough logged" week ends a streak,
  isn't counted as met, and isn't a miss for "Back on track"; an unlogged
  week isn't a miss either.
- Trends → Intention shows weeks from the first logged week, including those
  before the first intention, as outlined tiles with their clear days —
  shown, not measured, and not counted in a month's tally. The week details
  say how many days were logged.
- Drinks are whole numbers everywhere (Trends, reports, baselines): .5 and
  under rounds down, over .5 rounds up. A typical day reads "About 1–2
  drinks", or "Up to 1 drink".

## 1.0.0-rc.5 — 7 October 2026

Fixes from testing on the Mac, and a tidier split between Trends and
Milestones.

- Windows that share a record (two tabs, or Chrome's tab and its installed
  app) now update each other straight away. And a tap always steps from the
  level that's stored, so an out-of-date window can no longer step a day
  from the wrong level. (Safari and its Dock app, or an iPhone browser and
  its Home Screen app, keep separate records and can't be linked.)
- Trends: the month you pick on the drinks or savings chart is compared with
  the month before it ("August: about 1 more drink a week than July"). It
  used to compare only the current month, whichever month was picked.
- Milestones and Trends no longer repeat each other. Trends holds the
  numbers; Milestones marks moments. "Money kept" (Trends shows estimated
  savings) and "This year" (Trends shows weeks met) are gone.
- Week streaks ("4-week streak") are milestones for everyone, and appear in
  Up next. They used to need the clear-day-streak setting, which now only
  affects clear-day streaks.
- A milestone just earned appears on Check-in, by its own name, with a link
  to Milestones and a ✕ to dismiss it. On first run, milestones already
  earned count as seen.
- Export and Import are now Back up and Restore (Settings, Help, onboarding
  and the backup reminder). "Export" is kept for a possible future research
  export. Old addresses still work.

## 1.0.0-rc.4 — 7 October 2026

Guidance that fits the device and browser in use.

- The app works out the device and browser (iPhone, iPad, Android, Mac,
  Windows, Linux; Safari, Chrome, Edge, Firefox, Samsung Internet) and says
  so on the welcome screen: "Looks like you're using an iPhone, in Chrome.
  Not right? Change". The choice is kept on this device (Settings → This
  device) and named in problem reports.
- The install step follows it: Share in Safari or Chrome on iPhone (with
  where the button is), File → Add to Dock in Safari on a Mac, the Install
  button or menu in Chrome and Edge, Samsung Internet's menu, and a bookmark
  in Firefox on a Mac. Each says whether the installed app shares the
  browser's record or keeps its own.
- Safari on a Mac: the app no longer says your days come with you when
  added to the Dock — a Dock app keeps its own record.
- Welcome: "Each phone or computer keeps its own record". The "Already
  added?" hint now covers the Mac Dock app too, with Spotlight.
- Reminders: no link on iPhone, iPad or Safari on a Mac, where a link opens
  the browser (a separate record) — the reminder is a nudge to open the app.
  The link stays where it opens the app: Android, and Chrome or Edge on a
  computer.
- The app's manifest lets Chrome and Edge (134+) open links to the app in
  the installed app.
- Help (installing, troubleshooting) and About (storage) follow the device.

## 1.0.0-rc.3 — 6 October 2026

- Money kept milestones now follow the savings estimate in Trends, at its
  low end: each logged day counts at the top of its range (A few as 2
  drinks, Moderate as 4, A lot as 6), so a milestone never claims more than
  Trends shows. Before, only clear days counted, so a tier could be awarded
  while Trends still showed less. Tiers recorded the old way are set aside
  once and re-earned the new way; from then on, earned tiers stay earned.
- iPhone: in a browser tab, the welcome screen says that a Home Screen copy
  keeps its own record, and how to find it (swipe down on the Home Screen
  and search). The tab can't tell that one exists. Help's install article
  says the same.

## 1.0.0-rc.2 — 6 October 2026

From the first tests on iPhone and Mac.

- Help → Contact: the "Send feedback" button's text was invisible (the
  same colour as the button). Contact now asks people not to include health
  or personal details beyond how to reach them, and says what a problem
  report includes.
- Onboarding no longer appears again once set up. The installed app could
  open on the onboarding address, and going through it again re-saved this
  week's intention, sounds and region.
- Onboarding's practice day shows its month and year, and says to tap it.
- Text fields and menus are 16px, so iPhone no longer zooms in on them (the
  Region menu in onboarding left the app zoomed).
- On a computer, Export saves the backup: Chrome and Edge ask where, other
  browsers put it in Downloads. It had opened the Mac share sheet, which
  can't save. Phones still use the share sheet.

## 0.1.0 — release candidate 1, 6 October 2026

First public build of the web app.
