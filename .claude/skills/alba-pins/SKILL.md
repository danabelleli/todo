---
name: alba-pins
description: Make new Pinterest pins for Alba in the brand style of the first three Dana loves - bright color, big serif headline, the real planner - each with image, title, description, alt text, board, link and tags, on one private page with copy buttons. Use whenever Dana asks for pins, Pinterest posts, "create 5 pinterest pins", more pins like last time, new pin ideas, or Pinterest marketing images for Alba, even if they don't mention the style.
---

# Alba pins

Dana LOVES the first three pins, which are in `template/pins.html`. Open and look at them before designing anything: they are the standard. Make new pins the way those were made, with a new idea each time. Later experiments that drifted from them (loose sticky notes, drawn schedule blocks, plain white cards) were worse, and Dana said so.

Default to 3 pins if no number is given. Make them without asking questions first, then let Dana react to the page.

## How the first three were made

- One full, flat background color, stronger than Alba's own pastels, because planner search results are nearly all beige. Use any of Alba's 6 colors, at pin strength: Sky `#a9cff7`, Blossom `#ffc4d8`, Lilac `#cbb8f7`, Butter `#fbdf86`, Mint `#a9e5bf`, Cloud `#d3d3df`. Plus black and white.
- A big Newsreader headline, near-black, left aligned, readable at phone size. Everything else in Work Sans.
- Below it, one strong thing taken from Alba: the real planner in a browser window, filled in with a believable day or week in its normal colors, or its checkboxes telling a joke. When the planner is shown, it is a real screenshot, not a drawing of one.
- The Alba icon and name at the bottom, with a short line saying what it is.
- Each had its own idea: a promise (Your whole day, on one page), a joke about the reader (For people who quit every planner by February), and something paper can't do (A paper planner can't do this).
- No beige, paper textures, tablets, stock photos, AI-made pictures or script fonts.

## New every time

The look carries over; the ideas don't. Read `pins-so-far.md` and bring new headlines, jokes, features, screens and made-up days, so five new pins are five different ideas and not the first three with the words swapped. These notes describe what worked. They aren't limits, so follow a better idea when it still looks like it belongs next to the first three.

## Words

- Plain, short and a little funny. Talk to someone sick of complicated planners. Dana dislikes "calm" and wellness wording.
- Pick one search phrase per pin, different within a batch where possible. A good phrase can come back later with a new idea. Put it near the start of the title and in the first sentence of the description. Pinterest suggested "minimal planner" and "daily planner ideas" itself; other good ones are daily planner, weekly planner, digital planner, time blocking, to do list, brain dump. If Dana has shared Pinterest Trends results, use those.
- Title: up to 100 characters, with the meaning in the first 40, since the rest is often cut off.
- Description: 200 to 400 characters, 500 at most. Speaks as Dana ("I'll tell you when it's out"). Ends with what to do next.
- Alt text describes what is in the picture.
- Leave out the price, dates and "free": pins stay around for years and those change. Never make a promise that isn't already on the website.
- Only claim what Alba does. Check `site/index.html` and `src/` when unsure. True today: top three goals, to-do list, schedule with colored blocks, a weekly view with its own goals and to-dos, dragging to-dos into blocks, dragging blocks to another time or day, sticky notes in the brain dump, no account, no ads, no tracking, no streaks or points. It runs in Chrome on a computer, not on phones.
- Until `STORE_URL` in `site/index.html` is filled in, Alba is "coming soon to Chrome" and the ask is to leave an email. After that, the ask is to get it from the Chrome store.
- Link: `https://alba.danasbuilds.com` if it loads, otherwise `https://albaplanner.vercel.app`. Say which one you used.

## Steps

1. Read `pins-so-far.md` and look at the first three pins, then choose the ideas.
2. Copy `template/` to a new folder in the scratchpad. Work there, so nothing in the planner or the website changes.
3. Edit `scenes.mjs` (what the planner shows; made-up data only, never Dana's own planner) and `pins.html` (the pins). The first three pins are in there: build from them and adjust what the new idea needs. Pins are 1000 x 1500. Delete scenes no pin uses. For a drag, end on an existing block, since that is how Alba works.
4. Run `node .claude/skills/alba-pins/scripts/make-pins.mjs <folder>` from the project folder. It photographs the real planner in a private browser, exports `out/<pin id>.png`, and warns about headlines that touch an edge or the window.
5. Look at every image next to the first three. If one looks like it came from somewhere else, redo it. Check that nothing is cut off, no big empty gap is left (a short headline on a checklist pin can go up to 160px, with more room between the items), lines don't touch, the moving piece lands where it should, and it reads when small. Fix and rerun.
6. Fill in the `posts` list in `out/index.html` (one entry per pin) and remove the examples. Publish the `out` folder's files as a new private artifact titled "Alba Pinterest pins: <theme>".
7. Add the new pins to `pins-so-far.md`.
8. Reply with the link, one line per pin on the idea and its search phrase, and anything Dana should check. Don't commit.
