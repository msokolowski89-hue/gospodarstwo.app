# Zarządzanie gospodarstwem – kontekst projektu

Aplikacja do ewidencji pól, upraw i zabiegów agrotechnicznych gospodarstwa rolnego (34 pola, ok. 93 ha).
Odpowiadaj po polsku. Użytkownik nie jest programistą: tłumacz kroki prosto, komendy dawaj gotowe do wklejenia.

## Dwie wersje tej samej aplikacji

| Wersja | Gdzie | Dane |
|---|---|---|
| **GitHub Pages** (docelowa) | https://msokolowski89-hue.github.io/gospodarstwo.app/ – repo `msokolowski89-hue/gospodarstwo.app`, gałąź `main`, katalog główny | Firebase Firestore, projekt `gospodarstwo-720d7`, logowanie Google |
| **Artefakt claude.ai** (pierwsza wersja) | https://claude.ai/artifact/TAcudyTbptgv3EYPv11Y45 | baza artefaktu (capability `db`), edytowana narzędziem ArtifactData |

Źródłem jest `zrodla/claude-artifact.html` (wersja claude.ai: `window.claude.use("db")`, `user`, `downloads`).
`index.html` **generuje się** z niego skryptem `zrodla/build_www.py`. Skrypt podmienia start aplikacji na Firebase compat SDK 10.12.2 (logowanie Google, import i kopia JSON, `enablePersistence` do pracy offline).
Zmiany w aplikacji: edytuj `zrodla/claude-artifact.html` → `cd zrodla && python3 build_www.py` → commit → `git push`. Jeśli artefakt w claude.ai ma też dostać zmianę, opublikuj go ponownie pod tym samym URL.
Push wymaga tokenu GitHub z pęku kluczy macOS. Uruchamiaj go w panelu Terminal (`run_in_terminal`), bo w razie potrzeby użytkownik sam wpisuje dane logowania.

## Model danych (Firestore i baza artefaktu – identyczny)

- `pola/{slug}`: `nazwa, dzialki, ident, ha, klasa, ph, p2o5, k2o, analiza (YYYY-MM-DD), wlasnosc, uwagi`. Id to slug nazwy, np. `ae-zocha`.
- `uprawy/{poleId}_{rok}`: `pole, rok, uprawa, odmiana, status (Plan | W trakcie | Zrealizowane), siew, norma, zbior, plon, uwagi`.
- `zabiegi/{id}`: `data, rok, pole, rodzaj, typ, srodek, dawka, jedn, ha (null = całe pole), cena, bbch, pogoda, wykonawca, uwagi, N, P, K, S, Mg`. Przy siewie dodatkowo `gatunek, odmiana, rosliny: [{gatunek, odmiana, dawka}]`. Zabiegi z eAgronom mają id `ea-RRRR-NNN`.

Stado krów (zakładki Stado, Rozród, Mleko i pasze, Leczenie; lista kolekcji w stałej `COLS`, stado w `HERD_COLS`):
- `krowy/{slug kolczyka}`: `kolczyk, nr (nr w oborze), imie, status (Dojna | Zasuszona | Jałówka | Cielę | Byk / opas | Sprzedana | Padła), urodzenie, rasa, grupa, laktacja, wycielenie, matka, ojciec, uwagi`.
- `rozrod/{id}`: `krowa, data, typ (Ruja | Inseminacja | Badanie cielności | Zasuszenie | Wycielenie | Poronienie), buhaj, wynik (Cielna | Niecielna), cielKolczyk, cielPlec, przebieg, uwagi`. Nowe wycielenie podbija laktację, ustawia status Dojna i zakłada cielę w kartotece; zasuszenie ustawia status Zasuszona.
- `mleko/{krowa}_{data}`: `krowa, data, litry, tluszcz, bialko, scc`.
- `leczenie/{id}`: `krowa, data, koniec (ostatnie podanie), choroba, lek, dawka, karMleko, karMieso (dni), lekarz, uwagi`. Karencja liczona od `koniec` (albo `data`).
- `ustawienia/stado`: `tmrLitry, litrNaKg, maxKg, krok, tmr: [{nazwa, kg}]`. Forte Etos na stacji = (mleko − tmrLitry) ÷ litrNaKg, maks. maxKg. Etos podstawa 6 kg/krowę w TMR.
- Terminy: badanie cielności +35 dni od inseminacji, wycielenie +282, zasuszenie 60 dni przed wycieleniem, ruja co 21 dni, inseminacja od 50 dni po wycieleniu.
- Reguły Firestore muszą wymieniać nowe kolekcje (wzór w `firestore.rules`). Bez nich pola działają, a zakładki stada pokazują komunikat o braku dostępu.

## Zasady dziedzinowe (ustalone z użytkownikiem)

- **Sezon** zapisuje się jako rok zbioru (`rok`), a wyświetla jako `rok-1/rok`, np. 2026 → „2025/2026”. Oziminy siane jesienią należą do następnego sezonu.
- **Siew** (Siew uprawy głównej, Siew agregatem uprawowo-siewnym, Siew międzyplonu, Sadzenie): siew od lipca dostaje automatycznie następny sezon. Formularz ma listę roślin (gatunek, odmiana, norma), a normy się sumują. Siew uprawy głównej może zapisać też uprawę pola (pole wyboru „Zapisz też jako uprawę”).
- **Rodzaje zabiegów** mają nazwy jak w eAgronom (Oprysk, Nawożenie, Rozlewanie gnojowicy/gnojówki/pofermentu, Rozrzucanie obornika, Siew uprawy głównej…). Typ środka (Herbicyd, Adiuwant, Nawóz mineralny stały, Nawóz naturalny płynny, Nasiona…) jest w osobnym polu `typ`.
- **Azot z nawozów naturalnych** (limit 170 kg N/ha średnio w gospodarstwie) liczy funkcja `isOrganic`: rodzaj, typ lub środek zawiera gnojowica/obornik/naturalny/poferment.
- Uprawy wieloletnie (TUZ, trawy, mieszanki traw, lucerna, koniczyna) nie dostają ostrzeżenia „ta sama uprawa po sobie”.
- Tabele Pola, Uprawy, Zabiegi i Podsumowanie da się sortować (nagłówki i lista „Sortuj”, ustawienie zapamiętane w localStorage).

## Import z eAgronom

Eksport „crop protection plan” (.xls, jeden arkusz na pole, wiersz 0 to „Sezon RRRR/RR”, zabiegi od wiersza 15).
Parser: `zrodla/import_eagronom.py` (wymaga `xlrd`). Ustalenia:
- Część pól miała w sezonie 2024/25 inne nazwy w eAgronom („Żuk 1” → Y - Żuk 1, „Zocha” → AE…). Dopasowuj je po numerach działek.
- Chmielowe-1 i Chmielowe-2 to dziś jedno pole AH.
- Działki Krahlowe (174, 175) użytkownik kazał pominąć.
- Zawsze najpierw sprawdź, czy plik nie jest duplikatem już wgranego sezonu (`cmp`).

## Wgrane dane (stan na 2026-11-04)

Sezony 2024/2025 (30 upraw, 39 zabiegów), 2025/2026 (34 uprawy, 117 zabiegów) i 2026/2027 (plan plus siew pszenżyta Borowik C2 z 04.11.2026 na 8 polach).
Stado (2026-11-05) zaimportowane z SOL Zeto (sol.zetosoftware.pl, program oceny użytkowości): 57 krów (51 dojnych, 6 zasuszonych) i 78 jałówek, ostatnie krycia z buhajami (`rozrod/sol-ins-{id}`), stan cielności jako badanie z przybliżoną datą (`rozrod/sol-bad-{id}`), próbny udój z 15.10.2026 (`mleko`). Status rozrodu z SOL jest w `uwagi` („SOL: Nie kryć” wyłącza przypomnienia o kryciu). SOL ma REST `rest/solZwierzeFinderService/fu400WyszukajZwierzeta` (lista KROWY/JALOWKI z datami urodzenia, statusProdukcyjny, wynikami próby).
Pełna kopia: `~/Documents/gospodarstwo-dane.json`. Plik jest poza repozytorium, bo repozytorium jest publiczne i nie może zawierać danych gospodarstwa.
Reguły Firestore z adresem użytkownika: `~/Documents/gospodarstwo-reguly-firestore.txt` (w repo jest wzór `firestore.rules`).

## Otwarte sprawy

- Pole K - Zygmuntowie: eAgronom podaje raz działkę `32/2`, raz `32`. Użytkownik nie rozstrzygnął, w aplikacji jest `32/2`.
- Analiza gleby (P₂O₅ 159,1, K₂O 222,9) jest identyczna dla wszystkich pól, prawdopodobnie to średnia z eAgronom.
- Brak cen środków, plonów i dat zbioru, więc koszty są puste.

## Obora (aplikacja na iPhone'a, katalog `obora/`)

Osobna aplikacja (PWA) pod adresem https://msokolowski89-hue.github.io/gospodarstwo.app/obora/, dodawana do ekranu głównego iPhone'a. Działa bez internetu: pliki trzyma `obora/sw.js`, dane `enablePersistence` Firestore.
To jest **główna baza krów** (decyzja użytkownika z 31.12.2026). Nie korzysta z kolekcji `krowy` i `rozrod` aplikacji polowej.

- `obora_sztuki/{pełny numer kolczyka}`: `g (krowa | jalowka), n (nazwa), stan (rozród), krycie, buhaj, wyc, zas, ur, lak, mleko, lks, uw, ubyla (true = nie pokazuj)`. Daty RRRR-MM-DD, brak = "".
  `g` może też być `byczek` (bez `stan` i bez rozrodu). Pola dodatkowe: `spr` (true = na sprzedaż), `matka` (kolczyk). Zakładka Krowy = `g: krowa`, zakładka Jałówki = reszta.
- `obora_zadania/{id}`: `kal (wet | zab), typ (usg | kontrola | wizyta | hormon | insem | inne), data, pora (rano | wieczor | ""), kolczyk, zwierze, co, uwagi, done, doneData, created`.
- `obora_dziennik/{id}`: `data, kolczyk, zwierze, zd, opis, zr, created`.
- W `obora_dziennik` są też: `zd: Notatka` (treść w `opis`), `zd: Próba mleka` (`mleko, tl, bi, lks`; karta pokazuje najnowszy wynik każdego pola), `zd: Poronienie` oraz bank nasienia.
- Bank nasienia: wpisy `zd: Bank nasienia` z polami `typ (stan | dostawa), buhaj, seks, ile, wie (wieszak)`. Liczbę słomek liczy `bank()`: ostatni `stan` plus późniejsze dostawy minus późniejsze `zd: Pokrycie` z tym samym `buhaj` i `seks` (kolejność według `created`). Nie zapisuj liczby osobno. Źródło stanów: SOL → Bank nasienia.
- Terminy: USG 30 dni po kryciu, wycielenie +280, zasuszenie 42 dni przed wycieleniem (inne niż w aplikacji polowej).
- Schemat hormonu (użytkownik, 31.12.2026): krowa 72 godziny po podaniu (ta sama pora), jałówka 60 godzin (rano → wieczór za 2 dni, wieczór → rano za 3 dni) ma USG u weterynarza, który decyduje: ponowny hormon albo inseminacja. Odhaczenie hormonu samo zapisuje wizytę (funkcja `po`), okno `pohorm` zapisuje decyzję, a decyzja „inseminować” tworzy zadanie `typ: insem`, które zamyka wpis krycia.
- Zakładki: Kalendarz (dawne Weterynarz i Zabiegi razem), Krowy, Jałówki, Historia.
- Historia i cofanie: `zapisz()` po każdej zmianie dopisuje do `obora_dziennik` wpis `zd: Zmiana` z polami `opis, zw, kol, kols, nazwy, cof, cofa, kroki` (JSON: dodane, usunięte, zmienione pola przed i po). Cofnięcie (`cofz`, `lancuch`, `cofnieciePlan`) bierze ze sobą nowsze zmiany tych samych pól i samo jest zmianą, którą można odwrócić. Każdy zapis musi iść przez `zapisz()` i `dodaj/popraw/skasuj/wstaw/nowaSzt`, inaczej nie da się go cofnąć. Starsze wpisy bez kroków można tylko usunąć.
- Bus (użytkownik, 31.12.2026): USG 10 dni po podaniu, tak samo krowa i jałówka (`typ: bus`, funkcja `poZ`). „USG za 10 dni” po badaniu tworzy `USG kontrolne`. Po USG po hormonie, po Bus i kontrolnym otwiera się okno decyzji `pohorm` (`poH`).
- Leczenie = wpis `obora_dziennik` z `zd: Leczenie` i polami `choroba, lek, koniec (ostatnie podanie), karMleko, karMieso (dni, 0 = brak), uwL`. Karencja trwa do `koniec` + dni włącznie i liczy ją `zloz()` (`karM`, `karS`).
- Badania po wycieleniu nie robimy (użytkownik, 31.12.2026): aplikacja go nie planuje, a status `Do badania` nie tworzy zadania.
- Wizyta weterynarza = otwarte zadania `kal: wet` z tym samym dniem i porą. `typ: wizyta` to sam umówiony termin bez sztuk; nie liczy się jako zadanie i nie bywa zaległy.
- Tryb próbny (Menu): `db` zastępuje atrapa `probaDb` z kopią danych w pamięci i `localStorage` (`mo-proba`), działa też po ponownym otwarciu aplikacji, aż do „Zakończ próbę”. Każdy nowy zapis musi iść przez `db`, nigdy bezpośrednio przez `fdb`.
- `obora/index.html` edytuje się bezpośrednio. Po każdej zmianie plików podnieś `WERSJA` w `obora/sw.js`, inaczej telefon zostanie na starej wersji.
- Na `localhost` aplikacja łączy się z emulatorami Firebase (auth 9099, firestore 8080), nie z prawdziwą bazą.

### Aplikacja na iPhone'a (katalog `ios-obora/`)

Użytkownik chce zwykłej aplikacji, nie strony (decyzja z 31.12.2026): wgrywanej z Maca kablem przez Xcode na darmowym koncie Apple. Wygasa po 7 dniach i trzeba ją wtedy wgrać ponownie.
- Capacitor 9 (Node 24+): ekrany pochodzą z `obora/index.html`, składa je `ios-obora/zbuduj-www.mjs`. Różnice dla iPhone'a (logowanie Google, udostępnianie pliku) są w `ios-obora/src/natywna.js` jako `window.NATYWNA`.
- Zmiana ekranów: edytuj `obora/index.html`, potem `cd ios-obora && npm install && npm run sync`, na Macu `./zainstaluj-mac.sh`.
- Gałąź `obora-ios-mac` zawiera dodatkowo wynik `npm run sync` i potrzebne pakiety z `node_modules`, żeby Mac nie potrzebował Node.js. Nie łącz jej z `main`.
- Aplikacja w Firebase: „Obora iPhone”, `io.github.msokolowski89hue.obora`. `GoogleService-Info.plist` leży tylko na Macu, w `ios-obora/ios/App/App/`.
