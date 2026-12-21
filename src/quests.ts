/** The words and the order of the story. Domel remembers a campfire and that he is angry at Kamil, nothing else. */
import type { Extra, Line, Step } from './story'

const domel = (text: string): Line => ({ who: 'domel', text }), man = (text: string): Line => ({ who: 'man', text }), seat = (who: number, text: string): Line => ({ who, text })   // seat 0 plays the guitar
/** the couriers at the van by the playground: 0 has the bat, 1 counts the money, 2 has something in his belt */
const c = (n: 0 | 1 | 2, text: string): Line => ({ who: `c${n}`, text })

export const INTRO = [domel('My head. There was a campfire.'), domel('Kamil was there. I am so angry at him.'), domel('Why am I angry at him?')]
export const STEPS: Step[] = [
  {
    id: 'campfire', spot: 'campfire', label: 'Campfire', goal: 'Find the campfire', prompt: 'Press E to ask about Kamil', hint: 'Smoke, behind the forest in the west.',
    near: seat(3, 'Domel! You are alive!'),
    lines: [domel('Where is Kamil?'), seat(1, 'Kamil is not here.'), seat(0, 'You really don\'t remember? Wow.'), seat(4, 'He must be in Bukowina by now...'), domel('Then I am going to Bukowina.')],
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
    id: 'letter', spot: 'garage', label: 'Garage 14', goal: 'Read the letter in garage 14', prompt: 'Press E to read the letter', hint: 'The letter is still on the table in garage 14.', sound: 'paper', letter: true,
    lines: [domel('Afraid of Kamil? Of Kamil?'), domel('He cries at cartoons.'), domel('Fine. Cameras and barbed wire, behind the garages.')],
  },
  {
    id: 'gate', spot: 'gate', label: 'House with cameras', goal: 'Find the yard with the cameras', prompt: 'Press E to press the buzzer', hint: 'Behind the garages. Cameras, wire, a blue car.', sound: 'buzz',
    lines: [man('Who sent you? The gas company?'), domel('I came for the blue car.'), man('There is no blue car.'), domel('I can see it.'), man('...'), domel('Antenna.'), man('Should have said so. Do not touch the fence.')],
  },
  {
    id: 'car', spot: 'car', label: 'Blue car', goal: 'Take the blue car', prompt: 'Press E to take the blue car', hint: 'The gate is open and the car is blue.', sound: 'pocket',
    lines: [domel('Full tank. And a map of Bukowina on the seat.'), domel('The bike goes in the boot. Do not ask how.'), man('Your friend? The couriers saw him that night.'), man('The yellow vans. They see everybody.'), man('Drive. And do not smile at camera four.')],
  },
  {
    id: 'couriers', spot: 'van', label: 'Yellow van', goal: 'Find the yellow van by the playground', prompt: 'Press E to talk to the couriers', hint: 'A yellow van, by the playground. Nobody misses yellow.',
    near: c(0, 'No parcels today. Keep riding.'),
    lines: [
      domel('Ciuchex? You deliver parcels?'), c(0, 'We deliver. Sometimes we also collect.'), c(1, '...forty, fifty. The old man had more under the bed.'), c(0, 'Shut up, Zbychu.'),
      domel('I am looking for Kamil. You saw him that night.'), c(2, 'That night we were at Skinder\'s. I mean, at work.'), domel('Is that a television in your van?'), c(1, 'It is a parcel. For Skinder. We deliver it away from him.'),
      c(0, 'The Prezes does not like questions.'), domel('Who is the Prezes?'), c(2, 'The Prezes is everywhere. The Prezes is in every van.'), c(2, 'And this in my belt is not a hair dryer. Clear?'),
      c(0, 'T-shirt? Soda? No? Then go climb a tree.'), domel('SKINDER on a box. A walking stick in the back.'), domel('Couriers, my foot.'),
    ],
  },
]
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
/** Places that still have something to say later: one answer at a time, going round. */
export const EXTRAS: Extra[] = [{
  id: 'again', after: 'campfire', spot: 'campfire', label: 'Campfire', prompt: 'Press E to ask again',
  talks: [
    [domel('What did he say to me?'), seat(0, 'One word, man. One word.')],
    [domel('Was it that bad?'), seat(5, 'You were looking for a fight all evening.')],
    [domel('Is he back?'), seat(1, 'Still not here. Sit down, have an orange soda.')],
  ],
}, {
  id: 'reread', after: 'letter', spot: 'garage', label: 'Garage 14', prompt: 'Press E to read the letter again', letter: true, talks: [[domel('Who are you?')], [domel('It was a good door.')]],
}, {
  id: 'pester', after: 'couriers', spot: 'van', label: 'Yellow van', prompt: 'Press E to ask about Kamil again',
  talks: [
    [domel('Where is Kamil?'), c(0, 'Up a tree. Go and look. Climb.')],
    [domel('Does Skinder know about his television?'), c(1, 'Skinder is old. Skinder knows nothing.')],
    [domel('Can I talk to the Prezes?'), c(2, 'Nobody talks to the Prezes. The Prezes talks to you.')],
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
}
/** the first time his name is seen on a wall */
export const TAG_LINE = domel('Even the walls talk about Kamil.')
export const THE_END = 'To be continued'
