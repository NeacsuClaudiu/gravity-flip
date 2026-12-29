# Gravity Flip — rezumat sesiune & handoff

_Ultima actualizare: 2026-12-29 (animația claw machine refăcută, după 1.6)_

Document de predare pentru o sesiune nouă. Deschide-l sau atașează-l la începutul următoarei conversații ca să continui de unde am rămas.

---

## Fișiere (toate în `D:\Descarcari\gravity-flip\`)

| Fișier | Ce e |
|---|---|
| `gravity-flip.html` | **Jocul** (un singur fișier HTML + canvas, tot codul inline). Deschide-l în browser ca să te joci. |
| `gravity-flip.backup.html` | Copie de siguranță a versiunii finale. |
| `gravity-flip-REZUMAT.md` | Acest document. |

Copie găzduită (jucabilă + descărcabilă): artifactul „gravity-flip-joc". Rezumat găzduit: artifactul „gravity-flip-rezumat".

Jocul folosește `window.storage` (Claude artifact storage) pentru salvare/clasament. Local (deschis direct în browser) rulează normal, dar salvarea nu persistă între reîncărcări.

---

## Ce am făcut în această sesiune

Am pornit de la jocul existent (~1740 linii, temă neon, vibe Geometry Dash) și l-am modernizat + i-am refăcut sistemul de skinuri, **fără să stric nicio mecanică**.

### 1. Mecanicile — păstrate intacte
Flip de gravitație (un tap = schimbă gravitația), spikes + pereți cu gap, monede + diamante rare, portaluri cu 4 efecte, combo, powerups (magnet / scut / slowmo), moduri (endless / daily seeded / 30 niveluri), misiuni, realizări, clasament zilnic, sistemul de salvare, personaje + raritate.

### 2. Modernizare vizuală (neon)
- Fundal cu gradient mai bogat + **stele parallax pe 2 straturi** + **puls pe ritm** + **vignetă** pentru adâncime.
- **Grilă în mișcare pe podea/tavan** + margini neon cu glow (feel Geometry Dash).
- **Glow neon pe personaj.**

### 3. Mașina „BALL CLAW" (înlocuiește ecranul vechi de lăzi)
- Cabinet neon cu titlu „BALL CLAW", buton START, panou cu șanse (COMUN 70% / RAR 25% / LEGENDAR 5%).
- **Toate bilele = capsule tip pokémon** (jumătate colorată sus, jumătate albă jos, bandă neagră + buton central) — la fel ca cea extrasă.
- **Grămadă 3D densă**: ~48 de capsule pe 7 rânduri suprapuse, sortate spate→față, cu adâncime (rândurile din spate mai mici și mai închise).
- **Gheara intră în morman și scoate DOAR una**; restul rămân (gol pe crestet). Capsulele din față îi acoperă degetele cât e băgată (ordine desen: back → gheară → front), ca să pară că sapă în interior.
- Flux: monede → gheara coboară în morman → prinde o capsulă → o ridică drept în sus → capsula se deschide → **reveal skin** (echipat automat dacă e nou, refund în monede dacă e duplicat).

### 4. Skinuri noi (6)
`Slime`, `Pixel` (comune), `Ember`(foc), `Dragon` (rare), `Crystal`(cristal), `Rainbow`(curcubeu, animat) — legendare. Intră în pool-ul mașinii și în galeria din meniu.

---

## Decizii confirmate (NU le schimba fără să întrebi)

- **Temă neon/dark peste tot** — varianta pastel a fost respinsă explicit.
- **Un tap = schimbă gravitația.** FĂRĂ jetpack „ține apăsat = zbor" (respins). Powerups existente sunt considerate suficiente ca stil „Jetpack Joyride".
- Numele mașinii: **„BALL CLAW"**.
- Bilele din mașină: **capsule tip pokémon**, toate la fel ca cea extrasă.

---

## Unde e codul relevant (în `gravity-flip.html`)

- `CHARS` (lista de personaje) + `drawCharCentered()` (are un `case` per skin, inclusiv cele 6 noi).
- `openCrate()` — alege skinul random pe raritate, scade costul, gestionează duplicate.
- `buildCratePile()` — grămada de bile (2026-12-29): **3 straturi** (spate mai mic/mai sus/mai întunecat, mijloc cu bila-premiu, față), ~360 de bile, cu vârf bombat. Bilele care nu se mișcă se desenează o singură dată pe câte un canvas ascuns pe strat (`pileCache`, ~10 ms o dată, apoi ~0,3 ms/frame); doar cele de lângă gheară (~20) se redesenează.
- `renderCrate()` — desenează mașina CAPSULE CLAW: cabinetul, straturile grămezii (spate → mijloc → premiu + gheară → față, deci bilele din față acoperă degetele), împingerea bilelor (`placed`), apoi bila adusă în fața ecranului (`drawFrontBall`) și cardul de reveal după `CRATE_T`.
- `drawCrateBox()` — desenează o **capsulă pokémon** (param `openAmt` 0..1 = deschidere).
- `drawClaw()` — gheara neon violet cu 2 degete.
- `drawFrontBall()` — bila mare din fața ecranului: crăpătură de lumină pe mijloc (suspans), apoi se deschide cu lumină în culoarea rarității + raze.
- Fazele (secunde, constanta `CT`): stă `<0.3` → intră în grămadă `<1.15` (bilele se dau la o parte) → strânge `<1.55` (tremură) → scoate bila `<2.45` (golul se umple) → bila zboară în fața ecranului și crește `<3.2` (ecranul se întunecă) → suspans, tremură, crapă `<4.4` → se deschide `<CRATE_T (5.1)` → card reveal (jumătățile ies din ecran). Tap = sare direct la card, fără sunetele de pe drum.
- `render()` — fundalul modernizat (parallax + puls + vignetă) + podeaua cu grilă/glow + glow-ul personajului.

---

## Stare & verificare

- Verificat **live** (server local): mașina cu mormanul 3D dens randează (~7000 px colorați), gheara extrage o singură capsulă (densitatea scade + capsula urcă), reveal-ul apare — **0 erori în consolă**.
- `node --check` pe scriptul final: **sintaxă validă**.
- Fișierul e curat (fără valori de test; `wallet: 0`).

Notă tehnică: tool-ul de preview suspendă animația când tab-ul e în fundal (`document.hidden`), iar screenshot-ul dă timeout pe canvas care animă continuu. Verificare fiabilă = eșantionare pixeli când tab-ul e vizibil + `node --check`.

---

## Idei pentru mai departe (neîncepute)

- Reglaj cost capsulă / șanse pe raritate.
- Alte skinuri / skinuri sezoniere.

---

## 2026-12-29 → 1.7 (versionCode 8, commit 918c9d4, trimis la review pe Production): mystery box, boss-i, streak, Gold Rush

- **Pe drum apare doar MYSTERY BOX.** Power-up-urile separate și portalurile au fost scoase; în locul lor apar cutii. Sacul vechi de power-up-uri și timerul portalurilor (`boxTimer`, `TUNE.boxEvery`) consumă `R()` la fel ca înainte, deci hărțile nivelurilor sunt identice (verificat 90/90).
- **Cutia** (`MYSTERY`) dă 14 rezultate: 7 bune (gold, shield, magnet, ghost, 2X coins, slow-mo, jackpot), de 2 ori din 3, și 7 blesteme, fostele efecte de portal (hyper speed, 2X gravity, turbo, upside down, mirror, low gravity, blackout; 3,5–6 s, `MYSTERY_BAD_T`). Blestemele se numără la vechea statistică „portals”: realizările au acum textul „Get N box curses” și „Survive a box curse”.
- **Boss-i:** în ENRAGED folosesc doar atacurile lor (`BOSS_BORROW` scos). Ordinea e la întâmplare, dintr-un sac amestecat (`nextBossIdx`, cu Math.random): toți 4 apar înainte să se repete și niciunul de 2 ori la rând, nici între runde. Asta e valabil și la nivelurile 10, 20…90, unde la fiecare încercare poate veni oricare din cei 4.
- **Combo x5 scos → STREAK.** Streak-ul numără bănuții luați la rând: la fiecare 10 primești +5 🟡, la fiecare 50 +25 (bonus în `extraCoins`, nu intră la stele). Se pierde când treci de un bănuț fără să-l iei (`missCoins`); diamantele nu contează. HUD: „STREAK N” / „STREAK LOST”.
- **Bănuți care nu puteau fi luați, refăcuți:** în culoarele `slab` (zidul lung mov) bănuții nu mai stau în aer pe mijloc. Acum e UN șir, lipit de o suprafață: culoar sus → pe tavan, culoar jos → pe podea, tunel → suprafața pe care aterizezi. Dacă alergi pe cealaltă suprafață, șirul rămas trece la tine (`followSlabCoins`). Rotorul are un singur bănuț, pe șina ta (înainte avea câte unul sus și jos). Niciun bănuț nu mai stă deasupra altuia (test pe ~7000 de bănuți).
- **Gold Rush:** în locul valului sinusoidal prin mijloc (imposibil cu flip-uri) sunt acum șiruri de câte 8 bănuți pe o șină. Între șiruri e o pauză cât un flip (`flipTime()`, ține cont de LOW/2X GRAVITY). Cât ține nu apar obstacole noi, iar niciun bănuț nu se pune lângă un obstacol rămas (`obstacleNear`). Un bot ia 100% din bănuți în 24 de combinații (telefon/PC × normal/low/2X/turbo × 3 viteze).
- **Teste:** `node scripts/test-maps.cjs <vechi.html> gravity-flip.html 1 90` compară obstacolele nivelurilor între două versiuni (vechea: `git show HEAD:gravity-flip.html`). `node scripts/test-gameplay.cjs gravity-flip.html` verifică cutia, boss-ii, streak-ul și Gold Rush (44 de verificări).
- **Copie de test cu bani infiniți:** `node scripts/make-test-coins.mjs` → `test-bani-infiniti.html` (în .gitignore, salvare separată).
- **Lag / încetinitor după reclamă (de verificat pe telefon, cere build nou):**
  - (1) Cât timp reclama acoperă jocul, stratul Cordova (de la cordova-plugin-purchase) apelează `webView.pauseTimers()`, care e global. `MainActivity` (generat de `scripts/patch-android.mjs`) repornește acum timerele (`onResume()` + `resumeTimers()`) la `onResume` și când fereastra își recapătă focusul.
  - (2) `loop()` nu mai taie timpul la 33 ms pe cadru, ceea ce transforma orice lag în încetinitor. În joc, timpul pierdut se recuperează în pași de ≤33 ms (maxim 0,1 s pe cadru); testat: la 10–20 cadre/s, distanța e aceeași ca la 60.
  - (3) Reclama următoare nu se mai încarcă imediat după ce o vezi, ci la moarte (rewarded în `die()`, interstitial la moartea următoare).
- **Diamantul rar (cubul cyan care se rotește)** valorează acum 5 bănuți (`GEM_COINS`), 10 cu 2X COINS, și arată un „+5 🟡” cyan care urcă (`floats`). La stelele nivelului contează tot ca 1 (restul merge în `extraCoins`). Înainte dădea 1 bănuț și nu se vedea ce face.
- **Poarta warp verde, redesenată (`drawWarp`):**
  - Intrarea e un portal-vârtej: miez întunecat cu gradient, dungi care se răsucesc spre centru, scântei trase înăuntru, inel plin și două inele punctate care se rotesc în sens opus, emițătoare metalice sus și jos, plus o săgeată spre șina opusă.
  - În cealaltă jumătate se vede ieșirea: portal-fantomă punctat, cu săgeți spre șina pe care aterizezi.
  - Când treci, intrarea se strânge într-o linie și dispare în 0,35 s (`o.usedAt`), iar ieșirea se aprinde scurt.
  - Mecanica, hitbox-ul și hărțile sunt neschimbate. Strălucire (`shadowBlur`) doar pe inelul intrării și la aprinderea ieșirii.
- **Boss-ul SENTINEL, ochiul (`drawSentinel`):** înainte ochiul se mișca sus/jos după jucător (±5 px, ieșea din vizor) și avea luciul alb în stânga-sus, deci nu era simetric. Acum e o migdală centrată pe axa dronei, cu nucleul alb în mijloc; la încărcarea atacului se deschide și se albește. Nu mai urmărește jucătorul.

### Lansarea 1.7 (2026-12-29)
- Commit `918c9d4`, NEîmpins pe GitHub (versiunea web de pe GitHub Pages e încă 1.6).
- AAB semnat (versionCode 8), urcat pe Production cu numele „Gravity Breach 1.7” și notele din `store-assets/release-notes-1.7.txt`. Trimis la review; managed publishing e oprit, deci se publică singur după aprobare (full rollout).
- La urcare, singurul avertisment: lipsește fișierul de deobfuscare (normal, nu folosim R8). Dispozitivele suportate sunt aceleași ca la 1.6.
- 1.6 era deja live (173 de țări).
- Descrierea din magazin e veche: 30 de niveluri, 15 skinuri, „Portal effects”, „Geometry Dash vibe”. Propunerea nouă e în `store-assets/description-1.7.txt`, NEaplicată.
