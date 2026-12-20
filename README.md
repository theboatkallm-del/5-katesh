# Pesëkatëshi online

Loja shqiptare me letra për 4 lojtarë: 5 kate, secili me Minuset dhe Shtatat. Luhet individualisht ose me ortak (lojtari përballë), me shokët online ose kundër kompjuterit.

## Rregullat që zbaton loja

- **5 kate.** Çdo kat ka një lojë Minuse dhe pastaj një lojë Shtata. Lojtari që fillon zgjidhet me short në katin e parë, pastaj lëviz një vend në drejtim të akrepave të orës.
- **Minuset.** 13 duar. Hapet me çfarëdo letre, lulja duhet ndjekur kur e ke, pa atu, asi më i madhi. Derri K♠ −16, çdo çupë −4, çdo kupë −2 (Q♥ −6), çdo dorë e marrë +2. Gjithsej −32 në çdo lojë.
- **Shtatat.** Çdo lule hapet me shtatën dhe zgjatet pa kapërcime në të dy anët: A, 2 … 7 … Q, K. Je i detyruar të hedhësh kur mundesh. Kur s'ke letër, merr një nga lojtari para teje, që zgjedh vetë cilën letër të japë, dhe radha jote mbaron. Pikët sipas radhës së mbarimit: +32, +16, +8, +4.
- **Me ortak** luajnë vendi 1 me 3 dhe vendi 2 me 4; pikët e ortakëve mblidhen.

## Si është ndërtuar

| Pjesa | Skedari | Çfarë bën |
|---|---|---|
| Rregullat | `shared/rules.js` | Pikët, letrat e lejuara, lojtari kompjuter. I njëjti kod për serverin dhe faqen. |
| Dhoma | `server/room.js` | Mban lojën, kontrollon çdo hedhje, kohëmatësit, rilidhjen. |
| Serveri | `server/index.js` | Shërben faqen dhe lidhjet WebSocket. |
| Faqja | `public/` | Hyrja, dhoma e pritjes, tavolina. |
| Testi | `test/sim.js` | Luan 40 lojëra të plota me kompjuterë (individualisht dhe me ortak) dhe kontrollon rregullat. |

Serveri është i vetmi që di të gjitha letrat. Çdo lojtar merr vetëm dorën e vet dhe numrin e letrave të të tjerëve.

## Ta nisësh në kompjuter

Duhet Node.js 18 ose më i ri.

```powershell
npm install
```

```powershell
npm start
```

Pastaj hap http://localhost:3000.

```powershell
npm test
```

## Ta vendosësh në internet (Render)

1. Hidhe këtë dosje në një depo të re në GitHub.
2. Te https://render.com krijo një **Web Service** të ri dhe zgjidh depon.
3. Vendos:
   - Build command: `npm install`
   - Start command: `npm start`
   - Health check path: `/health`
4. Render jep një adresë si `https://pesekateshi.onrender.com`.

Në planin falas serveri fle pas 15 minutash pa lojtarë dhe hapja e parë zgjat rreth një minutë.

## Aplikacioni Android

1. Te `mobile/server.json` vendos adresën e serverit, p.sh. `"url": "https://pesekateshi.onrender.com"`.
2. Ngarkoje te GitHub. `.github/workflows/android.yml` e ndërton APK-në vetë.
3. Te skeda **Actions**, te ndërtimi i fundit, poshtë **Artifacts**, shkarko `pesekateshi-apk`.

| Skedari | Çfarë bën |
|---|---|
| `mobile/capacitor.config.json` | Emri i aplikacionit dhe identifikuesi `al.lojapesekateshi.app` |
| `mobile/build-www.mjs` | Kopjon faqen dhe shkruan `config.js` me adresën e serverit |
| `mobile/assets/logo.svg` | Ikona; kthehet në PNG dhe në të gjitha madhësitë gjatë ndërtimit |
