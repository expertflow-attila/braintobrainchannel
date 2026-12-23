# braintobrainchannel.com

Abbas Anna Anoir weboldala. Három statikus oldal és egy kis szerveroldali függvény, amely az AI-asszisztens kérdéseit továbbítja.

## Mi hol van

| Hely | Mi ez |
| --- | --- |
| `public/index.html` | Főoldal |
| `public/neurolab/index.html` | NeuroLab, benne az AI-asszisztens, a felmérés és a betegségatlasz |
| `public/kviz/index.html` | Kvíz |
| `public/js/brain-hero.js` | Az agyat kirajzoló pontfelhő, mindhárom oldal ezt használja |
| `public/brain/` | Az agy pontjainak adata (forrása és licence a `LICENSE.txt` fájlban) |
| `public/images/` | Képek, logók |
| `api/chat.js` | Az AI-asszisztens szerveroldali része |
| `vercel.json` | A Vercel beállításai (a `public` mappa a kiszolgált oldal) |

Építési lépés nincs. Amit a `public` mappában átírsz és feltöltesz a GitHubra, azt a Vercel néhány másodperc alatt élesíti.

## Az AI-asszisztens beállítása

Az asszisztens három szolgáltató bármelyikével működik, a saját kulcsoddal. Elég egyet beállítani, a kódhoz nem kell nyúlni.

| Szolgáltató | Hol kérsz kulcsot | A változó neve a Vercelen |
| --- | --- | --- |
| OpenAI (a ChatGPT modelljei) | https://platform.openai.com → API keys | `OPENAI_API_KEY` |
| Anthropic (Claude) | https://console.anthropic.com → API Keys | `ANTHROPIC_API_KEY` |
| Google (Gemini) | https://aistudio.google.com → Get API key | `GEMINI_API_KEY` |

1. Kulcs kérése a választott szolgáltatónál, és ott a számlázás beállítása.
2. A Vercel-projektben Settings → Environment Variables → új változó a fenti néven, értéke a kulcs.
3. Új telepítés indítása (Deployments → a legfelső sor → Redeploy), hogy a változó érvénybe lépjen.

Fontos: a ChatGPT-, Claude- vagy Gemini-előfizetés nem tartalmaz API-használatot. Az API-kulcs külön fiókban készül, és a használat külön, forgalom alapján fizetendő. Egy ilyen asszisztensnél ez beszélgetésenként jellemzően fillérekben mérhető.

Szolgáltatót váltani úgy lehet, hogy a régi kulcs változóját törlöd, az újat felveszed, és újratelepítesz. Ha egyszerre több kulcs van beállítva, az `AI_PROVIDER` változó dönt (`openai`, `anthropic` vagy `gemini`).

Nem kötelező változók:

| Név | Mire való | Alapérték |
| --- | --- | --- |
| `AI_PROVIDER` | Melyik szolgáltató válaszoljon, ha több kulcs is be van állítva | amelyiknek van kulcsa |
| `OPENAI_MODEL` | Melyik OpenAI-modell válaszoljon | `gpt-5.6-luna` |
| `GEMINI_MODEL` | Melyik Gemini-modell válaszoljon | `gemini-3.8-flash` |
| `ANTHROPIC_MODEL` | Melyik Claude-modell válaszoljon | `claude-sonnet-5-6` |
| `ANTHROPIC_EFFORT` | Mennyit gondolkodjon a modell válasz előtt (`low`, `medium`, `high`), vagy `off`, ha a választott modell nem ismeri ezt a beállítást | `low` |
| `ALLOWED_ORIGINS` | További címek, ahonnan az asszisztens hívható, vesszővel elválasztva | nincs |

A kulcs soha nem kerül a böngészőbe és ebbe a tárolóba sem.

**Állíts be havi költési plafont a választott szolgáltató fiókjában (Billing → Limits). Ez a valódi védelem.** A függvény emellett megnehezíti a visszaélést: csak a saját oldaladról érkező kérést fogad el, az asszisztens utasításait és a modellt a szerver rögzíti, a válasz hosszát korlátozza, és egy címről tíz perc alatt legfeljebb 20 kérdést enged át. Ezek a böngészőből érkező forgalomra megbízhatók, de aki szándékosan, programból hamisítja a kérést, az megkerülheti őket, ezért kell a plafon.

A kvíz megosztási linkje és a főoldal két előnézeti képe a `braintobrainchannel.com` címet használja, ezért csak akkor működnek, ha az oldal ezen a címen él.

A szolgáltatók időnként kivezetik a régi modelleket. Ha az asszisztens egyszer csak nem válaszol, nézd meg a szolgáltató aktuális modell-listáját, és írd be a nevet a megfelelő `…_MODEL` változóba.

Ha nincs kulcs beállítva, az oldal többi része ugyanúgy működik, csak az asszisztens ír hibaüzenetet.

## Szerkesztés AI-eszközzel

A tároló megnyitható Claude Code-ban vagy Codexben. Kérhető például így: „A főoldalon a Publikációk közé vedd fel ezt a cikket …”. A változtatás a GitHubra feltöltve (commit és push) kerül ki az éles oldalra.

## Helyi megnézés

```
cd public
python3 -m http.server 8000
```

Utána a böngészőben http://localhost:8000. Az AI-asszisztens helyben nem válaszol, mert a szerveroldali függvény csak a Vercelen fut.
