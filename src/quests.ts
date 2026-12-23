/** The words and the order of the story, in Polish. Domel remembers a campfire and that he is angry at Kamil, nothing else. */
import type { Extra, Line, Step } from './story'

const domel = (text: string): Line => ({ who: 'domel', text }), man = (text: string): Line => ({ who: 'man', text }), seat = (who: number, text: string): Line => ({ who, text })   // seat 0 plays the guitar
/** the couriers at the van by the playground: 0 has the bat, 1 counts the money, 2 has something in his belt */
const c = (n: 0 | 1 | 2 | 3 | 4 | 5, text: string): Line => ({ who: `c${n}`, text }), sz = (text: string): Line => ({ who: 'szelma', text })
const boss = (text: string): Line => ({ who: 'boss', text }), lizard = (text: string): Line => ({ who: 'lizard', text })
const kamil = (text: string): Line => ({ who: 'kamil', text }), jurek = (text: string): Line => ({ who: 'jurek', text }), kid = (n: 0 | 1 | 2, text: string): Line => ({ who: `k${n}`, text }), rockyta = (text: string): Line => ({ who: 'rockyta', text }), skinder = (text: string): Line => ({ who: 'skinder', text }), ghost = (text: string): Line => ({ who: 'ghost', text }), harnas = (text: string): Line => ({ who: 'harnas', text }), driver = (text: string): Line => ({ who: 'driver', text })

/** The first thing he says is the first clue: it never hurts after cheap beer. */
export const INTRO = [
  domel('Moja głowa... Było ognisko. Chyba.'), domel('Po tanim piwie nigdy mnie nie boli. Kocham tanie piwo.'), domel('Kamil tam był. I jestem na niego strasznie wkurzony.'), domel('Nie pamiętam za co. Ale na pewno było za co.'),
  domel('Ktoś mi wyciął piankę z siedzenia. Na pewno Kamil.'),
]
/** What lies on the table in garage 14, one paragraph after another. Nobody signed it. There must not be a question in it: see `confess`. */
export const LETTER = [
  'Domel,',
  'Skoro to czytasz, to wykopałeś mi drzwi. Nic nie szkodzi, i tak się zacinały.',
  'Znikam, zanim się ściemni. Boję się Kamila.',
  'Nie pamiętasz ostatniej nocy i nikt ci o niej nie powie. Będą mówić, że on jest w Bukowinie. Zapytaj ich, kto widział, jak odchodził.',
  'Weź niebieskie auto, bo ja się już w nim nie mogę pokazać. Stoi za garażami, na podwórku z kamerami i drutem kolczastym. Facet, który tam mieszka, nie ufa nikomu. Naciśnij dzwonek. Będzie cię wypytywał. Nie odpowiadaj jak normalny człowiek.',
  'Nie dzwoń do mnie. On słucha.',
  'Spal to.',
]
/** What fell out of a courier's jacket. */
export const WAYBILL = [
  'CIUCHEX KURIER EXPRESS 24h. List przewozowy nr 333/III.',
  'Nadawca: —',
  'Odbiorca: III. Tylko do rąk własnych.',
  'Adres: TOMASZOWO 2, działka 3. Osiedle Słoneczne, za szkołą.',
  'Zawartość: dokumenty. Gotówka. Dokumenty.',
  'Uwagi: etap weryfikacji. Nie pytać. Nie liczyć. Nie otwierać.',
  'Kierowca: Pat',
]
/** The board at the gate of the building site on plot 3. */
export const BOARD = [
  'TEREN BUDOWY. TOMASZOWO 2, DZIAŁKA 3.',
  'Obiekt: willa z trzema basenami. Etap III z III.',
  'Inwestor: ████████████',
  'Kierownik budowy: ████████',
  'Pozwolenie na budowę: etap weryfikacji',
  'Finansowanie: remont szkół w Żaganiu (dachy, okna, znowu dachy)',
  'Termin oddania: po weryfikacji.',
  'Osoby nieupoważnione zostaną zweryfikowane.',
]
/** At the buzzer: three questions of a man who trusts nobody. A normal answer is a wrong one. */
export const QUIZ: { ask: string; options: { text: string; says: Line[]; right?: true }[] }[] = [
  { ask: 'Ile gołębi jest prawdziwych?', options: [
    { text: 'Wszystkie', says: [man('WSZYSTKIE. Kto cię wychował? Gołębie?')] },
    { text: 'Jeden. Stefan.', says: [man('Stefan jest czysty. Zaglądałem do środka.')], right: true },
    { text: 'Żaden', says: [man('Jak to żaden? A Stefan? CO ZE STEFANEM?')] },
  ] },
  { ask: 'Kto rano wyłącza Księżyc?', options: [
    { text: 'Nikt', says: [man('Czyli co, wyłącza się SAM? Ty siebie słyszysz?')] },
    { text: 'Słońce', says: [man('Słońce w nocy śpi. Każdy to wie.')] },
    { text: 'Gazownia', says: [man('A kto płaci rachunek? MY.'), man('Dlatego gotuję na baterie.')], right: true },
  ] },
  { ask: 'Gdzie byłeś zeszłej nocy?', options: [
    { text: 'Nie pamiętam', says: [man('I dobrze. Kto pamięta, ten jest od nich.')], right: true },
    { text: 'W domu', says: [man('KŁAMIESZ. Mam cię na taśmie.')] },
    { text: 'Na Księżycu', says: [man('Niemożliwe. Był wyłączony.')] },
  ] },
]
export const GATE = {
  passed: [man('Trzy na trzy. Moja żona miała tylko dwa.'), domel('I gdzie teraz jest?'), man('W gazowni.')],
  test: [man('Jeszcze coś. Widzisz te trzy puszki na płocie?'), man('Strąć je. Ci z gazowni nie umieją rzucać.')],
  hits: [man('Jedna. Miałeś farta.'), man('Dwie. To wiatr.'), man('Trzy?! Dobra. Nie jesteś z gazowni.')],
  miss: [man('Śmiecisz mi tu. Doliczę ci to.'), man('Moja babcia rzuca lepiej. Nie żyje.'), man('No, dokładnie tak rzucają w gazowni.')],
  open: [man('Dobra, właź. Nie dotykaj płotu. I krasnala.')],
}
/** Looking through Szelma's binoculars: one clue, the questions it raises. */
export const CLUES: Record<'desks' | 'pools' | 'faces', Line[]> = {
  desks: [sz('Szkolne ławki? W willi? Po co?'), sz('Wiesz, że Żagań remontował w tym roku dachy szkół?'), sz('Trzy razy, te same dachy. Kto płaci trzy razy za jeden?')],
  pools: [sz('Trzy baseny? A kto pływa w trzech naraz?'), sz('A reszta kasy? Myślisz, że wożą ją żółte busy?'), sz('Gotówka, w paczkach, co noc, prosto tutaj. Ładnie, co?')],
  faces: [sz('Kto to jest? Przystojny, co? A gdzie nazwisko?'), sz('Najpierw osiedle, potem głosy? Trzy ruchy do przodu?'), sz('A potem? Żagań? Powiat? Warszawa? Kto go zatrzyma?')],
}
/** His notebook, on the way of the money. Three questions, six papers, one verification. */
export const CASE = {
  questions: [{ text: 'Kto płaci?', card: 'roofs' }, { text: 'Kto to wozi?', card: 'waybill' }, { text: 'Gdzie to jedzie w nocy?', card: 'palms' }],
  cards: [
    { id: 'tv', text: 'Telewizor starego Skindera' }, { id: 'roofs', text: 'Dachy szkół, remontowane trzy razy' }, { id: 'balloon', text: 'Balon pogodowy, który nim nie jest' },
    { id: 'palms', text: 'Zdjęcie: palmy przy pasie. Światła o 3:33' }, { id: 'waybill', text: 'List przewozowy 333/III. Kierowca: Pat' }, { id: 'pools', text: 'Trzy baseny. Jeszcze bez wody' },
  ],
  some: [sz('Coś mi tu nie gra. Tobie gra?'), sz('Postawiłbyś na to swój motor?'), sz('Jedno dobrze? Dwa? Wyglądam na takiego, co powie?')],
  right: sz('Zweryfikowane. Siedzę nad tym dwadzieścia lat, wiesz?'),
}
/** The only words of the night he does not remember. What Kamil said before is not heard. */
export const NIGHT: Line = domel('Mnie chujem??')
/** What the driver of the yellow van shouts when he is followed too closely. */
export const DRIVER = ['Co ty, mój cień?', 'Czytaj z tyłu: NIE ZBLIŻAĆ SIĘ.', 'Ja przed nikim nie hamuję!']
/** What is shouted from the beer truck while Domel rides behind it. */
export const TRUCK_LINES = {
  first: [harnas('W złote kółko wjezdzoj! Tam spadnie!')],
  caught: [harnas('Piknie!'), harnas('Hej! Zbójnicko krew!'), harnas('Łapies jak baca łowce!'), harnas('Hej, siup!')], half: [harnas('Połowa! Biydni juz cekajom!')], last: [harnas('Jesce jedno! Nie upuść!')],
  missed: [harnas('Krzywda! Piwo na asfalcie!'), harnas('Rękami łap, nie ocami!'), harnas('O, tego to juz nifto nie wypije.')],
  yellow: [harnas('Zółtyk nie rusoj! Same lecom!'), domel('Au. Moja głowa.'), harnas('Godołem: zółte ostaw!')],
  behind: [harnas('Kany jedzies?! Za ciynzarówkom!'), harnas('Młody! Piwo sie grzeje!')],
  lap: [driver('Coś mi się ta droga powtarza.')],
  /** he has no idea */
  driver: [driver('Coś lekko dziś idzie.'), driver('Kto mi tam skacze po pace?!'), driver('Czterdzieści skrzynek i spokój. Kocham tę robotę.')],
}
export const STEPS: Step[] = [
  {
    id: 'campfire', spot: 'campfire', label: 'Ognisko', goal: 'Znajdź ognisko', prompt: 'Naciśnij E, aby zapytać o Kamila', hint: 'Dym, za lasem na zachodzie.',
    near: seat(3, 'O, Domel! Ty żyjesz!'),
    lines: [domel('Gdzie jest Kamil?'), seat(1, 'Nie ma go. Poszedł, zanim zaczęło buczeć.'), seat(0, 'Stary, ty serio nic nie pamiętasz? Łał.'), domel('No nie. Nic.'), seat(4, 'Pewnie jest już w Bukowinie...'), domel('No to jadę do Bukowiny.')],
  },
  // a robber without mountains on top of a beer truck; he speaks as people do in Podhale
  {
    id: 'harnas', spot: 'truck', label: 'Droga do Bukowiny', goal: 'Jedź drogą do Bukowiny', prompt: 'Naciśnij E, aby zagadać do typa na skrzynkach', hint: 'Akacjową, na wschód. Coś tam stoi na drodze.',
    near: harnas('Psst! Młody! Tu, na górze.'),
    lines: [
      harnas('Cicho! Kierowca poseł po papierosy.'), domel('Kim ty jesteś?'), harnas('Harnaś, hej! Zbójnik. Bierem bogatym, dajem biydnym.'), domel('Tu nie ma gór.'), harnas('Dyć widzem. Ktosi mi je ukrod.'),
      driver('No, to wieziemy piwko do Bukowiny!'), harnas('Łojej, jedzie! Młody, na maszyne! Jo ciskom, ty łapies!'), domel('Tanie?'), harnas('Nojtańse!'), domel('To łapię.'),
    ],
  },
  {
    id: 'beers', spot: 'robber', label: 'Ciężarówka z piwem', goal: 'Łap piwo, które rzuca Harnaś', prompt: '', hint: 'Trzymaj się blisko ciężarówki. Złote kółko: piwo.', auto: true, from: 'harnas',
    lines: [
      domel('Co zrobicie z tymi piwami?'), harnas('Jak to co? Rozdamy!'), domel('Za darmo?'), harnas('Za dobre słowo. I za milcynie.'), domel('A żółte? Żółtych nie bierzesz?'), harnas('Zero procent? Ostaw.'),
      harnas('Po nik ludzie zabocujom, ze jo im cokolwiek doł.'), domel('Szukam Kamila. Szedł do Bukowiny.'), harnas('Nifto tędy nie seł. Ino hań kurtka lezy.'), harnas('Naści, na droge. Ino nikomu nie godoj.'), domel('Nareszcie ktoś normalny.'),
    ],
  },
  {
    id: 'jacket', spot: 'jacket', label: 'Droga do Bukowiny', goal: 'Zobacz, co leży na drodze', prompt: 'Naciśnij E, aby podnieść kurtkę', hint: 'Na południe od ciężarówki, na środku drogi.', sound: 'pocket',
    near: domel('Coś leży na drodze.'),
    lines: [domel('To kurtka Kamila.'), domel('Super. Dalej jestem wkurzony, ale mam kurtkę.'), domel('W kieszeni klucz. Numer 14.')],
  },
  {
    id: 'garage', spot: 'garage', label: 'Garaż 14', goal: 'Znajdź garaż 14', prompt: 'Naciśnij E, aby spróbować klucza', hint: 'Garaże są za blokami na Brzozowej.', sound: 'lock',
    lines: [domel('Pasuje. Przekręca się.'), domel('A drzwi ani drgną. Rygiel. Od środka!')],
  },
  {
    id: 'kick', spot: 'garage', label: 'Garaż 14', goal: 'Wejdź do garażu 14', prompt: 'Naciśnij E, aby wykopać drzwi', hint: 'Rygiel to tylko rygiel. Garaż 14.', sound: 'kick',
    lines: [domel('Halo?'), domel('Nikogo. Okno z tyłu otwarte.'), domel('O, list. Do mnie?')],
  },
  {
    id: 'letter', spot: 'garage', label: 'Garaż 14', goal: 'Przeczytaj list w garażu 14', prompt: 'Naciśnij E, aby przeczytać list', hint: 'List dalej leży na stole w garażu 14.', sound: 'paper', letter: LETTER,
    lines: [domel('Boi się Kamila? KAMILA?'), domel('Przecież on płacze na bajkach. W jasełkach gra owcę.'), domel('Dobra. Kamery i drut kolczasty, za garażami.')],
  },
  {
    id: 'gate', spot: 'gate', label: 'Dom z kamerami', goal: 'Znajdź podwórko z kamerami', prompt: 'Naciśnij E, aby zadzwonić', hint: 'Za garażami. Kamery, drut, niebieskie auto.', sound: 'buzz',
    near: man('Ktoś mi zostawił piwo pod bramą. Sprawdzam, czy tyka.'),
    lines: [man('Kto cię przysłał? Gazownia?'), domel('Nikt. Ja tylko po to niebieskie auto.'), man('Nie ma tu żadnego auta.'), domel('No przecież stoi.'), man('...'), man('Trzy pytania. Normalni odpadają.')],
  },
  {
    id: 'tins', spot: 'gate', label: 'Dom z kamerami', goal: 'Strąć trzy puszki z jego płotu', prompt: '', hint: 'Trzy puszki na płocie. Q rzuca butelką, klik też.', auto: true, lines: [],
  },
  {
    id: 'car', spot: 'car', label: 'Niebieskie auto', goal: 'Zabierz niebieskie auto', prompt: 'Naciśnij E, aby zabrać niebieskie auto', hint: 'Brama jest otwarta, a auto niebieskie.', sound: 'pocket',
    lines: [man('Czekaj. Ten twój kumpel. Kamera cztery nigdy nie śpi.'), man('Kurierzy za nim jechali. O, patrz.'), man('Te żółte busy są WSZĘDZIE.'), man('I koniec taśmy. Co noc to samo, o 3:33.'), man('Zadzwonisz do rządu, powiedzą: balon pogodowy. ZAWSZE.'),
      domel('Pełny bak i mapa Bukowiny. I nareszcie miękkie siedzenie.'), domel('Motor do bagażnika. Nie pytajcie jak.'), man('No jedź. I nie uśmiechaj się do kamery cztery.')],
  },
  {
    id: 'couriers', spot: 'van', label: 'Żółty bus', goal: 'Znajdź żółtego busa przy placu zabaw', prompt: 'Naciśnij E, aby zagadać do kurierów', hint: 'Żółty bus, przy placu zabaw. Żółtego nie przegapisz.',
    near: c(0, 'Paczek nie ma. Jedź, młody, jedź.'),
    lines: [
      domel('Ciuchex? To wy rozwozicie paczki?'), c(0, 'Rozwozimy. Czasem coś zabieramy.'), c(1, '...czterdzieści, pięćdziesiąt. Dziadek trzymał pod łóżkiem.'), c(0, 'Zamknij się, Pat.'), c(2, 'Ja nic nie mówiłem.'), c(0, 'Nie ty. Tamten Pat.'),
      domel('Szukam Kamila. Podobno go widzieliście.'), c(2, 'My w nocy byliśmy u Skindera. To znaczy, w pracy.'), domel('Czy to jest telewizor? W busie?'), c(1, 'To paczka. Dla Skindera. Wieziemy mu ją od niego.'),
      c(0, 'Prezes nie lubi pytań.'), domel('Jaki Prezes?'), c(2, 'No, Prezes. On jest wszędzie. W każdym busie.'), c(2, 'A to za paskiem to nie suszarka. Jasne?'),
      c(0, 'Koszulkę chcesz? Sodę? Nie? To idź, wleź na drzewo.'), domel('Na kartonie pisze SKINDER. A z tyłu laska dziadka.'), domel('Kurierzy, akurat.'), c(2, 'On widział karton.'), c(0, 'Brać go!'),
    ],
  },
  {
    id: 'shootout', spot: 'van', label: 'Żółty bus', goal: 'Znokautuj kurierów', prompt: '', auto: true, hint: 'F strzela. Nie stój: w szybkiego nie trafią.',
    lines: [c(1, 'Ugh... Prezes... cię... zweryfikuje...'), domel('Coś mu wypadło z kurtki.')],
  },
  {
    id: 'waybill', spot: 'waybill', label: 'Żółty bus', goal: 'Zobacz, co mu wypadło z kurtki', prompt: 'Naciśnij E, aby podnieść papier', hint: 'Papier przy żółtym busie, obok kurierów.', sound: 'paper', letter: WAYBILL,
    lines: [domel('Tomaszowo 2? Przecież jest tylko jedno.'), domel('Osiedle Słoneczne, działka 3. To za szkołą.')],
  },
  {
    id: 'szelma', spot: 'szelma', label: 'Tomaszowo 2', goal: 'Znajdź Tomaszowo 2', prompt: 'Naciśnij E, aby pogadać z facetem w żywopłocie', hint: 'Osiedle Słoneczne. Północny wschód, za szkołą.',
    near: sz('Psst! Tu, w krzaku! Do ciebie też strzelali?'),
    lines: [
      sz('Szelma. Dariusz Szelma. A kto tu jeszcze pyta?'), domel('Czemu siedzisz w krzaku?'), sz('Mam ci gadać czy wolisz popatrzeć? Weźmiesz lornetkę?'),
      domel('Co to w ogóle jest za miejsce?'), sz('Tomaszowo 2. Nowe, lepsze. Tylko dla kogo lepsze?'), sz('Spytaj ich o cokolwiek. Etap weryfikacji, tak powiedzą.'), sz('A kto weryfikuje weryfikatora, Domel? No kto?'), domel('Skąd wiesz, jak się nazywam?'),
      sz('A wiesz, co spadło na lotnisko? Czemu rząd mówi, że balon?'), domel('Bo to był balon?'), sz('Dlaczego nikt tu nie patrzy w górę? Czemu Kamil uciekał?'), sz('Może rzucisz okiem na działkę 3?'),
    ],
  },
  {
    id: 'villa', spot: 'villa', label: 'Działka 3', goal: 'Obejrzyj działkę 3', prompt: 'Naciśnij E, aby przeczytać tablicę budowy', hint: 'Działka 3 to budowa przy wjeździe do Tomaszowa 2.', sound: 'paper', letter: BOARD,
    lines: [domel('Kasa ze szkół, kasa od kurierów. I z tego trzy baseny.'), domel('I Kamil to zobaczył. Albo coś gorszego.')],
  },
  {
    id: 'choice', spot: 'villa', label: 'Działka 3', goal: 'Wybierz, co dalej', prompt: '', hint: 'Szelma i kasa, czy Kamil?', auto: true, lines: [],
    choice: [
      { text: 'Idź z Szelmą za kasą', branch: 'money', lines: [domel('Dobra, Szelma. Pokaż, gdzie idzie ta kasa.')] },
      { text: 'Olej willę, szukaj dalej Kamila', branch: 'kamil', lines: [domel('A co mnie obchodzą jakieś baseny.'), domel('Gdzie ty jesteś, Kamil?')] },
    ],
  },
  {
    id: 'follow', branch: 'money', spot: 'szelma', label: 'Szelma', goal: 'Wróć do Szelmy', prompt: 'Naciśnij E, aby zapytać Szelmę o kasę', hint: 'Szelma siedzi w żywopłocie naprzeciwko działki 3.',
    lines: [
      sz('Wróciłeś? Z ciekawości czy z nudów?'), sz('Mój notes. Trzy pytania, sześć kartek. Zweryfikujesz?'), sz('Kojarzysz magazyn na lotnisku? Kto tam trzyma palmy?'),
      sz('O, patrz! Czemu on teraz odjeżdża?'), domel('Jadę za nim.'), sz('A wrócisz? Ktoś stamtąd w ogóle wraca?'),
    ],
  },
  { id: 'hangar', branch: 'money', spot: 'hangar', label: 'Magazyn', goal: 'Jedź za żółtym busem', prompt: '', hint: 'Jedzie na lotnisko, do magazynu z palmami.', auto: true, lines: [] },
  // Kamil's way: Domel puts on his watch, asks those who saw him go, and walks what they tell as if he were Kamil
  {
    id: 'ask', branch: 'kamil', spot: 'campfire', label: 'Ognisko', goal: 'Wróć do ogniska', prompt: 'Naciśnij E, aby zapytać, co się naprawdę stało', hint: 'Zaczęło się przy ognisku. Wszyscy tam byli.',
    lines: [
      domel('Nie ma go w Bukowinie.'), seat(4, 'Mówiłem „pewnie”. Ja dużo rzeczy mówię.'), domel('Dobra, co tu się stało? Ale tak po kolei.'), seat(1, 'No, zabrałeś mu zegarek i wyrzuciłeś w pole.'),
      seat(0, 'Po dziadku był. Wiedziałeś o tym.'), seat(5, 'A rano jakiś zbójnik zostawił nam skrzynkę piwa. Za darmo!'), domel('Nie zmieniaj tematu. Gdzie Kamil poszedł?'), seat(3, 'W las. Pogadaj z tymi, co nie śpią po nocach.'),
    ],
  },
  {
    id: 'watch', branch: 'kamil', spot: 'field', label: 'Coś się świeci', goal: 'Znajdź zegarek w polu', prompt: 'Naciśnij E, aby podnieść zegarek', hint: 'Rzuciłem w tamtą stronę. Za ognisko, w trawę.',
    lines: [domel('„Dla Kamila, od dziadka”.'), domel('Stanął siedem po pierwszej.'), domel('Ponoszę go trochę. Oddam, jak się znajdzie.'), domel('Gdybym był Kamilem, uciekałbym. Przede mną.')],
  },
  {
    id: 'jurek', branch: 'kamil', spot: 'jurek', label: 'Człowiek z aparatem', goal: 'Znajdź tego, kto błyskał', prompt: 'Naciśnij E, aby zagadać do fotografa', hint: 'Błysk w lesie. Na wschód od ogniska, przed blokami.',
    lines: [
      jurek('Nie ruszaj się. To jej lepszy profil.'), domel('To jest kura.'), jurek('Jerzy. „Jurek”. Chodzę po świecie za kurami.'), domel('Nie widziałeś w nocy mojego kumpla?'),
      jurek('Robiłem kurze zdjęcie, a on mi wlazł w kadr.'), domel('Gdybym był Kamilem...'),
    ],
  },
  {
    id: 'kids', branch: 'kamil', spot: 'kids', label: 'Przemoknięte dzieciaki', goal: 'Znajdź trójkę dzieciaków na rowerach', prompt: 'Naciśnij E, aby pogadać z dzieciakami', hint: 'Koniec drogi za blokami. Dalej z nich kapie.',
    lines: [
      kid(0, 'Nam nie wolno mówić o wzgórzu.'), domel('O jakim wzgórzu?'), kid(1, 'O Wzgórzu Kammlera.'), kid(0, 'Po co to POWIEDZIAŁAŚ?'),
      domel('Kamila widzieliście? Niebieska kurtka, bez zegarka.'), kid(2, 'Tylko on się z nas nie śmiał.'), domel('Gdybym był Kamilem...'),
    ],
  },
  {
    id: 'rockyta', branch: 'kamil', spot: 'rockyta', label: 'Trzy psy', goal: 'Znajdź Rockytę i trzy psy', prompt: 'Naciśnij E, aby zagadać do Rockyty', hint: 'Trzy psy, jeden Rockyta. Na drodze między blokami.',
    lines: [
      rockyta('Luna, sit. Leon, sitz. Binladen, siad.'), domel('Każdy w innym języku?'), rockyta('Rockyta jestem. Tłumacz. Znam wszystkie języki.'), domel('Jak to wszystkie?'), rockyta('No wszystkie. Ludzkie, psie i te, co już ich nie ma.'), rockyta('Leon też zna niemiecki. Tylko udaje, że nie.'),
      domel('To co znaczy „etap weryfikacji”? Duchy tak mówią.'),
      rockyta('E, to nie po duchowemu. To po urzędowemu.'), rockyta('Czekają na pieczątkę. Od czterdziestego piątego.'), domel('A Kamila widziałeś?'), rockyta('Psy go pierwsze zobaczyły.'), domel('Gdybym był Kamilem...'),
    ],
  },
  {
    id: 'skinder', branch: 'kamil', spot: 'skinder', label: 'Stary Skinder', goal: 'Odwiedź starego Skindera', prompt: 'Naciśnij E, aby pogadać ze Skinderem', hint: 'Mały domek na południe od podwórka z kamerami.',
    lines: [
      skinder('Cicho. Wiadomości lecą.'), domel('Tu nie ma telewizora.'), skinder('No nie ma. Ale ja pamiętam, co było.'), domel('Kto go zabrał?'), skinder('Kurier. Wszedł mi do domu przez DOMOFON.'), domel('Przez domofon?'),
      skinder('Mówię „halo”, a on już stoi w kuchni!'), skinder('I każe mi nosić paczki. Ja nie jestem niewolnikiem!'), skinder('Dopiero jeden chłopak na nich nakrzyczał.'), skinder('Osiemdziesiąt lat mam. Nikt się za mną nigdy nie wstawił.'), domel('Gdybym był Kamilem...'),
    ],
  },
  {
    id: 'trail', branch: 'kamil', spot: 'gate', label: 'Dom z kamerami', goal: 'Zapytaj człowieka z kamerami', prompt: 'Naciśnij E, aby zadzwonić', hint: 'Garaż 14, potem kamery. On widział wszystko.',
    lines: [man('Wiem, po co przyszedłeś. 3:32, kamera jeden.'), domel('Pokaż.'), man('Tylko ci się nie spodoba.')],
  },
  // nobody looked up, and nobody looked behind the hen
  {
    id: 'pepper', branch: 'kamil', spot: 'rockyta', label: 'Trzy psy', goal: 'Poproś Rockytę o psy', prompt: 'Naciśnij E, aby poprosić o psy', hint: 'Psy znajdują ludzi. Rockyta ma trzy.',
    lines: [
      domel('Znajdą Kamila? To jego zegarek.'), rockyta('Binladen znajdzie kiełbasę w Niemczech.'), rockyta('Ktoś mu dziś ostrzygł ogon. I dalej ma obie ręce.'), domel('Kamil.'), rockyta('Kamil zaginął, Domel.'), domel('Wygodne.'),
      rockyta('Stał tutaj. A dalej nic. Ani w lewo, ani w prawo.'), domel('Co im jest?'), rockyta('Pieprz. Przemytnicy sypią go na psy.'), rockyta('Luna mówi, że spadł z góry.'), man('Z GÓRY! Mówię to od DZIESIĘCIU LAT!'), domel('Kurtka leżała na środku drogi. Też spadła?'),
      domel('A to? Leżało w garażu 14.'), rockyta('Dziwny list. Cała strona i ani jednego pytania.'), rockyta('Ktoś się strasznie pilnował.'), domel('Kto w nocy patrzy w górę?'), rockyta('Jurek. O ile siedzi tam kura.'),
    ],
  },
  {
    id: 'photos', branch: 'kamil', spot: 'jurek', label: 'Człowiek z aparatem', goal: 'Zapytaj Jurka, co widział w górze', prompt: 'Naciśnij E, aby poprosić o zdjęcia', hint: 'Jurek całą noc robił zdjęcia. W lesie, u kur.',
    lines: [
      domel('Całą noc robiłeś zdjęcia. Widziałeś coś w górze?'), jurek('W górze? Ja patrzę na kury.'), jurek('Wszyscy patrzą na kurę. Nikt nie patrzy za kurę.'),
      domel('Kocham tanie piwo. Nic mnie po nim nie boli.'), domel('Tylko po bezalkoholowym. Wtedy głowa mi pęka.'), jurek('A dziś rano jak głowa?'), domel('...'),
      // what happened to him there once: a can, two men, a car, half an hour, a storm
      domel('Raz już tak miałem. Na Wzgórzu Kammlera, nad rzeką.'), domel('Wypiłem jedno bezalkoholowe. Łeb mi pękał.'), domel('I wtedy z rzeki wyszło dwóch typów. W garniturach.'), domel('Pamiętam jeszcze, że wsiadałem do auta. I koniec.'), domel('Pół godziny mi wcięło. A potem już była burza.'),
      jurek('A puszka jaka była?'), domel('...Żółta.'), jurek('Idę trzeci raz dookoła świata, wiesz?'), jurek('Z dwóch pierwszych nie mam ani jednego zdjęcia.'), jurek('Masz, kompot. A żółtego nie ruszaj.'),
    ],
  },
  {
    id: 'confess', branch: 'kamil', spot: 'szelma', label: 'Szelma', goal: 'Zapytaj faceta w kapeluszu o garaż 14', prompt: 'Naciśnij E. Tym razem ty pytasz.', hint: 'Kapelusz, w czerwcu. W żywopłocie w Tomaszowie 2.',
    lines: [
      domel('To twój list. Cała strona i ani jednego pytania.'), sz('Jaki list?'), domel('Ten z garażu 14. Tym razem ja pytam.'),
      sz('Wiesz, gdzie on o świcie liczy kasę? Przy pasie startowym?'), domel('A jak ona się tam dostaje?'), sz('Co buczy nad blokami o 3:33? Czemu nikt nie patrzy w górę?'), sz('A jak ktoś spojrzy, kto mu mówi, że to balon pogodowy?'), domel('Rząd.'),
      sz('Cztery razy daliśmy się nabrać. Będziesz omijał puszki?'), domel('Mam kompot.'),
    ],
  },
  {
    id: 'radio', branch: 'kamil', spot: 'gate', label: 'Dom z kamerami', goal: 'Powiedz o tym człowiekowi z kamerami', prompt: 'Naciśnij E, aby zadzwonić', hint: 'Jeśli ktoś na to czekał, to on.',
    lines: [
      domel('Coś siada na długim bloku. Co noc, o 3:33.'), man('Duże? Okrągłe? BUCZY?'), domel('No.'), man('WIEDZIAŁEM! To ONI! Dzisiaj wracają po swoich!'), domel('A jak to zwykły balon?'), man('Tak mówi RZĄD. To NIGDY nie jest balon.'),
      man('Masz radio. Właź na dach i policz im oczy.'), domel('Po co?'), man('Parzyście: przyjaciele. Nieparzyście: UCIEKAJ.'),
    ],
  },
  { id: 'roof', branch: 'kamil', spot: 'roof', label: 'Długi blok', goal: 'Bądź na dachu długiego bloku o 3:33', prompt: 'Naciśnij E, aby wsadzić motor do windy', hint: 'Długi blok. Jest tam winda.', lines: [domel('Motor jedzie windą. Nie pytajcie jak.')] },
  { id: 'antennas', branch: 'kamil', spot: 'roof', label: 'Długi blok', goal: 'Przekręć trzy duże anteny na lotnisko', prompt: '', hint: 'Anteny z czerwonym światełkiem. Wystarczy podjechać.', auto: true, from: 'roof', lines: [] },
  { id: 'jump', branch: 'kamil', spot: 'roof', label: 'Długi blok', goal: 'Wskocz na balon', prompt: '', hint: 'Deski na końcu dachu. Pełny gaz.', auto: true, from: 'roof', lines: [] },
  // a man who was right for ten years does not stay at home
  {
    id: 'gnome', branch: 'kamil', spot: 'gnome', label: 'Krasnal', goal: 'Jedź do domu z kamerami. Szybko!', prompt: 'Naciśnij E, aby dotknąć krasnala', hint: 'Krasnal stoi na jego podwórku, przy bramie.',
    near: man('No WŁAŹ! Dotknij krasnala!'),
    lines: [
      domel('Kazałeś nie dotykać krasnala.'), man('Teraz MOŻESZ. Za czapkę. Mocno.'), domel('Co to tak buczy?'), man('Szambo.'), domel('To nie jest szambo.'), man('Dziesięć lat kopałem. Sąsiedzi myśleli, że to krety.'), domel('To jest RAKIETA.'), man('Sto osiem pralek. Wszystko na baterie.'),
      domel('I dokąd ty tym lecisz?'), man('Na Księżyc. Gazownia go co rano wyłącza.'), man('Ktoś musi wreszcie przypilnować włącznika.'), domel('A na czym to lata?'), man('Na Ciuchex Sodzie. Czterysta puszek. WSTRZĄŚNIĘTYCH.'), domel('...'), man('Masz dwanaście sekund. UCIEKAJ!'),
    ],
  },
  { id: 'launch', branch: 'kamil', spot: 'gnome', label: 'Rakieta', goal: 'UCIEKAJ!', prompt: '', hint: 'Dalej! Jeszcze dalej!', auto: true, from: 'gnome', lines: [] },
  { id: 'finale', branch: 'kamil', spot: 'hangar', label: 'Magazyn', goal: 'Jedź na lotnisko. Tam spadła pralka.', prompt: '', hint: 'Dym na niebie pokazuje drogę. Na lotnisko, na północ.', auto: true, lines: [] },
]
/** Before he goes, while he counts, and from above: what the boss is about to do can only be seen from up there. */
export const ROCKET: { call: Line[]; count: Line[]; liftoff: Line[]; singed: Line; wash: Line[] } = {
  call: [man('MŁODY! Rzuć wszystko i PRZYJEŻDŻAJ!'), domel('Jadę do magazynu.'), man('Magazyn poczeka. KSIĘŻYC NIE!')],
  count: [man('Dwanaście! Jedenaście! Gdzie są pasy?!'), man('Sześć! Pięć! Stefan, ZOSTAW to!'), man('Trzy! Dwa! Co się mówi po jeden?!')],
  liftoff: [
    man('LECĘ! Młody, JA LECĘ!'), domel('Nie pytajcie jak.'), man('Wszystko widać! Szkoła DALEJ nie ma dachu!'), man('I lotnisko widzę. Tam się świeci. Młody...'), man('Stoi trzydzieści żółtych busów. Ładują puszki!'), domel('Dokąd one jadą?'),
      man('Mają kartki na szybach. Żagań. Zielona Góra. WARSZAWA!'), domel('To jutro całą Polskę będzie bolała głowa.'), man('I na kogo zagłosują, jak nic nie pamiętają?'), domel('...Na trójkę.'), man('O. Coś mi odpadło.'), domel('Co?'), man('Pralka. Spadła na lotnisko. To ŻONY! Przywieź ją!'), domel('Dobra. Jadę po pralkę.'),
  ],
  singed: domel('Au. Moje brwi.'), wash: [domel('Jest pralka. Leży na samym wyjeździe.'), domel('Tędy już żaden bus nie przejedzie.')],
}
/** What Kamil lived through. `night`: said in the scene; `walk`: said on the way, one after another; `after`: when Domel is himself again. */
export const NIGHTS: Record<'watch' | 'jurek' | 'kids' | 'rockyta' | 'skinder' | 'trail', { clock: string; night: Line[]; walk: Line[]; after: Line[] }> = {
  watch: {
    clock: '01:07',
    night: [kamil('To był zegarek po dziadku!'), domel('To niech ci da nowy.'), kamil('On nie żyje, Domel.'), seat(0, 'Uważaj na gitarę!'), kamil('Mam cię dość. DOŚĆ!')],
    walk: [domel('Wracaj tu!'), domel('KAMIL! Wracaj i się bij!'), domel('Au. Moja noga. Kto tu położył tę ziemię?')],
    after: [domel('Przewróciłem się o własne nogi. No jasne.'), domel('A potem coś błysnęło w lesie. Ktoś tam był.')],
  },
  jurek: {
    clock: '01:40',
    night: [
      jurek('Stój! Zasłaniasz jej światło.'), kamil('Robisz zdjęcia kurom. W nocy.'), jurek('W dzień tylko udają kury.'), kamil('Kim ty JESTEŚ?'),
      jurek('Jerzy. „Jurek”. Idę trzeci raz dookoła świata.'), kamil('I co było najładniejsze?'), jurek('No, ta tutaj.'), jurek('A teraz idź. Drogą jedzie coś mokrego.'),
    ],
    walk: [kamil('Błyska się? Przecież nie ma ani jednej chmury.'), kamil('To... gdacze.')],
    after: [jurek('Kura wyszła pięknie. Twój kumpel mrugnął.'), jurek('Ale zobacz, co jest za nim. Trzy rowery.'), domel('Kapie z nich. A przecież nie padało.'), jurek('Na nas nie.')],
  },
  kids: {
    clock: '02:10',
    night: [
      kid(0, 'W telewizji mówili, że cały tydzień sucho.'), kid(1, 'Chcieliśmy tylko upiec kiełbaski.'), kid(2, 'A ONI pytają, kto nam dał pozwolenie.'),
      kamil('Czemu wy jesteście mokrzy? Jest sucho.'), kid(0, 'Bo padało tylko na nas.'), kid(1, 'Nie stój w ciemności!'), kid(2, 'One nie lubią latarni!'), kamil('Kto nie lubi latarni?'),
      ghost('Eeetaaap... weeeryfiiikaaacjiii...'), kamil('Ja nie mówię po duchowemu.'),
    ],
    walk: [ghost('Eeetaaap...'), kamil('Latarnia. Latarnia. Gdzie następna latarnia?'), ghost('Doookuuumeeentyyy...')],
    after: [kid(0, 'Cały czas mówiły to samo.'), domel('Czyli co?'), kid(2, 'Nie wiadomo. To nie był ludzki język.'), kid(1, 'A dwóch panów wyszło z rzeki. W garniturach.'), domel('Z rzeki? ...Au. Moja głowa.'), kid(0, 'Rockyta zna wszystkie języki. Ten z trzema psami.')],
  },
  rockyta: {
    clock: '02:45',
    night: [
      rockyta('Binladen cię lubi. Resztę gryzie.'), kamil('Mój najlepszy kumpel wyrzucił mi zegarek w pole.'), rockyta('Finowie mają na takiego kumpla słowo.'), kamil('Jakie?'), rockyta('Nie przy psach.'),
      rockyta('Psy mówią: telewizor. Spada.'), kamil('Gdzie?'), rockyta('U starego Skindera. On mieszka sam.'), kamil('No to ktoś musi tam iść.'),
    ],
    walk: [rockyta('Luna! Leon! BINLADEN! Cicho!'), rockyta('Głaszcz je! Bo obudzą wszystkie bloki!')],
    after: [rockyta('I pobiegł. A ja stałem z trzema psami jak kołek.'), domel('Skinder. To jego telewizor był w żółtym busie.')],
  },
  skinder: {
    clock: '03:20',
    night: [
      c(1, '...czterdzieści, pięćdziesiąt. Zajrzyj pod łóżko, Pat.'), c(2, 'A laskę brać?'), c(0, 'Wszystko bierz. Prezes lubi wszystko.'), skinder('Chłopcy, ten telewizor to jest cały mój wieczór.'),
      c(0, 'To pomóż nosić, dziadek.'), skinder('Ja nie jestem niewolnikiem!'), kamil('Ej! Zostawcie go!'), c(0, 'Kto to?'), c(2, 'Nikt. Ale głośny.'), c(0, 'Brać go!'),
    ],
    walk: [c(2, 'Stój! Chcemy cię tylko doręczyć!'), c(0, 'Prezes nie lubi świadków!'), kamil('Garaż! Mam klucz do czternastki!'), c(1, 'Moje kolana! Pat, bierz busa!')],
    after: [skinder('Pobiegł tam, za róg. Żeby mnie zostawili.'), domel('Do garaży. Miał klucz do czternastki.')],
  },
  trail: {
    clock: '03:32',
    night: [kamil('Zamknięte?! Otwórz! To ja, Kamil!'), kamil('Słyszę, jak oddychasz!'), man('Trzy pytania. Ile gołębi jest prawdziwych?'), man('ŹLE.'), kamil('Powiedz Domelowi...')],
    walk: [kamil('Czternastka. Błagam.'), kamil('Ten z kamerami. On widzi wszystko.')],
    after: [
      man('Zapytałem go o gołębie.'), man('Odpowiedział jak normalny człowiek.'), domel('I mu nie otworzyłeś.'), man('...'), man('Nie śpię od tamtej pory.'),
      domel('I tu ślad się kończy. Dalej jest tylko kurtka na drodze.'), domel('Ej, Kamil. Twój zegarek znowu chodzi.'),
    ],
  },
}
/** Rockyta's dogs, in the order of `DOGS`: the black one, the long brown one, the small white one. */
export const DOG_NAMES = ['Binladen', 'Leon', 'Luna']
/** What Kamil says to a dog that is quiet now; `left`: how many are not. */
export const goodDog = (dog: number, left: number): Line => kamil(`${dog === 2 ? 'Dobra' : 'Dobry'} ${DOG_NAMES[dog]}. ${left === 2 ? 'Jeszcze dwa.' : left ? 'Jeszcze jeden.' : 'Dobre psy, wszystkie.'}`)
/** The roof, the balloon, the hill and the good ending: what is said, scene by scene. */
export const SKY: Record<'roof' | 'arrive' | 'flight' | 'hill' | 'finale' | 'after', Line[]> = {
  roof: [domel('Jestem na dachu. 3:29.'), man('Będą o 3:33. ZAWSZE są o 3:33. Widzisz anteny?'), domel('Widzę. I leżak.'), man('Trzy duże. Przekręć je na lotnisko. Chcę UFO na TAŚMIE!')],
  arrive: [
    domel('3:33. Wszystko zgasło.'), man('SĄ! Mówiłem! Duże? Okrągłe? Ile mają oczu?'), domel('Zero oczu.'), man('Zero? To parzyście?'), domel('To jest balon.'), man('...'), man('Powtórz.'), domel('Balon pogodowy. Tak jest napisane. Pędzlem.'),
      domel('I czterech kurierów. I worki kasy.'), man('Dziesięć lat. DZIESIĘĆ LAT mówiłem, że to NIE balon.'), c(4, 'Ty, co myśmy zrobili z tamtym chłopakiem?'), c(3, 'Z jakim chłopakiem?'), c(4, 'Nie wiem. Zapomniałem.'),
      c(5, 'A nas zawsze było czterech?'), domel('Czterech...'), c(3, 'Pij i ładuj, Pat.'), domel('Oni sami to piją.'), c(5, 'A to KTO?!'), c(4, 'Z MOTOREM? Na DACHU? JAK?!'), domel('Windą.'), c(3, 'Pat! Pat! Zweryfikować go! Ja lecę!'), c(3, 'Za dużo kasy! Spadamy! Pieprz za burtę!'),
  ],
  flight: [
    c(3, 'W mojej siatce jest motor!'), domel('Dobry wieczór.'), c(3, 'Ta siatka jest na POGODĘ!'), man('Kamera cztery widzi... balon.'), man('To naprawdę jest balon. Z motorem.'), domel('Przykro mi.'), man('To co się rozbiło na lotnisku?'),
      c(3, 'No, raz w coś walnęliśmy. Nad lotniskiem, dziesięć lat temu.'), c(3, 'Świeciło na zielono.'), c(3, 'Rano przyjechał pan z rządu. Kazał mówić, że to był balon.'), domel('To ten z lasu? On chodzi w dresie.'), man('KTO chodzi w dresie?'), domel('Kosmita.'), man('...'),
      man('Czyli UFO JEST. A oni w nie WJECHALI. Balonem.'), man('To co ja TU jeszcze robię?'), domel('Pat, gdzie to ląduje?'), c(3, 'Na Wzgórzu Kammlera. Koło Bukowiny.'), domel('O nie. Tylko nie tam.'), c(3, 'No wiem. Ja też tam nie lubię siadać.'),
  ],
  hill: [
    c(3, 'Kasa tu, puszki tam. I spadamy, nie lubię tu być.'), domel('A ten czwarty to kto?'), c(3, 'Nowy. Też Pat.'), domel('Kto tam się tak drze?'), c(3, 'Nie wiem. Ja w tamtą stronę nie patrzę.'), c(3, 'Jak pierwszy raz tu siadaliśmy, to już krzyczało.'),
      domel('Ja tu już byłem. Nad tą rzeką.'), domel('Stamtąd wyszło tych dwóch.'), c(3, 'Jakich dwóch?'), domel('...Nieważne. Idę zobaczyć, kto tak krzyczy.'),
      domel('Gazownia i Instytut Pogody. Co oni, razem straszą?'), domel('Wszystko na jednym kablu. A ten kabel idzie...'), domel('...donikąd.'), ghost('Eeetaaap... weeeryfiiikaaacjiii...'), domel('Przecież cię wyłączyłem.'), c(3, 'MÓWIŁEM! To nie NASZE!'),
      domel('Słoik. Po kompocie.'), domel('Kamil tu był.'), domel('Jadę do magazynu. Póki jeszcze pamiętam.'),
  ],
  finale: [
    boss('Brawo. Brawo. Brawo. Trzy razy, Domel. Zawsze trzy razy.'), domel('Przyszedłem po telewizor. I po pralkę.'), lizard('Telewizor jest na etapie weryfikacji. Ssss.'), boss('Stoisz tu piąty raz, wiesz? Nie wiesz. Nigdy nie wiesz.'), boss('Całe Tomaszowo to pije. Zapomina, co było, i głosuje.'), boss('A rano trzydzieści busów rusza w Polskę.'), domel('Nie ruszy. Na wyjeździe leży pralka.'), boss('...Jaka pralka?'), boss('Miałem raz wielkiego rywala. Numer Dwa.'), boss('Jedna puszka i po wielkim rywalu. Dziś karmi gołębie.'), boss('Napij się, Domel. Zero procent. Obudzisz się przy ognisku.'),
      domel('Nie. Po tym zawsze boli mnie głowa.'), boss('I kto będzie pamiętał tę noc? Nikt.'), domel('Wszyscy. Dziś cała wieś piła tanie piwo.'), jurek('Za dwadzieścia druga. Mam zdjęcie.'), kid(1, 'Dziesięć po drugiej. Dalej jestem mokra.'), rockyta('Za kwadrans trzecia. Trzy psy to podpiszą.'), skinder('Dwadzieścia po trzeciej. Ja nie jestem niewolnikiem!'), man('TU KSIĘŻYC! TRZECIA TRZYDZIEŚCI DWA. KAMERA JEDEN.'),
      sz('A 3:33? Kto był tam o 3:33?'), boss('Nikt. Trzecia trzydzieści trzy jest moja.'), domel('Czwarty kurier. Zdejmij czapkę. Kamil?'), driver('Jaki Kamil? Ja zgubiłem czterdzieści skrzynek.'), driver('Teraz odrabiam. I mam na imię Pat.'),
      boss('Liczę do trzech. Raz.'), lizard('Dwa... Ssss.'), boss('Trzy to ja, Domel. I tutaj konkurs.'), boss('Prawda jest taka, że gra od początku była na etapie weryfikacji.'), boss('A to kto?'), lizard('Bajka, szefie. Dla dzieci. Ssss.'), harnas('Harnaś, hej! Bierem bogatym, dajem biydnym.'), harnas('Ciupogom cie ciupognę!'),
      sz('Zamknąć BUZIE! To nie było pytanie!'), boss('Ja... Ja jestem...'), boss('Kim ja jestem?'), sz('Nazwisko?'), boss('Etap... weryfikacji.'), lizard('Telewizor... zweryfikowany. Ssss.'),
      domel('Dzięki, Harnaś. Ładny skok.'), kamil('Trzecia trzydzieści trzy. Zabrali mnie w górę.'), domel('WIEDZIAŁEM! Od RANA mówię, że to Kamil!'), kamil('Stałem metr od ciebie, Domel. Nie poznałeś mnie.'), domel('Miałeś wąsy.'), rockyta('Binladen miał ogon.'),
      kamil('Do Bukowiny balonem. Z powrotem na skrzynkach z piwem.'), kamil('Chłopaka szukali wszyscy. Bajki nie szuka nikt.'), kamil('Cztery razy mówiłem ci o puszkach. Cztery razy je wypiłeś.'), kamil('To w końcu podmieniłem picie całej wsi.'), kamil('Masz, twoje siedzenie. Trochę wysokie.'),
      domel('Skąd mam wiedzieć, że ty to ty?'), kamil('Domel. To ja.'), domel('Tak by powiedział Harnaś. Ile gołębi jest prawdziwych?'), kamil('...Jeden. Stefan. Miałem czas pomyśleć.'), domel('Masz swój zegarek.'), kamil('Przecież stanął, jak go rzuciłeś.'), domel('Ruszył, jak przestałeś uciekać.'), kamil('Czyli mi wierzysz?'), domel('Nie.'), domel('Wsiadaj.'), jurek('Nikt się nie rusza! Wszyscy patrzą na kurę.'),
  ],
  after: [
    skinder('Cicho. Wiadomości lecą.'), domel('Wiem.'), skinder('W pogodzie były dwa balony. Zielony i taki z ogniem.'), domel('Nasz był żółty.'), man('Halo, tu KSIĘŻYC. Mam nową listę: rzeczy prawdziwe.'), man('Raz: UFO. Dwa: Stefan. Trzy: balony, ale rzadko.'), man('A, i ten chłopak kazał ci przekazać: nie pij żółtego.'), domel('Dzięki.'),
      seat(4, 'Mówiłem, że Bukowina. Mówiłem czy nie mówiłem?'), seat(5, 'Piwko, Domel? Najtańsze.'), domel('Nareszcie. A co z resztą?'), kamil('Jak to co? Rozdamy!'), seat(1, 'A kto robił te duchy na wzgórzu?'), kamil('Myślałem, że wy.'), seat(3, 'My myśleliśmy, że kurierzy.'),
      // and it begins again
      domel('Co ty mi wtedy powiedziałeś?'), kamil('Nie pij tego, chuju.'), domel('I to wszystko?'), kamil('I to wszystko.'), domel('Mnie chujem??'), kamil('Domel. Zostaw zegarek.'), seat(0, 'Uważaj na gitarę!'), domel('Wracaj i się bij!'), ghost('Eeetaaap...'),
  ],
}
/** After the photograph: everybody round Domel, one after another, and nobody says what for. */
const well = (who: Line['who']): Line => ({ who, text: who === 'hen' ? 'Ko.' : 'Gratulacje.' })
export const CONGRATS: { what: Line; roll: Line[]; last: Line; thanks: Line } = {
  what: domel('Ale... za co?'), roll: (['jurek', 'szelma', 'rockyta', 'k1', 'skinder', 1, 'alien', 'hen', 'c0', 'c1', 'c2', 'man', 'boss', 'lizard'] as Line['who'][]).map(well), last: well('kamil'), thanks: domel('Dzięki.'),
}
/** When Domel wakes up by the fire once too often. */
export const LOOP: Line[] = [INTRO[0], INTRO[2], sz('Dariusz Szelma. Czy my się znamy?')]
/** What the boss offers at the warehouse. */
export const OFFER = { ask: 'Żółta puszka. 0,0%.', drink: 'Wypij', no: 'Tylko tanie piwo' }
/** What he says instead when he has seen the bad end before. */
export const DREAMT = domel('Ty mi się śniłeś. Liczyłeś do trzech.')
/** Jurek's prints: a hen in front, and what is behind her. */
export const PRINTS: { clock: string; clues: Record<string, Line[]> }[] = [
  { clock: '0:50', clues: { yellow: [domel('Gość z Ciuchexu. Rozdaje wszystkim puszki.'), domel('W ogóle go nie pamiętam.'), jurek('Nikt nie pamięta. To od tych puszek.')], jar: [domel('Kamil ma słoik.'), jurek('Jego babcia robi kompot. On z puszki nie pije.'), domel('Czyli on jeden wszystko pamięta.')] } },
  { clock: '3:33', clues: { round: [domel('Coś siedzi na długim bloku. Wielkie. Okrągłe.'), jurek('Serio? Ja patrzyłem na kurę.')] } },
  { clock: '3:34', clues: { hat: [domel('Za garażem 14 ktoś ucieka. Płaszcz i kapelusz.'), domel('Kto nosi kapelusz w czerwcu?')] } },
]
/** What Domel asks Szelma, and what a man of questions says when he has to answer. */
export const CONFESS: { ask: string; says: Line[] }[] = [
  { ask: 'Kto oddychał za drzwiami?', says: [sz('A kto tak głośno oddycha, jak się boi?'), domel('Otworzyłeś mu?'), sz('...'), sz('Nie.'), domel('To nie było pytanie.'), sz('Wiem.')] },
  { ask: 'Dlaczego boisz się Kamila?', says: [sz('Bo pije kompot i wszystko pamięta.'), sz('Komu powie, po tego przyjeżdżają. A powiedział mnie.'), sz('Dałem mu klucz. I sam się od środka zamknąłem.')] },
  { ask: 'Skąd wiesz, jak się nazywam?', says: [sz('Mam cię w notesie. Poznaliśmy się cztery razy.'), sz('I za każdym razem na to wpadłeś, Domel.'), sz('A potem ktoś ci otwierał puszkę.')] },
]
/** The three machines on the hill: what they are, and what is written on two of them. */
export const DEVICES: Record<'smoke' | 'chain' | 'horns', Line> = { smoke: domel('Maszyna do dymu? Ktoś tutaj straszy...'), chain: domel('Łańcuch na silniku. I naklejka: „Gazownia”.'), horns: domel('Głośniki. „Instytut Pogody. Krzyki, strona B”.') }
/** While Domel turns the aerials: what is said after the first and after the second one. */
export const AERIALS: Line[][] = [[man('Mam obraz! Śnieg. Ale JAKI śnieg!')], [domel('Ej, latarnie gasną.'), man('To ONI. Zawsze najpierw gaszą światło.')]]
/** On the roof: what they shout and when, and what Domel says before he tries again. */
export const ROOF: { says: Line[]; cues: number[]; again: Record<'fell' | 'gone' | 'beaten', Line>; slip: Line; sneeze: Line[]; cash: Line } = {
  says: [domel('Deski, po lewej. Pełny gaz.'), c(5, 'Ten dach jest PRYWATNY!'), c(4, 'Nie jesteś zweryfikowany!'), c(3, 'Lecimy w górę! Nara, frajerzy!')], cues: [0.2, 3.4, 9, 15],
  again: { fell: domel('Nie trafiłem w balon. W BALON. Jeszcze raz.'), gone: domel('Odleciał beze mnie. Jeszcze raz.'), beaten: domel('Au. Dobra, jeszcze raz, tylko szybciej.') },
  slip: domel('Spadłem z dachu. Nikomu ani słowa.'), sneeze: [domel('A PSIK!'), c(4, 'Na zdrowie! ...To znaczy, stój!'), domel('Aaa... PSIK!')], cash: c(5, 'NASZA KASA! On po niej JEŹDZI!'),
}
/** What Kamil can shout at the gate. There is no right answer at half past three. */
export const PLEAS = ['Wpuść mnie!', 'Są tuż za mną!', 'Proszę!']
/** The bad end at the warehouse: the man with no name, then one shot. Nobody can do anything about it. */
export const MONOLOGUE: Line[] = [
  boss('Brawo. Brawo. Brawo. Trzy razy, Domel. Zawsze trzy razy.'), boss('Wychodzimy tutaj na przeciw... ludziom, którzy zadają pytania.'),
  boss('A wiesz, jak im odpowiadamy? Basenem. Bramą. Złotem.'), boss('Jeżeli chodzi o dachy, przeciekają. Jeżeli chodzi o pieniądze, też.'),
  lizard('Przeciekają do nas, szefie. Kropla po kropli. Ssss.'), boss('Pierwszy dach. Drugi dach. I mamy trzeci konkurs!'),
  lizard('Konkurs składania dokumentów. Termin minął wczoraj. Twój wniosek nie wpłynął.'), boss('Szkoła? To taka bardzo fajna szkoła związana ze środowiskiem lokalnym!'),
  boss('Lokalnym. Lokalnym! Lo-kal-nym! Ha... ha... ha...'), boss('Miałem raz wielkiego rywala. Numer Dwa.'),
  boss('Pozbyłem się go jedną puszką. Dziś karmi gołębie i jest szczęśliwy.'), lizard('Nie pamięta nawet, że był numerem, szefie. Ssss.'),
  boss('Szelma nigdy nie był nawet blisko zrozumienia skali przekrętu. Ty też nie.'),
  boss('Wiesz, ile kosztuje cisza w Tomaszowie? Trzy złote. I jedna kula.'), boss('Liczę do trzech. Raz.'),
  lizard('Dwa... Ssss.'), boss('Trzy to ja, Domel. I tutaj konkurs.'),
  boss('Prawda jest taka, że gra od początku była na etapie weryfikacji.'),
]
/** the revolver comes up when he starts to count */
export const AIM_FROM = MONOLOGUE.findIndex(l => l.text.startsWith('Liczę do trzech'))
const ASK: Line[][] = [[domel('Co on mi powiedział?'), seat(0, 'Jedno słowo, stary. Jedno słowo.')], [domel('Co buczało?'), seat(1, 'No, buczało. Nad blokami. Rano mówili, że balon.')], [domel('Aż tak było źle?'), seat(5, 'Cały wieczór szukałeś zaczepki.')], [domel('Wrócił?'), seat(1, 'Dalej go nie ma. Siadaj, weź oranżadę.')]]
/** Places that still have something to say later: one answer at a time, going round. */
export const EXTRAS: Extra[] = [{
  id: 'again', after: 'campfire', until: 'beers', spot: 'campfire', label: 'Ognisko', prompt: 'Naciśnij E, aby zapytać jeszcze raz', talks: ASK,
}, {
  id: 'crate', after: 'beers', until: 'finale', spot: 'campfire', label: 'Ognisko', prompt: 'Naciśnij E, aby zapytać jeszcze raz',
  talks: [[seat(5, 'Rano stała tu skrzynka piwa. Od nikogo.'), domel('Od Harnasia.'), seat(0, 'Stary, to jest bajka. Dla dzieci.')], ...ASK],
}, {
  id: 'robber', after: 'beers', until: 'finale', spot: 'robber', label: 'Harnaś', prompt: 'Naciśnij E, aby zagadać do Harnasia',
  talks: [
    [domel('Ta czapka jest z pianki.'), harnas('Cicho. Prowdziwo zostoła w górak.')], [domel('Czemu nie jesteś w górach?'), harnas('Tam juz syćkim rozdołek.')], [domel('To jest kradzież.'), harnas('Pozycom. Na wiecne nieoddanie.')],
    [domel('Kto wozi te żółte?'), harnas('Pon, co mo duzo basenów, a mało przyjocieli.')],
  ],
}, {
  id: 'reread', after: 'letter', spot: 'garage', label: 'Garaż 14', prompt: 'Naciśnij E, aby przeczytać list jeszcze raz', letter: LETTER, talks: [[domel('Kim ty jesteś?')], [domel('To były dobre drzwi.')]],
}, {
  id: 'pester', after: 'waybill', spot: 'van', label: 'Żółty bus', prompt: 'Naciśnij E, aby znowu zapytać o Kamila',
  talks: [
    [domel('Gdzie jest Kamil?'), c(0, 'Ugh... na drzewie... idź... wleź...')],
    [domel('Skinder odzyska telewizor?'), c(1, 'Mmm... Skinder nic nie wie...')],
    [domel('Kto to jest ten Prezes?'), c(2, 'Dowiesz się... młody...')],
  ],
}, {
  id: 'hedge', after: 'szelma', spot: 'szelma', label: 'Tomaszowo 2', prompt: 'Naciśnij E, aby zapytać faceta w żywopłocie',
  talks: [
    [domel('Kto to jest?'), sz('A siedziałbym w krzaku, gdybym wiedział?')],
    [domel('Czemu akurat w krzaku?'), sz('A znasz lepsze miejsce?')],
    [domel('Co mam teraz robić?'), sz('A co by zrobił Kamil? Hm?')], [domel('To co spadło na lotnisko?'), sz('Widziałeś kiedyś balon, co świeci na zielono?')],
  ],
}, {
  id: 'hens', after: 'jurek', spot: 'jurek', label: 'Człowiek z aparatem', prompt: 'Naciśnij E, aby zapytać Jurka o świat',
  talks: [[domel('Gdzie teraz idziesz?'), jurek('Do Portugalii. Podobno mają tam koguta, że hej.')], [domel('Ludzi też fotografujesz?'), jurek('Raz jedną. Mrugnęła.')], [domel('Czemu kury?'), jurek('Nikt inny nie pyta, co u nich.')]],
}, {
  id: 'soaked', after: 'kids', spot: 'kids', label: 'Przemoknięte dzieciaki', prompt: 'Naciśnij E, aby zapytać, czy już wyschły',
  talks: [[domel('Dalej mokrzy?'), kid(1, 'Na mnie dalej pada.')], [domel('Wrócicie tam?'), kid(0, 'Kiełbaski dalej tam są.')], [domel('Idźcie do domu.'), kid(2, 'Mama spyta, kto nam dał pozwolenie.')]],
}, {
  id: 'home', after: 'finale', spot: 'campfire', label: 'Ognisko', prompt: 'Naciśnij E, aby posiedzieć z Kamilem',
  talks: [
    [domel('Kompot?'), kamil('Babcia zrobiła czterdzieści słoików.')], [domel('Gdzie ty się nauczyłeś tej gwary?'), kamil('Z telewizji. O drugiej w nocy leci.')], [domel('Widziałeś, kto robi te duchy?'), kamil('Widziałem kabel. Szedł donikąd.')], [domel('Dalej ci nie wierzę.'), kamil('Wiem. Siadaj.')],
    [seat(4, 'Bukowina. Mówiłem. MÓWIŁEM.'), kamil('Mówiłeś, Łysy.')], [domel('Fajny zegarek.'), kamil('Nawet o tym nie myśl.')],
  ],
}, {
  id: 'news', after: 'finale', spot: 'skinder', label: 'Stary Skinder', prompt: 'Naciśnij E, aby obejrzeć wiadomości ze Skinderem',
  talks: [[domel('Co leci?'), skinder('Pogoda. Pan z rządu mówi, że zielonych balonów nie ma.')], [domel('A gdzie domofon?'), skinder('W studni. Niech teraz spróbują wejść.')], [domel('Dobry film?'), skinder('Cicho. Teraz będzie najlepsze.')]],
}, {
  id: 'list', after: 'finale', spot: 'gate', label: 'Dom z kamerami', prompt: 'Naciśnij E, aby zadzwonić',
  talks: [[man('Balony są prawdziwe. Zapisałem.'), domel('A gołębie?'), man('Nie wszystko naraz.')], [domel('I jak jest na Księżycu?'), man('Jak w Żaganiu. Tylko parkować jest gdzie.')], [domel('Gazownia już była?'), man('Jeszcze nie. Trzymam włącznik ręką.')], [domel('Mam twoją pralkę.'), man('Oddaj żonie. Jest w gazowni.')], [domel('Rząd dzwonił?'), man('Dzwonił. Mówią, że to był balon. HA!')]],
}, {
  id: 'tongues', after: 'rockyta', spot: 'rockyta', label: 'Trzy psy', prompt: 'Naciśnij E, aby poprosić Rockytę o słówko',
  talks: [[domel('Jak jest po fińsku „przepraszam”?'), rockyta('Tego się nie mówi. Przynosi się drewno.')], [domel('Co powiedziała Luna?'), rockyta('Że śmierdzisz ogniskiem. I że to twoja wina.')], [domel('Znasz kurierski?'), rockyta('Trzy słowa. Daj, jeszcze, Prezes.')]],
}, {
  id: 'evening', after: 'skinder', until: 'finale', spot: 'skinder', label: 'Stary Skinder', prompt: 'Naciśnij E, aby posiedzieć ze Skinderem',
  talks: [[domel('Co dziś leci?'), skinder('Film. Już go widziałem, to ci opowiem.')], [domel('Odzyskam twój telewizor.'), skinder('Ty lepiej chłopaka znajdź.')], [domel('Domofon ci dzwoni.'), skinder('NIE ODBIERAJ! On tak wchodzi!')]],
}]
/** The man with the cameras, when somebody only rings to see what happens. */
export const BUZZER = [man('Nikt tu nie mieszka. Idź stąd.'), man('Abonament zapłaciłem. W 1994. Idź sobie.'), man('W styczniu staną komputery. Wtedy pogadamy.'), man('Nie, nie chcę Internetu.'), man('Jesteś z gazowni? Pokaż ręce.')]
/** What comes out of his loudspeaker. */
export const FORT_LINES = {
  near: ['Kamera dwa cię widzi.', 'Kamera cztery cię widzi. Kamera cztery nigdy nie śpi.', 'Dalej ani kroku.', 'Jedź dalej. Nic tu nie ma. To normalny dom.', 'Znam twój wydech. Mam go na taśmie.', 'Na lotnisku nie ma żadnego balonu. NIGDY NIE BYŁO.', 'Ta płyta za płotem to szambo. ZWYKŁE szambo.', 'Kopię studnię. Dziesięć lat. GŁĘBOKĄ studnię.'],
  /** from the Moon, if that is where he is */
  calm: ['Tu Księżyc. Kamera cztery cię stąd widzi.', 'Halo, halo. Ale tu jest echo.', 'Nie ma tu gołębi. Jest tylko Stefan.', 'Fasolki mam na dziesięć lat. Policzyłem.', 'Widzę stąd Żagań. Z daleka nawet ładny.', 'UFO przejeżdżało. Pomachali.'],
  /** to somebody who has seen one of the wrecks */
  seen: ['Ty też to widziałeś. Nie kłam. Kamera dwa widziała twoją minę.', 'Balon pogodowy. HA!', 'Zadzwoń do rządu. Powiedzą ci, że BALON.'],
  fence: ['SŁYSZAŁEM TO.', 'Ten płot był droższy niż ty.', 'To pierwsze ostrzeżenie. Liczę.', 'KTO DOTKNĄŁ PŁOTU?'],
  glass: ['NADLATUJE!', 'Szkło! Dobrze. Będzie więcej szkła na mur.', 'Zapisuję to.'],
  yard: ['Nie wejdź na miny. Żart. Chyba.', 'Ręce tak, żeby widziała je kamera jeden.', 'Fasolka jest policzona.'],
}
/** What the couriers say to anybody who stops near a yellow van, and to whoever throws a bottle at them. */
export const CIUCHEX = {
  near: ['Ciuchex. Dowozimy. Czasami.', 'Jedź dalej. Prezes patrzy.', 'Koszulka? Jeden rozmiar. Twój.', 'Ciuchex Soda. Twoje zęby to zapamiętają.', 'Zwrotów nie ma. Prezes nie znosi zwrotów.', 'Prezes widzi każdego busa. Każdego.', 'To normalny bus. Na paczki.', 'Chcesz paczkę? To idź sobie.'],
  hit: ['EJ! To własność firmy!', 'Prezes się o tym dowie!', 'Duży błąd, młody. Duży.'],
  /** when they shoot */
  fight: ['Brać go!', 'Nie ruszaj się, młody!', 'Za Prezesa!', 'Obejdź go! Z lewej!', 'Kto go nauczył strzelać?!', 'Strzelaj w opony!'],
  /** and when they have to stop for a moment */
  reload: ['Przeładować! PRZEŁADOWAĆ!', 'Zacięło się! Osłaniaj mnie!', 'Kto ma naboje? KTO MA NABOJE?'], hurt: ['Au! Trafił mnie! MNIE!', 'Moja noga! To boli!', 'Tego nie było w umowie!'],
}
/** the first time his name is seen on a wall */
export const TAG_LINE = domel('Nawet ściany gadają o Kamilu.')
export const THE_END = 'Ciąg dalszy nastąpi', GOOD_END = 'Koniec. Jeździj, gdzie chcesz.'
