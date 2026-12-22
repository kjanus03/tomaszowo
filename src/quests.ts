/** The words and the order of the story. Domel remembers a campfire and that he is angry at Kamil, nothing else. */
import type { Extra, Line, Step } from './story'

const domel = (text: string): Line => ({ who: 'domel', text }), man = (text: string): Line => ({ who: 'man', text }), seat = (who: number, text: string): Line => ({ who, text })   // seat 0 plays the guitar
/** the couriers at the van by the playground: 0 has the bat, 1 counts the money, 2 has something in his belt */
const c = (n: 0 | 1 | 2, text: string): Line => ({ who: `c${n}`, text }), sz = (text: string): Line => ({ who: 'szelma', text })

export const INTRO = [domel('My head. There was a campfire.'), domel('Kamil was there. I am so angry at him.'), domel('Why am I angry at him?')]
/** What lies on the table in garage 14, one paragraph after another. Nobody signed it. */
export const LETTER = [
  'Domel,',
  'If you are reading this, you kicked my door. That is fine. It was never a good door.',
  'I am leaving before it gets dark. I am not afraid of you. I am afraid of Kamil.',
  'You don\'t remember last night and nobody will tell you. They will say he is in Bukowina. Ask them who saw him go.',
  'Take the blue car, I can\'t be seen in it any more. It is behind the garages, in the yard with the cameras and the barbed wire. The man there trusts nobody. Press the buzzer and say "antenna".',
  'Don\'t call me. He listens.',
  'Burn this.',
]
/** What fell out of a courier's jacket. */
export const WAYBILL = [
  'CIUCHEX KURIER EXPRESS 24h. Waybill no. 333/III.',
  'From: —',
  'To: III. Into his own hands only.',
  'Address: TOMASZOWO 2, plot 3. Osiedle Słoneczne, past the school.',
  'Contents: documents. Cash. Documents.',
  'Note: etap weryfikacji. Do not ask. Do not count. Do not open.',
  'Driver: Zbychu',
]
/** The board at the gate of the building site on plot 3. */
export const BOARD = [
  'BUILDING SITE. TOMASZOWO 2, PLOT 3.',
  'Works: a villa with three pools. Stage III of III.',
  'Investor: ████████████',
  'Site manager: ████████',
  'Building permit: etap weryfikacji',
  'Paid for by: the renovation of schools in Żagań (roofs, windows, roofs again)',
  'Ready: once verified.',
  'Unauthorised persons will be verified.',
]
/** At the buzzer. He asks, the player answers; the last answer is typed: it was in the letter. */
export const GATE = {
  first: { ask: 'WHO SENT YOU?', options: ['The gas company', 'Nobody', 'I came for the blue car'] },
  gas: [man('I KNEW IT.'), man('Gas is a lie. I cook on batteries.')], nobody: [man('Nobody? He was here yesterday.'), man('I sent him away too.')],
  word: [man('Then you know what to say.'), man('One word. I have waited since 1989.')],
  wrong: [man('WRONG. The gas company says that too.'), man('WRONG. Camera three is laughing at you.'), man('WRONG. I am writing this down.'), man('WRONG. It sits on the roof, boy. ON THE ROOF.')],
  doubt: domel('The word. It was in the letter from the garage.'),
  right: [man('...'), man('Should have said so.')],
  test: [man('But a letter can be read by anybody. The gas company reads letters.'), man('There are three tins on my fence.'), man('The gas company cannot throw.')],
  hits: [man('One. Luck.'), man('Two. The wind.'), man('Three. You are not the gas company.')],
  miss: [man('Litter. I will count that.'), man('My grandmother throws better. She is dead.'), man('That is what the gas company would do.')],
  open: [man('Do not touch the fence. Do not touch the gnome.')],
}
/** Looking through Szelma's binoculars: one clue, the questions it raises. */
export const CLUES: Record<'desks' | 'pools' | 'faces', Line[]> = {
  desks: [sz('School desks. In a villa. Why?'), sz('Did you know Żagań fixed its school roofs this year?'), sz('Three times. Same roofs. Who pays three times for one?')],
  pools: [sz('One pool, two pools, three. Who swims in three?'), sz('And where does the extra money go? Into yellow vans?'), sz('Cash in parcels, every night, by courier. To here.')],
  faces: [sz('Who is behind it? A handsome man. No name. Why no name?'), sz('He thinks three moves ahead. First a town. Then votes?'), sz('And then? Żagań? The county? Warsaw? Who stops him?')],
}
/** His notebook, on the way of the money. Three questions, six papers, one verification. */
export const CASE = {
  questions: [{ text: 'Who pays?', card: 'roofs' }, { text: 'Who carries it?', card: 'waybill' }, { text: 'Where does it go at night?', card: 'palms' }],
  cards: [
    { id: 'tv', text: 'The television of old Skinder' }, { id: 'roofs', text: 'School roofs, repaired three times' }, { id: 'balloon', text: 'A weather balloon that is not one' },
    { id: 'palms', text: 'Photo: palms by a runway. Lights at 3:33' }, { id: 'waybill', text: 'Waybill 333/III. Driver: Zbychu' }, { id: 'pools', text: 'Three pools. No water yet' },
  ],
  some: [sz('Something is wrong here. What?'), sz('Would you bet your bike on that?'), sz('One right, or two? Do I look like a man who tells?')],
  right: sz('Verified. Twenty years, and who solves it? A boy on a motorbike?'),
}
/** The only words of the night he does not remember. What Kamil said before is not heard. */
export const NIGHT: Line = domel('Mnie chujem??')
/** What the driver of the yellow van shouts when he is followed too closely. */
export const DRIVER = ['What are you, my shadow?', 'Read the back: KEEP AWAY.', 'I brake for nobody!']
export const STEPS: Step[] = [
  {
    id: 'campfire', spot: 'campfire', label: 'Campfire', goal: 'Find the campfire', prompt: 'Press E to ask about Kamil', hint: 'Smoke, behind the forest in the west.',
    near: seat(3, 'Domel! You are alive!'),
    lines: [domel('Where is Kamil?'), seat(1, 'Kamil is not here.'), seat(0, 'You really don\'t remember? Wow.'), domel('No. Nothing.'), seat(4, 'He must be in Bukowina by now...'), domel('Then I am going to Bukowina.')],
  },
  {
    id: 'jacket', spot: 'jacket', label: 'Road to Bukowina', goal: 'Take the road to Bukowina', prompt: 'Press E to pick up the jacket', hint: 'South. Past the plant and straight on.', sound: 'pocket',
    near: domel('Something is lying on the road.'),
    lines: [domel('This is Kamil\'s jacket.'), domel('Great. Now I am angry and I have a jacket.'), domel('A key in the pocket. Number 14.')],
  },
  {
    id: 'garage', spot: 'garage', label: 'Garage 14', goal: 'Find garage 14', prompt: 'Press E to try the key', hint: 'The garages are behind the blocks on Brzozowa.', sound: 'lock',
    lines: [domel('It fits. It even turns.'), domel('And it is bolted from the inside.')],
  },
  {
    id: 'kick', spot: 'garage', label: 'Garage 14', goal: 'Get into garage 14', prompt: 'Press E to kick the door in', hint: 'A bolt is only a bolt. Garage 14.', sound: 'kick',
    lines: [domel('Hello?'), domel('Nobody. The back window is open.'), domel('Somebody left a letter. With my name on it.')],
  },
  {
    id: 'letter', spot: 'garage', label: 'Garage 14', goal: 'Read the letter in garage 14', prompt: 'Press E to read the letter', hint: 'The letter is still on the table in garage 14.', sound: 'paper', letter: LETTER,
    lines: [domel('Afraid of Kamil? Of Kamil?'), domel('He cries at cartoons.'), domel('Fine. Cameras and barbed wire, behind the garages.')],
  },
  {
    id: 'gate', spot: 'gate', label: 'House with cameras', goal: 'Find the yard with the cameras', prompt: 'Press E to press the buzzer', hint: 'Behind the garages. Cameras, wire, a blue car.', sound: 'buzz',
    lines: [man('Who sent you? The gas company?'), domel('I came for the blue car.'), man('There is no blue car.'), domel('I can see it.'), man('...'), domel('Antenna.')],
  },
  {
    id: 'tins', spot: 'gate', label: 'House with cameras', goal: 'Knock three tins off his fence', prompt: '', hint: 'Three tins on the fence. Q throws a bottle, so does a click.', auto: true, lines: [],
  },
  {
    id: 'car', spot: 'car', label: 'Blue car', goal: 'Take the blue car', prompt: 'Press E to take the blue car', hint: 'The gate is open and the car is blue.', sound: 'pocket',
    lines: [man('Wait. Your friend. Camera four never sleeps.'), man('The couriers saw him that night. Look.'), man('The yellow vans. They see everybody.'), man('Here the tape ends. Every tape ends at 3:33.'), domel('Full tank. And a map of Bukowina on the seat.'), domel('The bike goes in the boot. Do not ask how.'), man('Drive. And do not smile at camera four.')],
  },
  {
    id: 'couriers', spot: 'van', label: 'Yellow van', goal: 'Find the yellow van by the playground', prompt: 'Press E to talk to the couriers', hint: 'A yellow van, by the playground. Nobody misses yellow.',
    near: c(0, 'No parcels today. Keep riding.'),
    lines: [
      domel('Ciuchex? You deliver parcels?'), c(0, 'We deliver. Sometimes we also collect.'), c(1, '...forty, fifty. The old man had more under the bed.'), c(0, 'Shut up, Zbychu.'),
      domel('I am looking for Kamil. You saw him that night.'), c(2, 'That night we were at Skinder\'s. I mean, at work.'), domel('Is that a television in your van?'), c(1, 'It is a parcel. For Skinder. We deliver it away from him.'),
      c(0, 'The Prezes does not like questions.'), domel('Who is the Prezes?'), c(2, 'The Prezes is everywhere. The Prezes is in every van.'), c(2, 'And this in my belt is not a hair dryer. Clear?'),
      c(0, 'T-shirt? Soda? No? Then go climb a tree.'), domel('SKINDER on a box. A walking stick in the back.'), domel('Couriers, my foot.'), c(2, 'He saw the box.'), c(0, 'Get him!'),
    ],
  },
  {
    id: 'shootout', spot: 'van', label: 'Yellow van', goal: 'Knock out the couriers', prompt: '', auto: true, hint: 'F shoots. Keep moving: they cannot hit what is fast.',
    lines: [c(1, 'Ugh... the Prezes... will verify you...'), domel('Something fell out of his jacket.')],
  },
  {
    id: 'waybill', spot: 'waybill', label: 'Yellow van', goal: 'Take what fell out of his jacket', prompt: 'Press E to pick up the paper', hint: 'A paper by the yellow van, next to the couriers.', sound: 'paper', letter: WAYBILL,
    lines: [domel('Tomaszowo 2? There is only one Tomaszowo.'), domel('Osiedle Słoneczne. Plot 3. Past the school.')],
  },
  {
    id: 'szelma', spot: 'szelma', label: 'Tomaszowo 2', goal: 'Find Tomaszowo 2', prompt: 'Press E to talk to the man in the hedge', hint: 'Osiedle Słoneczne. North-east, past the school.',
    near: sz('Psst! In the hedge. Did they shoot at you too?'),
    lines: [
      sz('Dariusz Szelma. Who else would ask the questions?'), domel('Who are you hiding from?'), sz('Why tell you, when you can look? Take the glasses.'),
      domel('What is this place?'), sz('Tomaszowo 2. A new town, a better one. Better for whom?'), sz('Every question gets the same answer: etap weryfikacji.'), sz('Who verifies the verifier, Domel? Who?'), domel('How do you know my name?'), sz('Why did Kamil run? What did he see that night?'), sz('Why don\'t you go and look at plot 3?'),
    ],
  },
  {
    id: 'villa', spot: 'villa', label: 'Plot 3', goal: 'Look at plot 3', prompt: 'Press E to read the site board', hint: 'Plot 3 is the building site by the road into Tomaszowo 2.', sound: 'paper', letter: BOARD,
    lines: [domel('School money. Courier cash. A villa with three pools.'), domel('And Kamil saw something he should not have.')],
  },
  {
    id: 'choice', spot: 'villa', label: 'Plot 3', goal: 'Choose what comes next', prompt: '', hint: 'Szelma and the money, or Kamil?', auto: true, lines: [],
    choice: [
      { text: 'Follow the money with Szelma', branch: 'money', lines: [domel('Fine, Szelma. Show me where the money goes.')] },
      { text: 'Forget the villa, keep looking for Kamil', branch: 'kamil', lines: [domel('Pools and schools. Not my problem.'), domel('Where are you, Kamil?')] },
    ],
  },
  {
    id: 'follow', branch: 'money', spot: 'szelma', label: 'Szelma', goal: 'Go back to Szelma', prompt: 'Press E to ask Szelma about the money', hint: 'Szelma is in the hedge across the road from plot 3.',
    lines: [
      sz('You came back. Why? Curiosity? Or something worse?'), sz('My notebook. Three questions, six papers. Can you verify?'), sz('The warehouse by the airfield. Who keeps palms by a runway?'),
      sz('And there, look! Why does he leave now?'), domel('I will follow him.'), sz('Will you? And will you come back? Who comes back?'),
    ],
  },
  { id: 'hangar', branch: 'money', spot: 'hangar', label: 'Warehouse', goal: 'Follow the yellow van', prompt: '', hint: 'He drives to the airfield, to the warehouse with the palms.', auto: true, lines: [] },
]
const boss = (text: string): Line => ({ who: 'boss', text }), lizard = (text: string): Line => ({ who: 'lizard', text })
/** The bad end at the warehouse: the man with no name, in Polish, then one shot. Nobody can do anything about it. */
export const MONOLOGUE: Line[] = [
  boss('Brawo. Brawo. Brawo. Trzy razy, Domel. Zawsze trzy razy.'), boss('Wychodzimy tutaj na przeciw... ludziom, którzy zadają pytania.'),
  boss('A wiesz, jak im odpowiadamy? Basenem. Bramą. Złotem.'), boss('Jeżeli chodzi o dachy, przeciekają. Jeżeli chodzi o pieniądze, też.'),
  lizard('Przeciekają do nas, szefie. Kropla po kropli. Ssss.'), boss('Pierwszy dach. Drugi dach. I mamy trzeci konkurs!'),
  lizard('Konkurs składania dokumentów. Termin minął wczoraj. Twój wniosek nie wpłynął.'), boss('Szkoła? To taka bardzo fajna szkoła związana ze środowiskiem lokalnym!'),
  boss('Lokalnym. Lokalnym! Lo-kal-nym! Ha... ha... ha...'), boss('Szelma nigdy nie był nawet blisko zrozumienia skali przekrętu. Ty też nie.'),
  boss('Wiesz, ile kosztuje cisza w Tomaszowie? Trzy złote. I jedna kula.'), boss('Liczę do trzech. Raz.'),
  lizard('Dwa... Ssss.'), boss('Trzy to ja, Domel. I tutaj konkurs.'),
  boss('Prawda jest taka, że gra od początku była na etapie weryfikacji.'),
]
/** the revolver comes up when he starts to count */
export const AIM_FROM = MONOLOGUE.findIndex(l => l.text.startsWith('Liczę do trzech'))
/** Places that still have something to say later: one answer at a time, going round. */
export const EXTRAS: Extra[] = [{
  id: 'again', after: 'campfire', spot: 'campfire', label: 'Campfire', prompt: 'Press E to ask again',
  talks: [
    [domel('What did he say to me?'), seat(0, 'One word, man. One word.')],
    [domel('Was it that bad?'), seat(5, 'You were looking for a fight all evening.')],
    [domel('Is he back?'), seat(1, 'Still not here. Sit down, have an orange soda.')],
  ],
}, {
  id: 'reread', after: 'letter', spot: 'garage', label: 'Garage 14', prompt: 'Press E to read the letter again', letter: LETTER, talks: [[domel('Who are you?')], [domel('It was a good door.')]],
}, {
  id: 'pester', after: 'waybill', spot: 'van', label: 'Yellow van', prompt: 'Press E to ask about Kamil again',
  talks: [
    [domel('Where is Kamil?'), c(0, 'Ugh... up a tree... go and climb...')],
    [domel('Does Skinder get his television back?'), c(1, 'Mmmh... Skinder knows nothing...')],
    [domel('Who is the Prezes?'), c(2, 'You will... find out... kid...')],
  ],
}, {
  id: 'hedge', after: 'szelma', spot: 'szelma', label: 'Tomaszowo 2', prompt: 'Press E to ask the man in the hedge',
  talks: [
    [domel('Who is he?'), sz('Would I sit in a hedge if I knew?')],
    [domel('Why a hedge?'), sz('Where else do you hear everything?')],
    [domel('What do I do now?'), sz('What would Kamil do? Hm? What would he do?')],
  ],
}]
/** The man with the cameras, when somebody only rings to see what happens. */
export const BUZZER = [man('Nobody lives here. Go away.'), man('I paid for the television in 1994. Leave.'), man('The computers stop in January. Then we talk.'), man('No, I do not want the Internet.'), man('Are you the gas company? Show me your hands.')]
/** What comes out of his loudspeaker. */
export const FORT_LINES = {
  near: ['Camera two sees you.', 'Camera four sees you. Camera four never sleeps.', 'That is close enough.', 'Keep riding. Nothing to see. It is a normal house.', 'I know your exhaust. I have it on tape.', 'There is no balloon at the airfield. THERE NEVER WAS.'],
  /** to somebody who has seen one of the wrecks */
  seen: ['You have seen it too. Do not lie. Camera two saw your face.', 'Weather balloon. HA!'],
  fence: ['I HEARD THAT.', 'That fence cost more than you.', 'That is one strike. I am counting.', 'WHO TOUCHED THE FENCE?'],
  glass: ['INCOMING!', 'Glass! Good. More glass for the wall.', 'I am writing this down.'],
  yard: ['Do not step on the mines. Joke. Maybe.', 'Hands where camera one can see them.', 'The beans are counted.'],
}
/** What the couriers say to anybody who stops near a yellow van, and to whoever throws a bottle at them. */
export const CIUCHEX = {
  near: ['Ciuchex. We deliver. Sometimes.', 'Keep riding. The Prezes is watching.', 'T-shirt? One size. Your size.', 'Ciuchex Soda. Your teeth will remember it.', 'No refunds. The Prezes hates refunds.', 'The Prezes sees every van. Every one.', 'This is a normal van. For parcels.', 'You want a parcel? Then go away.'],
  hit: ['HEY! That is company property!', 'The Prezes will hear about this!', 'Big mistake, kid. Big.'],
  /** when they shoot */
  fight: ['Get him!', 'Hold still, kid!', 'For the Prezes!', 'Reload! RELOAD!', 'Who taught him to shoot?!', 'Shoot the tyres!'],
}
/** the first time his name is seen on a wall */
export const TAG_LINE = domel('Even the walls talk about Kamil.')
export const THE_END = 'To be continued'
