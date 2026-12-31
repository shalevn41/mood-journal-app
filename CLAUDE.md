# Mood Journal 1 (יומן מצב רוח 1) — mobile app

## What this project is

A Hebrew, right-to-left mood journal (a CBT-style thought record). The owner built a working version as a single web page. That page lives at `reference/original-artifact.html`. This project turns it into a real phone app.

## Where things stand (31 December 2026): read this first

The app is built and in use. The source of truth is `index.html` on `main`, never the reference page: the reference is the October original, with one journal and the old look, kept only as history.

| What | State |
|---|---|
| Journals | Six, all working, each with its own saved data |
| Design | "Moon", approved and live |
| Website | https://shalevn41.github.io/mood-journal-app/ is published automatically from `main`, so every push to `main` reaches the owner's phone |
| iPhone app (Capacitor, `ios/`) | The project exists. Its bundled copy is made on the owner's Mac by `npm run ios` and is only as new as the last run |
| Android app | Not started, there is no `android/` folder |
| App stores | Not started. This is the next goal, together with a new list of changes that the owner will bring |

For a change in look, show the owner sketches before touching the app.

## Mandatory rule: everything is saved everywhere, every time (owner's decision, 31 December 2026)

Nothing done on this app may exist in one place only. This holds for every session, on the owner's Mac or in the cloud, and for every change: code, texts, design, plans and decisions.

At the start of every session, before touching anything:

1. Run `git status`. If there is work that was not saved, show it to the owner first and never discard it.
2. Run `git fetch --all`, then `git pull --ff-only` on `main`. If it refuses, stop and explain; never force or reset.
3. Read the top entry of `docs/WORKLOG.md` and tell the owner in one or two sentences where we stopped.

After every finished piece of work, and always before ending a session, even when the work is only half done:

1. Add an entry at the top of `docs/WORKLOG.md`, in Hebrew: date, what was done, what was decided, where we stopped, what is next, and the branch if it is not on `main`. Update "Where things stand" above when it changed.
2. Commit and push to GitHub. The owner has approved this in advance. Work he has not approved yet is pushed to its own branch, never to `main`, because `main` goes straight to the website and his phone. Merge to `main` only after he approves that change.
3. After a merge to `main`, bring the owner's Mac up to date: `git pull --ff-only` in `~/mood-journal-app`, then `npm run build` and `npx cap copy ios`, so the iPhone project holds the same version (use `npm run sync` instead if packages changed). A cloud session linked to the Mac can pull there, but the build and copy commands fail on the linked folder, so leave those two to the next session on the Mac and note it in the work log. A session that cannot reach the Mac at all says so to the owner and writes it in the work log.
4. Check, do not assume: `git status` is clean, `git rev-parse HEAD` equals the same branch on `origin`, and `VERSION` on the website equals `sw.js` on `main`. Then tell the owner in a short table what is saved where, including anything that failed.

The repository is public. The work log never contains journal entries, health details, or personal or contact details of the owner, the psychologist or anyone else.

After changing any app file, raise `VERSION` in `sw.js`, or phones will keep the old copy. A new app file must also be added to `FILES` in `sw.js` and to `scripts/build-www.mjs`.

Entries exist only on the device where they were written, not in this repository. Never rename the storage keys or databases, and never change an entry's fields without a way to read old entries. The website and the iPhone app keep separate storage: entries do not move from one to the other by themselves.

## The approved design: "moon" (December 2026)

The owner and his psychologist approved a new design, filled one step at a time. It replaces the look and layout of `reference/original-artifact.html`. The texts, the data model, the saving and the PDF did not change and must stay as they are.

Look: night-blue ground, peach light, Amatic SC for titles and numbers, Varela Round for text (both bundled). Dark is the default; the look switch cycles dark, light, automatic, and "auto" is stored explicitly. The shelf is a constellation: every journal is a star, joined by a thin line. `moon.js` draws the turning, lit moon (shelf, fear scale, closing screen). It draws only while a moon is on the screen, and stands still when reduced motion is requested. The moon keeps one size and only fills with light, so that high fear is never shown as something growing.

Filling: one field per step (`steps` in a journal definition groups fields differently, as in journal 6), with "הקודם", "הבא", "סיום". A journal with one field has no steps and keeps its "+ הוספת" button. Opening a journal starts a new entry at step 1, or continues the entry that was started and not finished. That entry's id and step are kept in localStorage under `<lsKey>-open`, never inside the entry. Tapping an entry in the table opens it for editing or deleting, and every entry in the table also has its own "מחיקה" button. Deleting always takes two taps. The closing screen appears only after the entry is really stored: "הדיווח נשמר" in journal 6, "הכול נשמר" in the others. An empty form is never saved. A new entry is dated by its first answer.

Every number on a scale or in percent has a moon that fills with it (owner's request, December 2026): large when the slider is alone in its step, smaller above a text box, small beside each chosen emotion. Moving the number also gives the moon a small turn.

The closing screen offers three ways on: "חזרה ליומנים", "+ הוספת ..." (another entry in the same journal) and "תצוגת טבלה". The shelf has a "תצוגת טבלה" button too; it asks which journal, then opens that journal's table.

The PDF wears the same look (December 2026): night-blue top with the moon and a small constellation, night-blue column heads, and light rows so it stays easy to read and to print. Its texts, columns and page layout are the original ones.

## The rule for everything else

Same fonts, same Hebrew texts, same RTL direction, same emotion bank, same data, same PDF columns and texts as before.

Do not redesign, "improve", rename, reorder or restyle anything. If you think something should change, ask the owner first and wait for the answer. Silent changes are the main way this project can fail.

## What is allowed to change (and only this)

The reference page runs inside Claude's artifact viewer, which gives it three things that will not exist in a real app. Replace exactly these, nothing else:

| In the reference | Replace with | Why |
|---|---|---|
| `window.claude.use("db")` and `use("user")`: the shared database at `data/users/<id>/` (calls: `set`, `delete`, `orderBy().onSnapshot`) | A small storage module with the same behaviour (set, delete, list, subscribe) on top of IndexedDB. Keep it behind one interface so a cloud backend can be added later without touching the UI | The artifact database does not exist outside Claude |
| `window.claude.use("downloads")` for the PDF | Web: download the Blob (or the share sheet when available). Native (Capacitor): write with `@capacitor/filesystem`, then open `@capacitor/share` | The artifact viewer's save dialog does not exist in a real app |
| `<link>` to Google Fonts (Amatic SC 700, Varela Round) | The same two fonts bundled locally and loaded with `@font-face` | The app must work offline |

Also adjust the small status text only where it would otherwise be false (for example "נשמר במכשיר"), and keep its look.

Keep as they are: the data model, the localStorage backup under the key `mood-journal-1`, the autosave behaviour (about 700 ms after typing, flush when the page is hidden), and the PDF builder (canvas pages to JPEG to a landscape A4 PDF, with the right-to-left columns and the date and time column).

## How stage 1 was done (finished in October 2026, never repeat it)

History only. Copying the reference over `index.html` today would erase five journals and the approved design.

1. Copy `reference/original-artifact.html` into the app as `index.html` verbatim, before changing anything. Run it and confirm it renders (it will say it is saving on this device only, because the Claude runtime is missing; that is expected).
2. Make the three replacements from the table above in place, one at a time, testing after each.
3. Only after it works and matches the reference, optionally split the CSS and JavaScript into separate files and add Vite. Splitting must not change a single pixel or behaviour.
4. Add the web app manifest and service worker only in stage 2.

## Data model of one entry

`{ id, createdAt, updatedAt, event, thought, emotions: [{ n, v }], behavior, fff: [], body, bodyTags: [] }`

`createdAt` and `updatedAt` are millisecond timestamps. `v` is the intensity from 0 to 100.

## Journal 2 and the journal shelf (added with the owner's approval, December 2026)

The app now holds several journals. Each journal is one definition in the `JOURNALS` list in `index.html` (texts, fields, table columns, PDF columns); the engine draws, saves, tabulates and prints it. A new journal from the owner's psychologist means adding one definition, not new screens.

Journal 1 must stay exactly as above: same data model, same localStorage key `mood-journal-1`, same IndexedDB database `mood-journal-1`, same table and PDF.

Journal 2 ("יומן מצב רוח 2") follows the order the owner wrote on the worksheet: event, thought, emotion and intensity, thinking error (pick one or more of the 10 thinking errors), alternative thought, belief in the alternative thought (0 to 100). Entry:

`{ id, createdAt, updatedAt, event, thought, emotions: [{ n, v }], distortions: [1..10], alternative, belief }`

`belief` is `null` until the slider is first moved. Journal 2 keeps its own localStorage key `mood-journal-2` and its own IndexedDB database `mood-journal-2`, so it never touches journal 1's data.

The shelf ("היומנים שלי") lists the journals. Tapping a journal glides its name into the journal (view transition, fade fallback, no motion when reduced motion is requested). The app always opens on the shelf (returning from the background keeps the current screen). Saving a PDF asks which journal to save, and each journal is saved as its own file; never combine journals in one PDF. Do not add the worksheet's college logo, college name or course name.

Journal 3 ("מעקב שבועי: ״חייב / מוכרח / צריך״", added December 2026) has seven questions, worded as the owner set them. Question 4 uses the emotion bank with intensity sliders, question 6 is "האם ההרגשה שלי השתפרה לאחר הניסוח החדש?", and question 7 ("כמה אני מאמין לניסוח החדש?") has a slider and a text box. Entry:

`{ id, createdAt, updatedAt, situation, mustStatement, classification, goalOrRuleDetails, emotions: [{ n, v }], dominantEmotion, reframe, feelingChanged, belief, beliefNote }`

`classification` is "יעד", "חוק" or empty. `dominantEmotion` is the old free-text answer to question 4: it is kept and shown only on entries that have it. `belief` is `null` until its slider is first moved. Journal 3 has its own localStorage key `mood-journal-3` and its own IndexedDB database `mood-journal-3`.

Journal 4 ("תיבת קרדיט", added December 2026) is the psychologist's third task: a running list of small daily moments of coping, doing, or a good moment, one short sentence each. One field: the sentence, with optional chips "התמודדות", "עשייה", "רגע טוב" (more than one allowed). Entry:

`{ id, createdAt, updatedAt, credit, kinds: [] }`

An entry is called "קרדיט" instead of "אירוע": a journal definition may carry `words` (one, many, single, emptyTable, emptyPdf), and journals without it keep the original "אירוע" wording. Journal 4 has its own localStorage key `mood-journal-4` and its own IndexedDB database `mood-journal-4`.

Journal 5 ("רגעים של נוחות", added December 2026): noticing what in another person makes the owner feel at ease (how they talk, their body language) and how that ease shows in him (in the body, in behaviour), plus an optional 0 to 100 "how comfortable" slider. The owner asked that its wording stay general and gender neutral, so it fits any user and any person they meet; keep it that way. Entry:

`{ id, createdAt, updatedAt, meeting, talk, talkTags: [], bodyLang, bodyLangTags: [], myBody, myBodyTags: [], myBehavior, myBehaviorTags: [], comfort }`

An entry is called "רגע". `comfort` is `null` until its slider is first moved. Journal 5 has its own localStorage key `mood-journal-5` and its own IndexedDB database `mood-journal-5`.

Journal 6 ("יומן התקף חרדה", added December 2026) follows the printed anxiety-attack report: date and start time, expected or unexpected, triggers, the highest fear on a 0 to 8 scale (0 on the left, as printed), and the worksheet's 13 symptoms. Entry:

`{ id, createdAt, updatedAt, startDate: 'YYYY-MM-DD', startTime: 'HH:MM', expected, triggers, fear, symptoms: [] }`

Exact copy (owner's decision, December 2026): the texts of this form are copied from the printed worksheet letter by letter, including "סמן את כל מה חשת", the hyphens and the final period. No added questions, hints, placeholders or buttons inside the form, and no rewording. This overrides the gender-neutral rule below, for journal 6 only. `SYMPTOM_RENAMES` maps three spellings from its first version.

An entry is called "התקף"; its card is headed "דווח על התקף חרדה". `expected` is "צפוי", "בלתי צפוי" or empty. `fear` is `null` until marked; 0 is a real answer. The keyboard never opens by itself. Journal 6 has its own localStorage key `mood-journal-6` and its own IndexedDB database `mood-journal-6`.

Wording for everyone (owner's decision, December 2026): the app must suit any user, so no text may assume the user is a man or a woman. This overrides "same Hebrew texts" above for wording only. Instructions use the neutral plural or a noun ("כאן כותבים", "בוחרים", "לחיצה להחלפה"), never a masculine or feminine imperative ("כתוב", "לחץ", "בחר"). Questions in the first person that need a gendered word get both forms ("כמה אני מאמין/ה"). Emotion-bank adjectives are written with both forms ("עצוב/ה"); `EMOTION_RENAMES` maps the earlier masculine names so entries saved before the change still match their chips. New texts must follow the same rule.

Never put personal entry text into the code, not even as an example or a default. The repository is public, and the owner fills in his own entries on the device.

Screen look switch (added December 2026): a small button in the top row of every screen cycles dark (the default) → light → automatic (follows the phone). It only sets `data-theme` on `<html>`, saves the choice in localStorage under `mood-journal-theme`, and a tiny script in `<head>` applies it before the page is drawn. The PDF is always light.

## Technical choices

Plain JavaScript, no UI framework, so nothing can drift visually. `npm run build` (`scripts/build-www.mjs`) copies the app into `www/`, and Capacitor wraps that for iOS, and later Android. Do not rewrite the app in React Native or Flutter.

## How to work with the owner

The owner reads Hebrew natively. Talk to him in Hebrew, and make every Hebrew response right-to-left. Before each action, say in one sentence why you are doing it. Work in small steps and show what he should see after each one. Prefer plain tables over bullet lists. Do not use dashes as bullet points.

## Verification (do this after every stage)

1. Run the app in a browser and take screenshots at phone width (about 400 px) in light and dark mode.
2. Compare the texts with the journal definitions on `main` before the change. They must match word for word. Entries saved with the previous version must open unchanged.
3. Fill one event with an emotion, a body sensation and a behaviour, reload, and confirm nothing was lost.
4. Save a PDF with two events and check it: Hebrew reads right to left, the look matches the app, each event has its date and time, the emotion bank is NOT in the PDF.

## Privacy and safety (this is mental-health data)

Never log entry text. No analytics, no third-party scripts, no network calls except fonts bundled locally. No secrets in the repository. If a cloud backend is added later, it needs encryption in transit and at rest, per-user access rules, and a clear consent screen. Ask the owner before adding any of it.

## Branding

Do not add the logo or the name of any third-party organization. The printed worksheet this journal was modelled on belongs to someone else. The current app deliberately contains none of its branding.

## Roadmap (one stage at a time, wait for the owner's approval between stages)

1. Done: standalone web app, working offline with local storage.
2. Done: installable on the phone from the browser (web app manifest and service worker).
3. Capacitor wrapper: iOS done, Android not started.
4. Next: store listings, privacy policy, icon and splash screen.
5. Optional: accounts and cloud sync, then a therapist view. Only after the owner has talked to real therapists.
