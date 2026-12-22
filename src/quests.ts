/** The words and the order of the story, in Polish. Domel remembers a campfire and that he is angry at Kamil, nothing else. */
import type { Extra, Line, Step } from './story'

const domel = (text: string): Line => ({ who: 'domel', text }), man = (text: string): Line => ({ who: 'man', text }), seat = (who: number, text: string): Line => ({ who, text })   // seat 0 plays the guitar
/** the couriers at the van by the playground: 0 has the bat, 1 counts the money, 2 has something in his belt */
const c = (n: 0 | 1 | 2 | 3 | 4 | 5, text: string): Line => ({ who: `c${n}`, text }), sz = (text: string): Line => ({ who: 'szelma', text })
const boss = (text: string): Line => ({ who: 'boss', text }), lizard = (text: string): Line => ({ who: 'lizard', text })
const kamil = (text: string): Line => ({ who: 'kamil', text }), jurek = (text: string): Line => ({ who: 'jurek', text }), kid = (n: 0 | 1 | 2, text: string): Line => ({ who: `k${n}`, text }), rockyta = (text: string): Line => ({ who: 'rockyta', text }), skinder = (text: string): Line => ({ who: 'skinder', text }), ghost = (text: string): Line => ({ who: 'ghost', text })

/** The first thing he says is the first clue: it never hurts after cheap beer. */
export const INTRO = [domel('Moja głowa. Było ognisko.'), domel('Po tanim piwie nigdy mnie nie boli. Kocham tanie piwo.'), domel('Był tam Kamil. Jestem na niego strasznie wkurzony.'), domel('Tylko za co ja jestem na niego wkurzony?')]
/** What lies on the table in garage 14, one paragraph after another. Nobody signed it. There must not be a question in it: see `confess`. */
export const LETTER = [
  'Domel,',
  'Jeśli to czytasz, to wykopałeś mi drzwi. Nie szkodzi. Nigdy nie były dobre.',
  'Zwijam się, zanim się ściemni. Ciebie się nie boję. Boję się Kamila.',
  'Nie pamiętasz ostatniej nocy i nikt ci o niej nie powie. Powiedzą, że jest w Bukowinie. Zapytaj ich, kto widział, jak odchodził.',
  'Weź niebieskie auto, ja się już nie mogę w nim pokazywać. Stoi za garażami, na podwórku z kamerami i drutem kolczastym. Gość, który tam mieszka, nie ufa nikomu. Naciśnij dzwonek. Będzie cię wypytywał. Nie odpowiadaj jak normalny człowiek.',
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
  'Kierowca: Zbychu',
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
    { text: 'Żaden', says: [man('Żaden? A Stefan? CO ZE STEFANEM?')] },
  ] },
  { ask: 'Kto rano wyłącza Księżyc?', options: [
    { text: 'Nikt', says: [man('Czyli wyłącza się SAM. Ty siebie słyszysz?')] },
    { text: 'Słońce', says: [man('Słońce w nocy śpi. Każdy to wie.')] },
    { text: 'Gazownia', says: [man('A kto płaci rachunek? MY.'), man('Dlatego gotuję na baterie.')], right: true },
  ] },
  { ask: 'Gdzie byłeś zeszłej nocy?', options: [
    { text: 'Nie pamiętam', says: [man('Dobrze. Ci, co pamiętają, są od nich.')], right: true },
    { text: 'W domu', says: [man('KŁAMSTWO. Mam cię na taśmie.')] },
    { text: 'Na Księżycu', says: [man('Niemożliwe. Był wyłączony.')] },
  ] },
]
export const GATE = {
  passed: [man('Trzy na trzy. Moja żona miała tylko dwa.'), domel('I gdzie teraz jest?'), man('W gazowni.')],
  test: [man('Jeszcze jedno. Trzy puszki na moim płocie.'), man('Ci z gazowni nie umieją rzucać.')],
  hits: [man('Jedna. Fart.'), man('Dwie. Wiatr.'), man('Trzy. Nie jesteś z gazowni.')],
  miss: [man('Śmiecisz. Doliczę ci to.'), man('Moja babcia rzuca lepiej. Nie żyje.'), man('Dokładnie tak rzuca gazownia.')],
  open: [man('Nie dotykaj płotu. Nie dotykaj krasnala.')],
}
/** Looking through Szelma's binoculars: one clue, the questions it raises. */
export const CLUES: Record<'desks' | 'pools' | 'faces', Line[]> = {
  desks: [sz('Szkolne ławki. W willi. Dlaczego?'), sz('Wiesz, że Żagań remontował w tym roku dachy szkół?'), sz('Trzy razy. Te same dachy. Kto płaci trzy razy za jeden?')],
  pools: [sz('Jeden basen, dwa, trzy. Kto pływa w trzech?'), sz('A gdzie idzie reszta kasy? Do żółtych busów?'), sz('Gotówka w paczkach, co noc, kurierem. Tutaj.')],
  faces: [sz('Kto za tym stoi? Przystojny. Bez nazwiska. Dlaczego?'), sz('Myśli trzy ruchy do przodu. Najpierw osiedle. Potem głosy?'), sz('A potem? Żagań? Powiat? Warszawa? Kto go zatrzyma?')],
}
/** His notebook, on the way of the money. Three questions, six papers, one verification. */
export const CASE = {
  questions: [{ text: 'Kto płaci?', card: 'roofs' }, { text: 'Kto to wozi?', card: 'waybill' }, { text: 'Gdzie to jedzie w nocy?', card: 'palms' }],
  cards: [
    { id: 'tv', text: 'Telewizor starego Skindera' }, { id: 'roofs', text: 'Dachy szkół, remontowane trzy razy' }, { id: 'balloon', text: 'Balon pogodowy, który nim nie jest' },
    { id: 'palms', text: 'Zdjęcie: palmy przy pasie. Światła o 3:33' }, { id: 'waybill', text: 'List przewozowy 333/III. Kierowca: Zbychu' }, { id: 'pools', text: 'Trzy baseny. Jeszcze bez wody' },
  ],
  some: [sz('Coś tu nie gra. Tylko co?'), sz('Postawiłbyś na to swój motor?'), sz('Jedno dobrze czy dwa? Wyglądam na takiego, co powie?')],
  right: sz('Zweryfikowane. Dwadzieścia lat, i kto na to wpadł? Dzieciak?'),
}
/** The only words of the night he does not remember. What Kamil said before is not heard. */
export const NIGHT: Line = domel('Mnie chujem??')
/** What the driver of the yellow van shouts when he is followed too closely. */
export const DRIVER = ['Co ty, mój cień?', 'Czytaj z tyłu: NIE ZBLIŻAĆ SIĘ.', 'Ja przed nikim nie hamuję!']
export const STEPS: Step[] = [
  {
    id: 'campfire', spot: 'campfire', label: 'Ognisko', goal: 'Znajdź ognisko', prompt: 'Naciśnij E, aby zapytać o Kamila', hint: 'Dym, za lasem na zachodzie.',
    near: seat(3, 'Domel! Ty żyjesz!'),
    lines: [domel('Gdzie jest Kamil?'), seat(1, 'Kamila tu nie ma.'), seat(0, 'Stary, ty serio nic nie pamiętasz? Łał.'), domel('No nie. Nic.'), seat(4, 'Pewnie jest już w Bukowinie...'), domel('No to jadę do Bukowiny.')],
  },
  {
    id: 'jacket', spot: 'jacket', label: 'Droga do Bukowiny', goal: 'Jedź drogą do Bukowiny', prompt: 'Naciśnij E, aby podnieść kurtkę', hint: 'Na południe. Za zakładem i prosto.', sound: 'pocket',
    near: domel('Coś leży na drodze.'),
    lines: [domel('To kurtka Kamila.'), domel('Super. Teraz jestem wkurzony i mam kurtkę.'), domel('W kieszeni klucz. Numer 14.')],
  },
  {
    id: 'garage', spot: 'garage', label: 'Garaż 14', goal: 'Znajdź garaż 14', prompt: 'Naciśnij E, aby spróbować klucza', hint: 'Garaże są za blokami na Brzozowej.', sound: 'lock',
    lines: [domel('Pasuje. Nawet się przekręca.'), domel('I jest zaryglowany od środka.')],
  },
  {
    id: 'kick', spot: 'garage', label: 'Garaż 14', goal: 'Wejdź do garażu 14', prompt: 'Naciśnij E, aby wykopać drzwi', hint: 'Rygiel to tylko rygiel. Garaż 14.', sound: 'kick',
    lines: [domel('Halo?'), domel('Nikogo. Tylne okno otwarte.'), domel('Ktoś zostawił list. Do mnie.')],
  },
  {
    id: 'letter', spot: 'garage', label: 'Garaż 14', goal: 'Przeczytaj list w garażu 14', prompt: 'Naciśnij E, aby przeczytać list', hint: 'List dalej leży na stole w garażu 14.', sound: 'paper', letter: LETTER,
    lines: [domel('Boi się Kamila? KAMILA?'), domel('Przecież on płacze na bajkach.'), domel('Dobra. Kamery i drut kolczasty, za garażami.')],
  },
  {
    id: 'gate', spot: 'gate', label: 'Dom z kamerami', goal: 'Znajdź podwórko z kamerami', prompt: 'Naciśnij E, aby zadzwonić', hint: 'Za garażami. Kamery, drut, niebieskie auto.', sound: 'buzz',
    lines: [man('Kto cię przysłał? Gazownia?'), domel('Przyszedłem po niebieskie auto.'), man('Nie ma żadnego niebieskiego auta.'), domel('Przecież je widzę.'), man('...'), man('Trzy pytania. Normalni odpadają.')],
  },
  {
    id: 'tins', spot: 'gate', label: 'Dom z kamerami', goal: 'Strąć trzy puszki z jego płotu', prompt: '', hint: 'Trzy puszki na płocie. Q rzuca butelką, klik też.', auto: true, lines: [],
  },
  {
    id: 'car', spot: 'car', label: 'Niebieskie auto', goal: 'Zabierz niebieskie auto', prompt: 'Naciśnij E, aby zabrać niebieskie auto', hint: 'Brama jest otwarta, a auto niebieskie.', sound: 'pocket',
    lines: [man('Czekaj. Twój kumpel. Kamera cztery nigdy nie śpi.'), man('Kurierzy widzieli go tej nocy. Patrz.'), man('Żółte busy. One widzą każdego.'), man('Tu się taśma kończy. Każda kończy się o 3:33.'), domel('Pełny bak. A na fotelu mapa Bukowiny.'), domel('Motor idzie do bagażnika. Nie pytajcie jak.'), man('Jedź. I nie uśmiechaj się do kamery cztery.')],
  },
  {
    id: 'couriers', spot: 'van', label: 'Żółty bus', goal: 'Znajdź żółtego busa przy placu zabaw', prompt: 'Naciśnij E, aby zagadać do kurierów', hint: 'Żółty bus, przy placu zabaw. Żółtego nie przegapisz.',
    near: c(0, 'Dziś nie ma paczek. Jedź dalej.'),
    lines: [
      domel('Ciuchex? Rozwozicie paczki?'), c(0, 'Rozwozimy. Czasem też zabieramy.'), c(1, '...czterdzieści, pięćdziesiąt. Dziadek trzymał pod łóżkiem.'), c(0, 'Zamknij się, Zbychu.'),
      domel('Szukam Kamila. Widzieliście go tej nocy.'), c(2, 'Tej nocy byliśmy u Skindera. To znaczy, w pracy.'), domel('Czy to jest telewizor? W waszym busie?'), c(1, 'To paczka. Dla Skindera. Wieziemy mu ją od niego.'),
      c(0, 'Prezes nie lubi pytań.'), domel('Kto to jest Prezes?'), c(2, 'Prezes jest wszędzie. Prezes jest w każdym busie.'), c(2, 'A to za paskiem to nie suszarka. Jasne?'),
      c(0, 'Koszulka? Soda? Nie? To idź, wleź na drzewo.'), domel('SKINDER na kartonie. Z tyłu laska dziadka.'), domel('Kurierzy, akurat.'), c(2, 'On widział karton.'), c(0, 'Brać go!'),
    ],
  },
  {
    id: 'shootout', spot: 'van', label: 'Żółty bus', goal: 'Znokautuj kurierów', prompt: '', auto: true, hint: 'F strzela. Nie stój: w szybkiego nie trafią.',
    lines: [c(1, 'Ugh... Prezes... cię... zweryfikuje...'), domel('Coś mu wypadło z kurtki.')],
  },
  {
    id: 'waybill', spot: 'waybill', label: 'Żółty bus', goal: 'Zobacz, co mu wypadło z kurtki', prompt: 'Naciśnij E, aby podnieść papier', hint: 'Papier przy żółtym busie, obok kurierów.', sound: 'paper', letter: WAYBILL,
    lines: [domel('Tomaszowo 2? Jest tylko jedno Tomaszowo.'), domel('Osiedle Słoneczne. Działka 3. Za szkołą.')],
  },
  {
    id: 'szelma', spot: 'szelma', label: 'Tomaszowo 2', goal: 'Znajdź Tomaszowo 2', prompt: 'Naciśnij E, aby pogadać z facetem w żywopłocie', hint: 'Osiedle Słoneczne. Północny wschód, za szkołą.',
    near: sz('Psst! W żywopłocie. Do ciebie też strzelali?'),
    lines: [
      sz('Dariusz Szelma. Kto inny zadawałby pytania?'), domel('Przed kim się chowasz?'), sz('Po co mówić, skoro możesz zobaczyć? Bierz lornetkę.'),
      domel('Co to za miejsce?'), sz('Tomaszowo 2. Nowe, lepsze. Lepsze dla kogo?'), sz('Na każde pytanie jedna odpowiedź: etap weryfikacji.'), sz('Kto weryfikuje weryfikatora, Domel? Kto?'), domel('Skąd wiesz, jak się nazywam?'), sz('Dlaczego Kamil uciekał? Co zobaczył tej nocy?'), sz('Może rzucisz okiem na działkę 3?'),
    ],
  },
  {
    id: 'villa', spot: 'villa', label: 'Działka 3', goal: 'Obejrzyj działkę 3', prompt: 'Naciśnij E, aby przeczytać tablicę budowy', hint: 'Działka 3 to budowa przy wjeździe do Tomaszowa 2.', sound: 'paper', letter: BOARD,
    lines: [domel('Kasa ze szkół. Kasa od kurierów. Willa, trzy baseny.'), domel('A Kamil zobaczył coś, czego nie powinien.')],
  },
  {
    id: 'choice', spot: 'villa', label: 'Działka 3', goal: 'Wybierz, co dalej', prompt: '', hint: 'Szelma i kasa, czy Kamil?', auto: true, lines: [],
    choice: [
      { text: 'Idź z Szelmą za kasą', branch: 'money', lines: [domel('Dobra, Szelma. Pokaż, gdzie idzie ta kasa.')] },
      { text: 'Olej willę, szukaj dalej Kamila', branch: 'kamil', lines: [domel('Baseny i szkoły. Nie mój problem.'), domel('Gdzie ty jesteś, Kamil?')] },
    ],
  },
  {
    id: 'follow', branch: 'money', spot: 'szelma', label: 'Szelma', goal: 'Wróć do Szelmy', prompt: 'Naciśnij E, aby zapytać Szelmę o kasę', hint: 'Szelma siedzi w żywopłocie naprzeciwko działki 3.',
    lines: [
      sz('Wróciłeś. Dlaczego? Ciekawość? Czy coś gorszego?'), sz('Mój notes. Trzy pytania, sześć kartek. Zweryfikujesz?'), sz('Magazyn przy lotnisku. Kto trzyma palmy przy pasie?'),
      sz('A tam, patrz! Dlaczego on teraz odjeżdża?'), domel('Jadę za nim.'), sz('Pojedziesz? A wrócisz? Kto wraca?'),
    ],
  },
  { id: 'hangar', branch: 'money', spot: 'hangar', label: 'Magazyn', goal: 'Jedź za żółtym busem', prompt: '', hint: 'Jedzie na lotnisko, do magazynu z palmami.', auto: true, lines: [] },
  // Kamil's way: Domel puts on his watch, asks those who saw him go, and walks what they tell as if he were Kamil
  {
    id: 'ask', branch: 'kamil', spot: 'campfire', label: 'Ognisko', goal: 'Wróć do ogniska', prompt: 'Naciśnij E, aby zapytać, co się naprawdę stało', hint: 'Zaczęło się przy ognisku. Wszyscy tam byli.',
    lines: [
      domel('Nie ma go w Bukowinie.'), seat(4, 'Mówiłem „pewnie”. Ja dużo rzeczy mówię.'), domel('Co się tu stało? Tym razem wszystko.'), seat(1, 'Zabrałeś mu zegarek i wyrzuciłeś w pole.'),
      seat(0, 'Był po dziadku. Wiedziałeś o tym.'), domel('Gdzie poszedł?'), seat(3, 'W ciemność. Pytaj tych, co nie śpią po nocach.'),
    ],
  },
  {
    id: 'watch', branch: 'kamil', spot: 'field', label: 'Coś się świeci', goal: 'Znajdź zegarek w polu', prompt: 'Naciśnij E, aby podnieść zegarek', hint: 'Rzuciłem w tamtą stronę. Za ognisko, w trawę.',
    lines: [domel('„Dla Kamila, od dziadka”.'), domel('Stanął siedem po pierwszej.'), domel('Ponoszę go, aż będę mógł oddać.'), domel('Gdybym był Kamilem, gdzie bym poszedł?')],
  },
  {
    id: 'jurek', branch: 'kamil', spot: 'jurek', label: 'Człowiek z aparatem', goal: 'Znajdź tego, kto błyskał', prompt: 'Naciśnij E, aby zagadać do fotografa', hint: 'Błysk w lesie. Na wschód od ogniska, przed blokami.',
    lines: [
      jurek('Nie ruszaj się. To jej lepszy profil.'), domel('To jest kura.'), jurek('Jerzy. „Jurek”. Chodzę po świecie za kurami.'), domel('Widziałeś tej nocy mojego kumpla?'),
      jurek('Fotografowałem kurę. Wszedł mi w kadr.'), domel('Gdybym był Kamilem...'),
    ],
  },
  {
    id: 'kids', branch: 'kamil', spot: 'kids', label: 'Przemoknięte dzieciaki', goal: 'Znajdź trójkę dzieciaków na rowerach', prompt: 'Naciśnij E, aby pogadać z dzieciakami', hint: 'Koniec drogi za blokami. Dalej z nich kapie.',
    lines: [
      kid(0, 'Nie wolno nam mówić o wzgórzu.'), domel('O jakim wzgórzu?'), kid(1, 'O Wzgórzu Kammlera.'), kid(0, 'Po co to POWIEDZIAŁAŚ?'),
      domel('Widzieliście Kamila? Niebieska kurtka. Bez zegarka.'), kid(2, 'On jeden się z nas nie śmiał.'), domel('Gdybym był Kamilem...'),
    ],
  },
  {
    id: 'rockyta', branch: 'kamil', spot: 'rockyta', label: 'Trzy psy', goal: 'Znajdź Rockytę i trzy psy', prompt: 'Naciśnij E, aby zagadać do Rockyty', hint: 'Trzy psy, jeden Rockyta. Na drodze między blokami.',
    lines: [
      rockyta('Luna, sit. Leon, sitz. Binladen, siad.'), domel('Każdy mówi w innym języku?'), rockyta('Leon udaje, że nie zna niemieckiego.'), domel('Co to jest „etap weryfikacji”? Duchy tak mówią.'),
      rockyta('To nie jest po duchowemu. To jest po urzędowemu.'), rockyta('Czekają na pieczątkę. Od 1945.'), domel('A Kamil? Widziałeś go?'), rockyta('Psy zobaczyły go pierwsze.'), domel('Gdybym był Kamilem...'),
    ],
  },
  {
    id: 'skinder', branch: 'kamil', spot: 'skinder', label: 'Stary Skinder', goal: 'Odwiedź starego Skindera', prompt: 'Naciśnij E, aby pogadać ze Skinderem', hint: 'Mały domek na południe od podwórka z kamerami.',
    lines: [
      skinder('Cicho. Wiadomości lecą.'), domel('Tu nie ma telewizora.'), skinder('Wiem. Pamiętam wiadomości.'), domel('Kto go zabrał?'),
      skinder('Trzech w żółtym. A jeden chłopak na nich krzyczał.'), skinder('Osiemdziesiąt lat. Nikt się nigdy za mną nie wstawił.'), domel('Gdybym był Kamilem...'),
    ],
  },
  {
    id: 'trail', branch: 'kamil', spot: 'gate', label: 'Dom z kamerami', goal: 'Zapytaj człowieka z kamerami', prompt: 'Naciśnij E, aby zadzwonić', hint: 'Garaż 14, potem kamery. On widział wszystko.',
    lines: [man('Wiem, po co przyszedłeś. 3:32. Kamera jeden.'), domel('Pokaż.'), man('Nie spodoba ci się.')],
  },
  // nobody looked up, and nobody looked behind the hen
  {
    id: 'pepper', branch: 'kamil', spot: 'rockyta', label: 'Trzy psy', goal: 'Poproś Rockytę o psy', prompt: 'Naciśnij E, aby poprosić o psy', hint: 'Psy znajdują ludzi. Rockyta ma trzy.',
    lines: [
      domel('Twoje psy znajdą Kamila? To jego zegarek.'), rockyta('Binladen znajdzie kiełbasę w Niemczech.'), rockyta('Stał tutaj. A potem nic. Ani w lewo, ani w prawo.'), domel('Co im jest?'),
      rockyta('Pieprz. Przemytnicy sypią go na psy.'), rockyta('Luna mówi, że spadł z góry.'), man('Z GÓRY! Mówię to od DZIESIĘCIU LAT!'), domel('Kurtka leżała na pustej drodze. Też spadła.'),
      domel('A ten list? Był w garażu 14.'), rockyta('Dziwne. Cała strona i ani jednego pytania.'), rockyta('Ktoś się bardzo starał.'), domel('Kto w nocy patrzy w górę?'), rockyta('Jurek. Jeśli siedzi tam kura.'),
    ],
  },
  {
    id: 'photos', branch: 'kamil', spot: 'jurek', label: 'Człowiek z aparatem', goal: 'Zapytaj Jurka, co widział w górze', prompt: 'Naciśnij E, aby poprosić o zdjęcia', hint: 'Jurek całą noc robił zdjęcia. W lesie, u kur.',
    lines: [
      domel('Robisz zdjęcia w nocy. Widziałeś coś w górze?'), jurek('W górze? Ja patrzę na kury.'), jurek('Wszyscy patrzą na kurę. Nikt nie patrzy za kurę.'),
      domel('Po tanim piwie nic mi nie jest. Kocham tanie piwo.'), domel('Tylko po bezalkoholowym. Zawsze boli mnie głowa.'), jurek('A jak tam głowa dziś rano?'), domel('...'),
      domel('Kiedyś wypiłem jedno na Wzgórzu Kammlera. Byłem autem.'), domel('Zrobiło mi się niedobrze. I pół godziny zniknęło.'), jurek('Jakiego koloru była puszka?'), domel('...Żółta.'),
      jurek('Trzeci raz idę dookoła świata, Domel.'), jurek('Z dwóch pierwszych nie mam ani jednego zdjęcia.'), jurek('Masz. Kompot. I trzymaj się z dala od żółtego.'),
    ],
  },
  {
    id: 'confess', branch: 'kamil', spot: 'szelma', label: 'Szelma', goal: 'Zapytaj faceta w kapeluszu o garaż 14', prompt: 'Naciśnij E. Tym razem ty pytasz.', hint: 'Kapelusz, w czerwcu. W żywopłocie w Tomaszowie 2.',
    lines: [
      domel('Twój list. Cała strona i ani jednego pytania.'), sz('Jaki list?'), domel('Ten z garażu 14. Tym razem ja pytam.'),
      sz('Gdzie on o świcie liczy kasę? Przy pasie startowym?'), domel('A jak ona tam trafia?'), sz('Kto w nocy patrzy w górę? Co buczy o 3:33?'), sz('Cztery razy zapomnieliśmy. Będziesz omijał puszki?'), domel('Mam kompot.'),
    ],
  },
  {
    id: 'radio', branch: 'kamil', spot: 'gate', label: 'Dom z kamerami', goal: 'Powiedz o tym człowiekowi z kamerami', prompt: 'Naciśnij E, aby zadzwonić', hint: 'Jeśli ktoś na to czekał, to on.',
    lines: [
      domel('Coś ląduje na długim bloku. Co noc.'), man('Duże? Okrągłe? BUCZY?'), domel('No.'), man('WIEDZIAŁEM. Bierz moje radio. Policz im oczy.'), domel('A jak to zwykły balon?'), man('To NIGDY nie jest balon.'),
    ],
  },
  { id: 'roof', branch: 'kamil', spot: 'roof', label: 'Długi blok', goal: 'Bądź na dachu długiego bloku o 3:33', prompt: 'Naciśnij E, aby wsadzić motor do windy', hint: 'Długi blok. Jest tam winda.', lines: [domel('Motor jedzie windą. Nie pytajcie jak.')] },
  { id: 'jump', branch: 'kamil', spot: 'roof', label: 'Długi blok', goal: 'Wskocz na balon', prompt: '', hint: 'Deski na końcu dachu. Pełny gaz.', auto: true, from: 'roof', lines: [] },
  { id: 'finale', branch: 'kamil', spot: 'hangar', label: 'Magazyn', goal: 'Jedź do magazynu. On liczy o świcie.', prompt: '', hint: 'Magazyn przy lotnisku, ten z palmami.', auto: true, lines: [] },
]
/** What Kamil lived through. `night`: said in the scene; `walk`: said on the way, one after another; `after`: when Domel is himself again. */
export const NIGHTS: Record<'watch' | 'jurek' | 'kids' | 'rockyta' | 'skinder' | 'trail', { clock: string; night: Line[]; walk: Line[]; after: Line[] }> = {
  watch: {
    clock: '01:07',
    night: [kamil('To było po moim dziadku.'), domel('To niech ci da nowy.'), kamil('On nie żyje, Domel.'), seat(0, 'Uważaj na gitarę!'), kamil('Mam cię dosyć. DOSYĆ!')],
    walk: [domel('Wracaj tu!'), domel('KAMIL! Wracaj i się bij!'), domel('Au. Moja noga. Kto tu położył tę ziemię?')],
    after: [domel('Przewróciłem się o własne nogi. No jasne.'), domel('A potem błysk w lesie. Ktoś tam był.')],
  },
  jurek: {
    clock: '01:40',
    night: [
      jurek('Stój! Zasłaniasz jej światło.'), kamil('Fotografujesz kury. W nocy.'), jurek('W dzień tylko udają kury.'), kamil('Kim ty JESTEŚ?'),
      jurek('Jerzy. „Jurek”. Trzeci raz dookoła świata.'), kamil('I co było najpiękniejsze?'), jurek('Ta tutaj.'), jurek('A teraz idź. Drogą jedzie coś mokrego.'),
    ],
    walk: [kamil('Błyskawica? Nie ma ani jednej chmury.'), kamil('To... gdacze.')],
    after: [jurek('Kura wyszła idealnie. Twój kumpel mrugnął.'), jurek('Ale spójrz za niego. Trzy rowery.'), domel('Kapie z nich. Przecież nie padało.'), jurek('Na nas nie.')],
  },
  kids: {
    clock: '02:10',
    night: [
      kid(0, 'W prognozie: ani jednej chmury. Cały tydzień.'), kid(1, 'Chcieliśmy tylko upiec kiełbaski.'), kid(2, 'A ONI spytali, kto nam dał pozwolenie.'),
      kamil('Czemu jesteście mokrzy? Jest sucho.'), kid(0, 'Padało tylko na nas.'), kid(1, 'Nie stój w ciemności!'), kid(2, 'One nie lubią latarni!'), kamil('Kto nie lubi latarni?'),
      ghost('Eeetaaap... weeeryfiiikaaacjiii...'), kamil('Nie mówię po duchowemu.'),
    ],
    walk: [ghost('Eeetaaap...'), kamil('Latarnia. Latarnia. Gdzie następna latarnia?'), ghost('Doookuuumeeentyyy...')],
    after: [kid(0, 'Cały czas mówiły to samo.'), domel('Co mówiły?'), kid(2, 'Nikt nie wie. To nie jest ludzki język.'), kid(1, 'Rockyta zna wszystkie języki. Szukaj trzech psów.')],
  },
  rockyta: {
    clock: '02:45',
    night: [
      rockyta('Binladen cię lubi. Resztę gryzie.'), kamil('Mój najlepszy kumpel wyrzucił mi zegarek w pole.'), rockyta('Finowie mają słowo na takiego kumpla.'), kamil('Jakie?'), rockyta('Nie przy psach.'),
      rockyta('Mówią: telewizor. Spada.'), kamil('Gdzie?'), rockyta('U starego Skindera. Mieszka sam.'), kamil('No to ktoś musi tam iść.'),
    ],
    walk: [rockyta('Luna! Leon! BINLADEN! Cicho!'), rockyta('Głaszcz je! Bo obudzą wszystkie bloki!')],
    after: [rockyta('Pobiegł tam. A ja trzymałem trzy psy i nic.'), domel('Skinder. Telewizor w żółtym busie.')],
  },
  skinder: {
    clock: '03:20',
    night: [
      c(1, '...czterdzieści, pięćdziesiąt. Zajrzyj pod łóżko.'), c(2, 'A laska?'), c(0, 'Wszystko. Prezes lubi wszystko.'), skinder('Chłopcy. Ten telewizor to cały mój wieczór.'),
      kamil('Ej! Zostawcie go!'), c(0, 'Kto to?'), c(2, 'Nikt. Ale głośny.'), c(0, 'Brać go!'),
    ],
    walk: [c(2, 'Stój! Chcemy cię tylko doręczyć!'), c(0, 'Prezes nie lubi świadków!'), kamil('Numer 14. Mam klucz do czternastki.'), c(1, 'Moje kolana! Bierz busa!')],
    after: [skinder('Uciekał, żeby mnie zostawili. Za tamten róg.'), domel('Do garaży. Miał klucz do czternastki.')],
  },
  trail: {
    clock: '03:32',
    night: [kamil('Zaryglowane. Otwórz! To ja, Kamil!'), kamil('Słyszę, jak oddychasz!'), man('Trzy pytania. Ile gołębi jest prawdziwych?'), man('ŹLE.'), kamil('Powiedz Domelowi...')],
    walk: [kamil('Czternastka. Proszę.'), kamil('Dom z kamerami. On widzi wszystko.')],
    after: [
      man('Zapytałem go o gołębie.'), man('Odpowiedział jak normalny człowiek.'), domel('Więc nie otworzyłeś.'), man('...'), man('Od tamtej pory nie śpię.'),
      domel('Tu ślad się kończy. Dalej poszła tylko kurtka, drogą.'), domel('Kamil. Zegarek znowu chodzi.'),
    ],
  },
}
/** Rockyta's dogs, in the order of `DOGS`: the black one, the long brown one, the small white one. */
export const DOG_NAMES = ['Binladen', 'Leon', 'Luna']
/** What Kamil says to a dog that is quiet now; `left`: how many are not. */
export const goodDog = (dog: number, left: number): Line => kamil(`${dog === 2 ? 'Dobra' : 'Dobry'} ${DOG_NAMES[dog]}. ${left === 2 ? 'Jeszcze dwa.' : left ? 'Jeszcze jeden.' : 'Dobre psy, wszystkie.'}`)
/** The balloon, the hill and the good ending: what is said, scene by scene. */
export const SKY: Record<'roof' | 'flight' | 'hill' | 'finale' | 'after', Line[]> = {
  roof: [
    domel('Jestem na dachu. 3:32.'), man('Co widzisz? Ile mają oczu?'), domel('Anteny. Leżak. Czekaj.'), domel('Zero oczu. To jest balon.'), man('...'), man('Powtórz.'), domel('Balon pogodowy. Tak jest napisane. Pędzlem.'),
      domel('Czterech kurierów. Worki kasy. Dużo kasy.'), man('Dziesięć lat. DZIESIĘĆ LAT mówiłem, że to NIE balon.'), c(4, 'Co my zrobiliśmy z tamtym chłopakiem?'), c(3, 'Z jakim chłopakiem?'), c(4, 'Zapomniałem.'),
      c(5, 'Zawsze było nas czterech?'), c(3, 'Pij i ładuj.'), domel('Oni sami to piją.'), c(5, 'A to KTO?!'), c(3, 'Romek, Janusz, zweryfikować go! Ja lecę!'), c(3, 'Za dużo kasy! Spadamy! Pieprz za burtę!'),
  ],
  flight: [
    c(3, 'W mojej siatce jest motor!'), domel('Dobry wieczór.'), c(3, 'Ta siatka jest na POGODĘ!'), man('Kamera cztery widzi... balon.'), man('To naprawdę jest balon. Z motorem.'), domel('Przykro mi.'), man('To co się rozbiło na lotnisku?'),
      domel('Nie wiem. Ale ten w lesie chodzi w dresie.'), man('KTO chodzi w dresie?'), domel('Kosmita.'), man('...'), man('Czyli balon jest prawdziwy. A oni są ZA nim.'), man('Dzięki, młody. Teraz mogę spać.'), domel('Heniek. Gdzie to ląduje?'), c(3, 'Wzgórze Kammlera. Koło Bukowiny.'), c(3, 'Nigdy nie stoimy długo. Nikt tam nie stoi.'),
  ],
  hill: [
    c(3, 'Kasa z kosza, puszki do kosza. Szybko. I nie oddychać.'), domel('Kto tam krzyczy?'), c(3, 'Myśleliśmy, że ty wiesz.'), c(3, 'To tu było przed nami.'), domel('Znam to miejsce. Tu zgubiłem moje pół godziny.'),
      domel('Szkoła, gazownia, Instytut Pogody.'), domel('Trzy maszyny na jednym kablu. A kabel idzie...'), domel('...donikąd.'), ghost('Eeetaaap... weeeryfiiikaaacjiii...'), domel('Przecież cię wyłączyłem.'), c(3, 'Mówiłem! To nie NASZE!'),
      domel('Słoik. Po kompocie.'), domel('Kamil tu był.'), domel('Do magazynu. Zanim ktoś znowu zapomni.'),
  ],
  finale: [
    boss('Brawo. Brawo. Brawo. Trzy razy, Domel. Zawsze trzy razy.'), domel('Przyszedłem po telewizor.'), lizard('Telewizor jest na etapie weryfikacji. Ssss.'), boss('Stoisz tu piąty raz. I ani razu tego nie pamiętasz.'), boss('Całe Tomaszowo pije. Zapomina. I głosuje.'), boss('Miałem raz wielkiego rywala. Numer Dwa.'), boss('Pozbyłem się go jedną puszką. Dziś karmi gołębie.'), boss('Napij się, Domel. Zero procent. Obudzisz się przy ognisku.'),
      domel('Nie. Po tym zawsze boli mnie głowa.'), boss('I kto będzie pamiętał tę noc? Nikt.'), jurek('Za dwadzieścia druga. Mam zdjęcie.'), kid(1, 'Dziesięć po drugiej. Dalej jestem mokra.'), rockyta('Za kwadrans trzecia. Trzy psy to podpiszą.'), skinder('Dwadzieścia po trzeciej. Cały mój wieczór.'), man('TRZECIA TRZYDZIEŚCI DWA. KAMERA JEDEN.'),
      sz('A 3:33? Kto był tam o 3:33?'), boss('Nikt. Trzecia trzydzieści trzy jest moja.'), boss('Liczę do trzech. Raz.'), lizard('Dwa... Ssss.'), boss('Trzy to...'), kamil('Trzecia trzydzieści trzy.'), domel('KAMIL?!'), kamil('Byłem tam. Pamiętam wszystko.'),
      sz('Zamknąć BUZIE! To nie było pytanie!'), boss('Ja... Ja jestem...'), boss('Kim ja jestem?'), sz('Nazwisko?'), boss('Etap... weryfikacji.'), lizard('Telewizor... zweryfikowany. Ssss.'),
      domel('Byłeś kurierem?'), kamil('Założyłem czapkę. Nikt nie liczy kurierów.'), domel('Twój zegarek. Znowu chodzi.'), domel('Byłem chujem.'), kamil('Przecież mówiłem.'), jurek('Nikt się nie rusza! Wszyscy patrzą na kurę.'),
  ],
  after: [
    skinder('Cicho. Wiadomości lecą.'), domel('Wiem.'), man('Mam nową listę. Rzeczy prawdziwe.'), man('Raz: balony. Dwa: Stefan. Trzy: dresy.'), seat(4, 'Mówiłem, że Bukowina. Mówiłem czy nie mówiłem?'), seat(5, 'Piwko, Domel? Najtańsze.'), domel('Nareszcie.'),
      seat(1, 'A kto robił te duchy na wzgórzu?'), kamil('Myślałem, że wy.'), seat(3, 'My myśleliśmy, że kurierzy.'), domel('Co ty mi wtedy powiedziałeś?'), kamil('Nie pij tego, chuju.'), domel('I to wszystko?'), kamil('I to wszystko.'), seat(0, 'Uważaj na gitarę.'), ghost('Eeetaaap...'),
  ],
}
/** When Domel wakes up by the fire once too often. */
export const LOOP: Line[] = [INTRO[0], INTRO[2], sz('Dariusz Szelma. Czy my się znamy?')]
/** What the boss offers at the warehouse. */
export const OFFER = { ask: 'Żółta puszka. 0,0%.', drink: 'Wypij', no: 'Tylko tanie piwo' }
/** What he says instead when he has seen the bad end before. */
export const DREAMT = domel('Śniłeś mi się. Liczysz do trzech.')
/** Jurek's prints: a hen in front, and what is behind her. */
export const PRINTS: { clock: string; clues: Record<string, Line[]> }[] = [
  { clock: '0:50', clues: { yellow: [domel('Gość z Ciuchexu. Rozdaje wszystkim puszki.'), domel('Nie pamiętam go.'), jurek('Nikt nie pamięta. Właśnie to jest w puszce.')], jar: [domel('Kamil ma słoik.'), jurek('Jego babcia robi kompot. Z puszki nigdy nie pije.'), domel('Czyli on jeden wszystko pamięta.')] } },
  { clock: '3:33', clues: { round: [domel('Coś na długim bloku. Wielkie. Okrągłe.'), jurek('Serio? Ja patrzyłem na kurę.')] } },
  { clock: '3:34', clues: { hat: [domel('Za garażem 14. Płaszcz i kapelusz. Ucieka.'), domel('Kto nosi kapelusz w czerwcu?')] } },
]
/** What Domel asks Szelma, and what a man of questions says when he has to answer. */
export const CONFESS: { ask: string; says: Line[] }[] = [
  { ask: 'Kto oddychał za drzwiami?', says: [sz('Kto oddycha tak głośno, kiedy się boi?'), domel('Otworzyłeś?'), sz('...'), sz('Nie.'), domel('To nie było pytanie.'), sz('Wiem.')] },
  { ask: 'Dlaczego boisz się Kamila?', says: [sz('Pije kompot. Pamięta wszystko.'), sz('A komu powie, ten jest następny. Powiedział mnie.'), sz('Dałem mu klucz. A potem zaryglowałem drzwi.')] },
  { ask: 'Skąd wiesz, jak się nazywam?', says: [sz('Z mojego notesu. Poznaliśmy się cztery razy.'), sz('Za każdym razem to rozwiązałeś, Domel.'), sz('A potem ktoś otworzył puszkę.')] },
]
/** The three machines on the hill, by what is written on them. */
export const DEVICES: Record<'smoke' | 'chain' | 'horns', Line> = { smoke: domel('Maszyna do dymu. Ze szkolnej dyskoteki.'), chain: domel('Łańcuch na silniku. „Gazownia”.'), horns: domel('Głośniki. „Instytut Pogody. Krzyki, strona B”.') }
/** On the roof: what they shout and when, and what Domel says before he tries again. */
export const ROOF: { says: Line[]; cues: number[]; again: Record<'fell' | 'gone' | 'beaten', Line> } = {
  says: [domel('Deski, po lewej. Pełny gaz.'), c(5, 'On ma MOTOR. Na DACHU.'), c(4, 'Nie jesteś zweryfikowany!'), c(3, 'Lecimy w górę! Nara, frajerzy!')], cues: [0.2, 3.4, 9, 15],
  again: { fell: domel('Nie trafiłem w balon. Nikomu ani słowa. Jeszcze raz.'), gone: domel('Odleciał beze mnie. Jeszcze raz.'), beaten: domel('Au. Jeszcze raz, i szybciej.') },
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
/** Places that still have something to say later: one answer at a time, going round. */
export const EXTRAS: Extra[] = [{
  id: 'again', after: 'campfire', until: 'finale', spot: 'campfire', label: 'Ognisko', prompt: 'Naciśnij E, aby zapytać jeszcze raz',
  talks: [
    [domel('Co on mi powiedział?'), seat(0, 'Jedno słowo, stary. Jedno słowo.')],
    [domel('Aż tak źle było?'), seat(5, 'Cały wieczór szukałeś zaczepki.')],
    [domel('Wrócił?'), seat(1, 'Dalej go nie ma. Siadaj, weź oranżadę.')],
  ],
}, {
  id: 'reread', after: 'letter', spot: 'garage', label: 'Garaż 14', prompt: 'Naciśnij E, aby przeczytać list jeszcze raz', letter: LETTER, talks: [[domel('Kim ty jesteś?')], [domel('To były dobre drzwi.')]],
}, {
  id: 'pester', after: 'waybill', spot: 'van', label: 'Żółty bus', prompt: 'Naciśnij E, aby znowu zapytać o Kamila',
  talks: [
    [domel('Gdzie jest Kamil?'), c(0, 'Ugh... na drzewie... idź... wleź...')],
    [domel('Skinder odzyska telewizor?'), c(1, 'Mmm... Skinder nic nie wie...')],
    [domel('Kto to jest Prezes?'), c(2, 'Dowiesz się... młody...')],
  ],
}, {
  id: 'hedge', after: 'szelma', spot: 'szelma', label: 'Tomaszowo 2', prompt: 'Naciśnij E, aby zapytać faceta w żywopłocie',
  talks: [
    [domel('Kto to jest?'), sz('Siedziałbym w żywopłocie, gdybym wiedział?')],
    [domel('Czemu w żywopłocie?'), sz('A gdzie indziej wszystko słychać?')],
    [domel('Co mam teraz robić?'), sz('A co zrobiłby Kamil? Hm? Co by zrobił?')],
  ],
}, {
  id: 'hens', after: 'jurek', spot: 'jurek', label: 'Człowiek z aparatem', prompt: 'Naciśnij E, aby zapytać Jurka o świat',
  talks: [[domel('Gdzie teraz idziesz?'), jurek('Do Portugalii. Podobno mają tam koguta.')], [domel('Ludzi też fotografujesz?'), jurek('Raz. Mrugnęła.')], [domel('Czemu kury?'), jurek('Nikt inny nie pyta, co u nich.')]],
}, {
  id: 'soaked', after: 'kids', spot: 'kids', label: 'Przemoknięte dzieciaki', prompt: 'Naciśnij E, aby zapytać, czy już wyschły',
  talks: [[domel('Dalej mokrzy?'), kid(1, 'Na mnie dalej pada.')], [domel('Wrócicie tam?'), kid(0, 'Kiełbaski dalej tam są.')], [domel('Idźcie do domu.'), kid(2, 'Mama spyta, kto nam dał pozwolenie.')]],
}, {
  id: 'home', after: 'finale', spot: 'campfire', label: 'Ognisko', prompt: 'Naciśnij E, aby posiedzieć z Kamilem',
  talks: [[domel('Kompot?'), kamil('Babcia zrobiła czterdzieści słoików.')], [domel('Widziałeś, kto robi te duchy?'), kamil('Widziałem kabel. Szedł donikąd.')], [seat(4, 'Bukowina. Mówiłem. MÓWIŁEM.'), kamil('Mówiłeś, Łysy.')], [domel('Fajny zegarek.'), kamil('Nawet o tym nie myśl.')]],
}, {
  id: 'news', after: 'finale', spot: 'skinder', label: 'Stary Skinder', prompt: 'Naciśnij E, aby obejrzeć wiadomości ze Skinderem',
  talks: [[domel('Co leci?'), skinder('Pogoda. Mówią, że dziś bez balonów.')], [domel('Dobry film?'), skinder('Cicho. Teraz będzie najlepsze.')]],
}, {
  id: 'list', after: 'finale', spot: 'gate', label: 'Dom z kamerami', prompt: 'Naciśnij E, aby zadzwonić',
  talks: [[man('Balony są prawdziwe. Zapisałem.'), domel('A gołębie?'), man('Nie wszystko naraz.')], [domel('Spałeś?'), man('Jedenaście godzin. Kamera cztery też.')]],
}, {
  id: 'tongues', after: 'rockyta', spot: 'rockyta', label: 'Trzy psy', prompt: 'Naciśnij E, aby poprosić Rockytę o słówko',
  talks: [[domel('Jak jest po fińsku „przepraszam”?'), rockyta('Nie mówi się. Przynosi się drewno.')], [domel('Co powiedziała Luna?'), rockyta('Że pachniesz ogniskiem. I winą.')], [domel('Znasz kurierski?'), rockyta('Trzy słowa. Daj, jeszcze, Prezes.')]],
}, {
  id: 'evening', after: 'skinder', until: 'finale', spot: 'skinder', label: 'Stary Skinder', prompt: 'Naciśnij E, aby posiedzieć ze Skinderem',
  talks: [[domel('Co dziś leci?'), skinder('Film. Już widziałem. Opowiem ci.')], [domel('Odzyskam twój telewizor.'), skinder('Najpierw odzyskaj chłopaka.')]],
}]
/** The man with the cameras, when somebody only rings to see what happens. */
export const BUZZER = [man('Nikt tu nie mieszka. Idź stąd.'), man('Abonament zapłaciłem w 1994. Idź sobie.'), man('W styczniu staną komputery. Wtedy pogadamy.'), man('Nie, nie chcę Internetu.'), man('Jesteś z gazowni? Pokaż ręce.')]
/** What comes out of his loudspeaker. */
export const FORT_LINES = {
  near: ['Kamera dwa cię widzi.', 'Kamera cztery cię widzi. Kamera cztery nigdy nie śpi.', 'Bliżej już nie.', 'Jedź dalej. Nic tu nie ma. To normalny dom.', 'Znam twój wydech. Mam go na taśmie.', 'Na lotnisku nie ma żadnego balonu. NIGDY NIE BYŁO.'],
  /** after the night of the balloon */
  calm: ['Kamera cztery spała w nocy. Ja też.', 'To był balon. Mam go na taśmie. BALON.', 'To czego chce ten w dresie?', 'Pomachałem dziś gołębiowi. Odmachał. Hm.', 'Balony są prawdziwe. Jedź dalej.'],
  /** to somebody who has seen one of the wrecks */
  seen: ['Ty też to widziałeś. Nie kłam. Kamera dwa widziała twoją minę.', 'Balon pogodowy. HA!'],
  fence: ['SŁYSZAŁEM TO.', 'Ten płot był droższy niż ty.', 'To pierwsze ostrzeżenie. Liczę.', 'KTO DOTKNĄŁ PŁOTU?'],
  glass: ['NADLATUJE!', 'Szkło! Dobrze. Będzie więcej szkła na mur.', 'Zapisuję to.'],
  yard: ['Nie wejdź na miny. Żart. Chyba.', 'Ręce tak, żeby widziała je kamera jeden.', 'Fasolka jest policzona.'],
}
/** What the couriers say to anybody who stops near a yellow van, and to whoever throws a bottle at them. */
export const CIUCHEX = {
  near: ['Ciuchex. Dowozimy. Czasami.', 'Jedź dalej. Prezes patrzy.', 'Koszulka? Jeden rozmiar. Twój.', 'Ciuchex Soda. Twoje zęby to zapamiętają.', 'Zwrotów nie ma. Prezes nie znosi zwrotów.', 'Prezes widzi każdego busa. Każdego.', 'To normalny bus. Na paczki.', 'Chcesz paczkę? To idź sobie.'],
  hit: ['EJ! To własność firmy!', 'Prezes się o tym dowie!', 'Duży błąd, młody. Duży.'],
  /** when they shoot */
  fight: ['Brać go!', 'Nie ruszaj się, młody!', 'Za Prezesa!', 'Przeładować! PRZEŁADOWAĆ!', 'Kto go nauczył strzelać?!', 'Strzelaj w opony!'],
}
/** the first time his name is seen on a wall */
export const TAG_LINE = domel('Nawet ściany gadają o Kamilu.')
export const THE_END = 'Ciąg dalszy nastąpi', GOOD_END = 'Koniec. Jeździj, gdzie chcesz.'
