# Uppfinnarlådan

Ett pusselspel för barn 4–8 år: kombinera två saker till något nytt, och använd
sedan uppfinningen. Nivåerna blir djupare ju längre man spelar.

## Det som tränas

`A + B = C`, och sedan `C + D = E`. Nivå 1–2 kräver en kombination, nivå 3–6
kräver att det man byggt används i nästa steg, nivå 7 har två grenar som möts
och nivå 8 är tre steg djupt med delar som inte passar alls. Regeln är densamma
hela tiden – bara trädet blir större.

## Filer

    public/index.html      sidan, SEO, JSON-LD, startskärm (injicerad av start_screen.py)
    public/styles.css      layouten, HUD, hyllan
    public/app.js          delarna (ritade i kod), recepten, nivåerna, inmatningen
    public/kort.png        katalogbild 1200×900 (skärmdump från live)
    public/og.png          delningsbild 1200×630
    make_assets.py         ikoner, og.png, manifest, robots, sitemap
    deploy/nginx.conf      statisk servering på 8080

## Köra lokalt

    python3 -m http.server 8441 --directory public

## Ändra nivåer

Recepten ligger i `RECEPT` i `public/app.js` och nivåerna i `NIVÅER` (vilka delar
som ligger på bänken). Antalet prickar i HUD:en räknas fram av
`kvarvarandeSteg()` – lägg till en nivå och prickarna stämmer automatiskt.
Nya delar behöver en ritfunktion i `RITA` och ett namn i `DELAR`.

## Viktigt vid deploy

Hela sajten ligger i `public/`, eftersom `COPY public/ /usr/share/nginx/html/`
annars blandar in sig i nginx förvalda html-katalog och man får
"Welcome to nginx!" på `/`.

## Play it

**https://uppfinnarladan.skolappar.org/** – free, no account, works on a tablet, a phone and a computer.
In the catalogue: https://www.skolappar.org/app/583ac7cc-fad3-4c35-98e3-34fe22f7a4f1

> Dra ihop två saker och se vad de blir – och använd sedan uppfinningen för att bygga vidare. Åtta nivåer som blir djupare ju längre man spelar.

## About Skolappar

[Skolappar](https://www.skolappar.org) (formerly skolappar.com) is a free catalogue of learning apps for
children, made by parents who build apps for their own children with their AI agents. The apps are open
source: free to play, free to share and free to build on.

## Build your own

Connect your AI agent (Claude, ChatGPT, Hermes, Cursor …) to **`https://www.skolappar.org/mcp`**. It gets the
build guide, ready-made starters, Kotten the mascot and the checks, and it submits the finished app for review.

Publish the app wherever you like:

- **[Shipholm](https://shipholm.com)** is made for it – your agent publishes in one step, a push to `main` is
  the deploy, it runs in Europe and small apps are free. It also gives the app recorded Swedish voices,
  pictures in Skolappar's style and AI of its own.
- **Vercel, Netlify** or any other web host works just as well – Skolappar only needs a public https address.

## License

MIT – free to use, share and change. See [LICENSE](LICENSE).
