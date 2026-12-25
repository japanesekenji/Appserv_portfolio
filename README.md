# AppServ website

The company website for AppServ: one page, light mode, with working previews of the product. Built with React, TypeScript, Tailwind CSS and Vite. The build writes plain files, so any static host can serve it.

## Before launch

1. Set up a mailbox for hello.appserv@appserv.tech. On 22 December 2026 the domain's DNS said that it accepts no email (`MX 0 .`), so messages to that address bounce until the mail records change.
2. Decide where demo requests go. Set `VITE_CONTACT_ENDPOINT` in a `.env` file to a form service or your own API that accepts JSON. Until then, the form opens the visitor's email app with the message filled in.
3. Read the services and the questions in [src/content.ts](src/content.ts) and confirm that they match what you offer, above all what the answers say about the call.
4. Ask a native speaker to check the Tagalog, Taglish and Cebuano lines in [src/sections/Assistant.tsx](src/sections/Assistant.tsx).

## Run and build

| Command | What it does |
| --- | --- |
| `npm install` | Installs the packages |
| `npm run dev` | Starts the site at http://localhost:5180 with live reload |
| `npm run build` | Checks types, builds, and writes the finished page to `dist/` |
| `npm run preview` | Serves `dist/` at http://localhost:5181 |
| `npm run check:figures` | Proves that every sample figure on the page adds up |
| `npm run check:answers` | Asks Quick answers 319 questions and checks what it says |

The address in `src/config/site.ts` goes into the canonical link, `robots.txt` and `sitemap.xml`.

## Publish

The site is live at https://appserv.tech since 22 December 2026, on the same server as the ERP but in a container of its own. On the server, `~/appserv-website/` holds `docker-compose.yml` and `Caddyfile` (copies of the ones in `deploy/`) and `site/`, with one folder for each release and a link named `current`.

To publish a change: run `npm run build`, copy the contents of `dist/` into a new folder in `site/`, then point the link at it with `ln -sfn <folder> current`. Nothing needs a restart. To go back, point the link at the older folder.

The ERP's Caddy holds ports 80 and 443 and forwards appserv.tech to this container. The lines in `deploy/proxy.caddy` were added to the end of `deploy/hostinger/Caddyfile` in the ERP's folder on the server. They are not in the ERP's repository yet, so keep them when that file changes there.

## Where things are

| Path | Contents |
| --- | --- |
| `src/content.ts` | Apps, solutions, services, roadmap, values, questions |
| `src/sections/` | One file for each section, with its headline and text |
| `src/answers/` | Quick answers: the button in the corner and what it knows |
| `src/product/` | The product previews, their sample data and the shared set of books |
| `src/components/Film.tsx` | The "Watch the film" button and its player |
| `src/index.css` | Colours, type sizes, spacing and motion |
| `brand/` | Logos, 3D renders, social images, product screenshots and the film |
| `studio/` | The scripts that made everything in `brand/` |

## Quick answers

The button in the corner opens a panel that answers typed questions in English or Taglish. It is not an AI: it finds the closest prepared answer and shows it word for word. It runs in the visitor's browser, so it costs nothing per question and sends nothing anywhere.

- **To change or add an answer**, edit `src/answers/answers.ts`. The eight answers it shares with the questions section are in `src/content.ts`.
- **To teach it a new way of asking**, add the question to `asks` in the same file, the way people type it. For a word it does not know, add the word to its group in `src/answers/words.ts`.
- **To see what it would say**, run `npm run check:answers -- "magkano po ito"`. Without a question, it runs all the checks.

You cannot see what visitors ask, because nothing is sent. When it has no answer, it offers to email the question to the address in `src/config/site.ts`, so those emails show what to add next.

## What is real and what is sample

- Every company, person and amount on the page is made up. Bituin Trading is not a customer.
- The previews of stock, selling, production, accounting, assets, point of sale and the BIR return follow screens that exist in the AppServ frontend.
- The assistant is a scripted demonstration, labelled as planned for Q2 to Q3 2027.
- The items on the tax return follow BIR Form 2550Q, April 2024 (ENCS).
- The film follows one sale through the same made-up shop, with the same figures as the page. Its last shot says that they are samples and that AppServ is not affiliated with the BIR. The dashboard in it is a capture of this site's Home screen.

## Make the images again

Everything in `studio/` uses the Chrome installed on your computer. The 3D renders need a graphics card.

```
cd studio
npm install
node brand.mjs                 # logo files and site icons
node press.mjs social          # share image and social covers
node press.mjs screens         # product screenshots, needs `npm run preview` running
node render.mjs mark 1600 1600 ../brand/renders/appserv-mark.png
python web-images.py           # smaller copies for the site (needs Pillow, NumPy and ffmpeg)
```

The scenes are `mark`, `banner`, `cover`, `strip`, `wholesaler`, `clinic` and `distributor`, plus six grocery items named in `studio/src/products.js`.

## The film

`brand/film/` holds a 60-second film in two shapes, 30 frames a second, with its own music and sound effects.

| File | Use it for |
| --- | --- |
| `appserv-film-1920x1080.mp4` | YouTube, presentations, events, a TV in the lobby |
| `appserv-film-1080x1920.mp4` | Reels, TikTok, Shorts and Stories |
| `appserv-film-1920x1080-web.mp4`, `appserv-film-1080x1920-web.mp4` | This site on computers and tablets, and links in emails |
| `appserv-film-1280x720.mp4`, `appserv-film-720x1280.mp4` | This site on phones, and chat apps |
| `appserv-film-sound.wav` | The soundtrack alone, for a version with a voice over |
| `poster-1920x1080.jpg`, `poster-1080x1920.jpg` | Thumbnails |

The words are on screen, so the film works with the sound off. The models, the labels on the products, the music and every sound were made for AppServ, with no stock footage, samples or paid licences. The typefaces are the ones on the site, Mona Sans and Geist Mono, under the SIL Open Font License, which allows commercial use.

To change it, edit `studio/film/`. `timeline.js` holds the time of every event for both the picture and the soundtrack, `story.js` the shots and the words, `finale.js` the last shot, and `sound.py` the music. Then, in `studio/`:

```
node film.mjs still 26 still.png         # one moment, in seconds
node film.mjs sheet 0 60 1 sheet.jpg     # one small picture a second; add --format tall for the vertical film
node film/make.mjs                       # the whole film, both shapes
```

`make.mjs` needs a graphics card, ffmpeg, and Python with NumPy, and takes about half an hour on an RTX 4060. It keeps finished parts in `studio/film/parts/` and carries on from there if it is interrupted, so delete that folder after a change to the picture. Add `--sound new` after a change to the soundtrack.

### On the site

The "Watch the film" button in the first section opens the film in a player. A wide window gets the widescreen film and an upright one gets the vertical film. Phones get the copies that are half the size. Until someone opens the player, the page loads only the still in the button, 4 KB.

`npm run build` copies the four site files from `brand/film/` into `dist/`, which makes that folder about 61 MB. The host has to answer range requests, as most do. Without them Safari does not play video and the timeline cannot jump ahead.

After a change to the film, run `python web-images.py film` in `studio/` for the still and the short clip that plays when the button is pointed at. The text that screen readers get in place of the film is at the end of the player in `src/components/Film.tsx`.
