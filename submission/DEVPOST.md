# Devpost submission draft: Bin It Right

Every field below is drafted for the Arbiter Hacks V1 project form.
The rules require a public code repository, a demo video of 2 to 3 minutes on YouTube or Vimeo, a written description (what it does, how you built it, what you'd do next), and, for the Theme Track, one paragraph stating the waste problem and how success would be measured.
The video on the project page is https://youtu.be/2V7n8tul4b0, a narrated story video uploaded on 2026-12-10; it replaced the silent 2:55 recording at https://youtu.be/jFwNLfNTOHM.
The YouTube title, description and tags for the video are under "YouTube upload" below.

## Project name

Bin It Right

## Elevator pitch

Which Long Beach cart does it go in? Bin It Right answers with the City's own rule, quoted word for word, or says it has none.

## Track

Theme Track: Rethinking Waste.

## Theme Track paragraph (waste problem and how I'd measure success)

The waste problem I targeted is wrong-bin sorting by Long Beach residents: recyclables and food scraps going into the wrong cart, and hazardous items such as batteries, paint and sharps going into carts at all, because the City's rules are spread across bilingual flyers and more than a dozen web pages.
Bin It Right puts those rules in one place and answers with the City's exact wording, so a resident can sort correctly in a few seconds and trust the answer.
I would measure whether it works in three ways.
First, answer coverage: the share of real searches that end in an official rule rather than "no official rule found", which I would add as an opt-in counter that stores no personal data (the current app records nothing), with a target of steady growth as gaps are filled.
Second, gaps closed: how many gap reports residents send to the City and how many become published rules.
Third, the outcome that matters most: with the City's help, compare contamination rates in a pilot neighborhood before and after promoting the app, using whatever cart inspection or processor data the City already collects.

## About the project

### Inspiration

I live in Long Beach, where every City-serviced home has a blue recycling cart, a green organics cart and a trash cart.
The answer to "where does this go?" is usually in a City flyer or one of many City web pages, and most people will not look it up while standing at the bin.
General recycling apps answer from general knowledge, and local rules differ: Long Beach, for example, tells residents to put products labeled compostable in the trash, not the green cart.
I wanted an answer I could trust, with the City's own words as proof.

### What it does

You type an item, or tap a common one, and Bin It Right shows where it goes as one large panel with an icon, a label and the matched City rule inside it.
Cart answers are filled in that cart's colour, hazardous drop-offs in amber, and other drop-offs are outlined.
Under it is the City of Long Beach's rule quoted word for word, a link to the City page, and the date the page was saved, plus the City's tips and how to use the destination.
If a word is ambiguous or misspelled ("battery" could be alkaline or lithium-ion), it asks "Did you mean" instead of guessing.
If none of the City rules in the app match ("aluminum foil"), it says "No official rule found in this app" and gives the City's email, phone and a ready-made gap report, because the City may have guidance the app does not include.
In Spanish mode it shows the City's own Spanish wording where the City publishes it, and says when a rule exists only in English, instead of machine-translating an official rule.
You can browse all 63 rules by destination, see the 20 saved City sources, and open "Why this answer" to see exactly how your words were matched.
It works offline after the first visit and has no accounts, no tracking and no AI model at runtime.

### How I built it

This project was first built overnight on 2026-11-17 and refined in review rounds through 2026-12-01 by AI coding agents directed by Kesh and reviewed by independent automated reviewers.
AI tools used, with the role each had: see "AI tools used" below.
The data is the core.
A fetch script saves each City page or PDF with its URL, fetch time, SHA-256 hash and a text snapshot.
Each rule stores its destination, the exact quotes it rests on, and the search terms that select it.
Tests fail the build if any rule has no source, if any quote is not found word for word in its saved page, if a Spanish label is not the City's own wording, or if one search term could select two rules.
Matching is deterministic: it normalises the text (accents, case, filler words, plurals), looks for an exact match in a hand-written term list, and otherwise scores close terms with Damerau-Levenshtein similarity and word overlap, offering anything above a fixed threshold only as "Did you mean".
The front end is React 19, TypeScript, Vite and Tailwind CSS v4, with components from Aceternity UI, Magic UI, React Bits and shadcn/ui, and it is deployed to GitHub Pages by GitHub Actions.

### Challenges I ran into

The hardest part was saying no.
Many natural search words map to more than one City rule: "AA battery" can be alkaline (battery drop-off) or lithium (hazardous waste event), "paper" can be clean paper (blue cart) or food-soiled paper (green cart).
An independent audit of the dataset against the saved pages flagged terms like these, and I removed or narrowed them so the app asks instead of guessing.
Some items the City excludes from a cart without saying where they do go, like cacti and tree stumps; for those the app says what the City says and points to the City's contact route.

### Accomplishments that I'm proud of

Every answer can be checked: the quote, the page and the date are always on screen, and an automated test proves each quote is really on that page.
The app is honest about what it does not know.
It is accessible: large touch targets, labels and icons as well as colours, screen-reader announcements, reduced motion support, and the City's own Spanish.

### What I learned

A trustworthy answer needs provenance built into the data model from the start, not added at the end.
Fuzzy matching is useful for suggestions but dangerous as an answer, so the app keeps the two apart.

### What's next

- Share the gap reports with the City of Long Beach and add rules as the City publishes them.
- Add the City's drop-off locations and dates as structured data, with a reminder when they change.
- Have a native Spanish speaker review the interface text.
- Package the fetch, snapshot and validation pipeline so other cities that publish their rules can be added.

## Built with

react, typescript, vite, tailwindcss, motion, vitest, testing-library, github-actions, github-pages, aceternity-ui, magic-ui, react-bits, shadcn-ui

## Try it out links

- Live app: https://bananatruck.github.io/bin-it-right/
- Code: https://github.com/bananatruck/bin-it-right

## Video demo link

https://youtu.be/2V7n8tul4b0

This is `demo-v2.mp4`: 1:12, 1920 by 1080, narrated, with English captions burned in.
It tells a made-up story and shows the live site answering "pizza box", "plastic bag", "battery" and "aluminum foil".
The narration is a synthetic voice made with ElevenLabs text to speech; nobody recorded it.
It was uploaded to YouTube as Unlisted on 2026-12-10 and replaced the silent 2:55 recording of 2026-12-01 (https://youtu.be/jFwNLfNTOHM), which showed the site before the landing page was added.
The video file is not in this repository, because video files are git-ignored.

## YouTube upload

The text used for the upload of 2026-12-10.

### Title (78 characters)

```text
Bin It Right: which Long Beach cart it goes in, in the City's own words (demo)
```

### Description

```text
Bin It Right tells a Long Beach resident which cart or drop-off an item goes to, using the City of Long Beach's own published sorting rules.
Every answer quotes the City's rule word for word, with the City page it came from and the date that page was saved.
In this video: a greasy pizza box goes to the green organics cart, a plastic bag goes to the trash, "battery" gets "Did you mean" instead of a guess, and aluminum foil gets "No official rule found in this app" with the City's email and phone.

The scenario in the video is made up.
The rules are a bundled copy of the City's pages saved Nov 18, 2026, for City-serviced homes in Long Beach only.
Bin It Right is an independent student project, not a City of Long Beach service.

Built for Arbiter Hacks V1, Theme Track "Rethinking Waste".
Live site: https://bananatruck.github.io/bin-it-right/
App: https://bananatruck.github.io/bin-it-right/app/
Code: https://github.com/bananatruck/bin-it-right
Devpost: https://devpost.com/software/bin-it-right-78nf3z

Built by AI coding agents directed by the author
Narration voice: ElevenLabs
```

### Tags

```text
bin it right, long beach, recycling, waste sorting, which bin, composting, household hazardous waste, Arbiter Hacks, hackathon, accessibility
```

### Other settings

- Visibility: Unlisted. The rules say YouTube or Vimeo, and the link works when logged out.
- Audience: not made for kids.

## AI tools used

AI coding agents built this project, directed and reviewed by the entrant.
The tools, and the role the project record gives each:

- Claude models (Anthropic): lead builder (collected the City pages, wrote every rule from the saved pages, wrote the spec, app, tests, CI and docs); two read-only Opus reviewers (a fact-check of the docs and a keyboard, screen-reader and contrast QA of the live site); and the review-fix and readiness work of 2026-11 and 2026-12 (Opus 5.5).
- GPT 6.1 Sol through Codex: wrote the matching engine and the dataset validator with tests; reviewed the repository read-only as a judge and a resident (round 2); made the review-fix commits of the November round 5.
- Gemini 4 Argon through Antigravity: generated the two mock-up images, adapted the third-party UI components to strict TypeScript, and drafted the interface copy in English and Spanish.
- Grok 4.7 through Cursor (read-only): audited the first dataset against the saved City pages.
- composer-2.5 through Cursor: added the README badges and the Node engines field.
- CodeRabbit: automated pull request review of the whole repository.
- ElevenLabs: the narration voice of the demo video (text to speech).

The app itself uses no AI model at runtime and makes no network calls when searching.

## Image gallery

The project page shows these six screenshots of the live site, taken on 2026-12-03 after the landing page was added, in this order.
They are not stored in this repository; `docs/screenshots/` holds the earlier set.

1. The landing page: the headline, and the live app answering "pizza box" with Green organics cart in the green painted panel.
2. Greasy pizza box: Green organics cart, with the City rule "Food-soiled paper (napkins, paper towels, pizza boxes)" and its source.
3. "Battery" could mean two rules, so it asks "Did you mean": household batteries or lithium batteries, each with its drop-off.
4. Plastic bag: Trash cart, quoting the City: "Do not put plastic bags ... in your recycling cart", with each source page.
5. Aluminum foil: "No official rule found in this app", with the City's email, phone and a gap report to copy.
6. Spanish view: "bolsa de plástico" answers Basura, quoting the City's own Spanish text from its trash guidelines.

Project thumbnail (1280 by 720): the landing page.
