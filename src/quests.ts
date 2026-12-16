/** The words and the order of the story. Domel remembers a campfire and that he is angry at Kamil, nothing else. */
import type { Extra, Line, Step } from './story'

const domel = (text: string): Line => ({ who: 'domel', text }), seat = (who: number, text: string): Line => ({ who, text })   // seat 0 plays the guitar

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
]
/** The campfire once Domel has asked: one answer at a time, going round. */
export const CAMP_LATER: Extra[] = [{
  id: 'again', after: 'campfire', spot: 'campfire', label: 'Campfire', prompt: 'Press E to ask again',
  talks: [
    [domel('What did he say to me?'), seat(0, 'One word, man. One word.')],
    [domel('Was it that bad?'), seat(5, 'You were looking for a fight all evening.')],
    [domel('Is he back?'), seat(1, 'Still not here. Sit down, have an orange soda.')],
  ],
}]
/** the first time his name is seen on a wall */
export const TAG_LINE = domel('Even the walls talk about Kamil.')
export const THE_END = 'To be continued'
