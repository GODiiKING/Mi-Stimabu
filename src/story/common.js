// Shared opening (all six endings) and the History-class "Tula" scene
// that is word-for-word identical in every route.
import { N, D, M, Q, Z, J, A, JM, R, U, seq, first, choice, prompt } from './helpers.js';

// ---------- Prologue: identical in all six endings ----------
export const intro = seq('intro', [
  N('It is March 23, 2030.', { scene: 'dorm' }),
  N('Monday 6:00 AM'),
  N('A school day.'),
  N("You're a university student who wants to transfer to a more prestigious school, but the scholarship you need depends on winning your school's prom king competition. The catch is you need a prom date first."),
  N('Prom night is scheduled for March 20, 2031. You have until then to find a date, win prom king, and secure the scholarship you need to transfer to a more prestigious university.'),
  N('7:30 AM. The alarm goes off!', { shake: true, sfx: 'alarm_clock' }),
  N('7:30 AM. The alarm always triggers the radio in your room, doing its best to keep you from missing your first day of school.', { sfxStop: 'alarm_clock', sfx: 'radio_on', ambience: 'dorm_radio_ambience', music: 'glimmer_positive_loop' }),
  N('A smoky, feminine voice slides out of your radio.'),
  R('Good morning, Blue Wave University! It’s 7:37 on this chill Monday morning.'),
  R('A new school week is starting, and we have a few transfer students joining today.'),
  N('That’s you. One of the transfer students joining the school today, midsemester.'),
  R('Let’s show them a traditional Blue Wave welcome!'),
  R('This is Janika Zimmerman, coming to you from Blue Wave University’s own radio station.'),
  N('As if it wasn’t weird enough that the school was built as a celebration for Curaçao qualifying for the World Cup.'),
  R('Now, cool kids, I’ve gotta stop giving you all the scoop on the daily jive so I can make sure I can make it to class.'),
  N('You check the clock: 7:50... Classes start at 9:00, so there’s actually time. Should I go on my phone?', { ambience: 'dorm_morning_ambience' }), // the radio show has signed off
], 'choice_phone');

// DECISION 1: phone or get up
export const choicePhone = choice('choice_phone', [
  { label: 'Get up...', next: first('e1_wake') },           // -> Ending 1 route
  { label: 'Go on phone!', next: first('phone') },
]);

export const phone = seq('phone', [
  N('8:30 AM. You don’t even remember hitting the snooze button, but your clock BLARES now.', { shake: true, sfx: { id: 'alarm_clock', volume: 1.1 } }),
  N('Class is a lot closer now, but if anything, you feel more tired after doomscrolling...'),
], 'choice_wake');

// DECISION 2: get up or nap
export const choiceWake = choice('choice_wake', [
  { label: 'Get up...', next: first('wake_up') },
  { label: 'Nap!', next: first('e4_end') },                   // -> Ending 4
]);

export const wakeUp = seq('wake_up', [
  N('You manage to pull yourself from the strong tendrils of the sleep demons and make yourself ready for class.', { sfxStop: 'alarm_clock' }),
  N('Clearly, you are bit late for your first class!', { scene: 'campus_day' }),
  N('You manage to make it to class while the other students are arriving.', { scene: 'classroom' }),
  N('Head down, and just chiming in when everyone else does, you manage to just be one with the class, just like a good first day should be!'),
  N('The teacher keeps going off on strange tangents, though...'),
], first('tula'));

// ---------- Tula lesson: identical in Ending 1 and in the other routes ----------
// Ends on the "???: Quianna, always trying to show off.." line (Angelique, unnamed).
const tulaLines = [
  JM('Does anyone know the history of Tula?'),
  Q('OH! oh, oooh!'),
  N('You see Quianna waving her hand in the air as if it might detach. She doesn’t wait to be called on to shout out the answer.'),
  Q('It was in 1795! October 3th! I think on an afternoon... A famous slave who represented and liberated himself, and led the Curaçao Slave Revolt of 1795.'),
  JM('Yes, However--'),
  JM('On August 17, 1795, Tula refused to go to work, and along with about forty to fifty fellow slaves, he went to his owner, Caspar Lodewijk Van Uytrecht to plead for their freedom.'),
  N('There’s a bit of a snicker from the students as Quianna had to be stopped by the teacher.', { sfx: 'students_snicker' }),
  JM('The group moved across the island past various plantations, such as Lagún, Santa Cruz, Porto Marie, San Nicolas, Santa Martha and San Juan, with more and more slaves joining them.'),
  N('The teacher continued on her... History lesson... Or whatever it was she was talking about, as other students came in introducing themselves. However, it feels like a small world quickly develops around you.'),
  U('Quianna, always trying to show off..', { stageAs: 'angelique' }),
];

// The same lesson is used by Ending 1 and by the other routes, so both share one set of recordings:
// each spoken line gets the voice id tula_NNN.
export const tulaEntries = tulaLines.map((e, i) => (e.type === 'say' ? { ...e, voice: `tula_${String(i + 1).padStart(3, '0')}` } : e));

// Routes other than Ending 1 / 4 continue here after the lesson.
export const tula = seq('tula', tulaEntries, first('whispers'));

export const whispers = seq('whispers', [
  N('However, the whispers start. You can feel it ripple through. Soft half-laughs and poking fun at the girl who’d answered with such exuberance.', { sfx: 'students_whisper' }),
  N('The bell rings and all the students file out.', { sfx: ['school_bell', { id: 'students_leave', delay: 900 }] }),
  JM('goodbye! Please do worksheet 69 from the workbook. Thank you very much'),
  U('Honestly, Quianna, how do you manage to not fall over with that giant fat brain of yours?', { scene: 'hallway', stageAs: 'angelique' }),
  Q('Just leave me alone...'),
  N('On the way to your next class, you overhear that the making fun of this ‘Quianna’ continues.'),
], 'choice_bully');

// DECISION 3: confront the bully or stay out of it
export const choiceBully = choice('choice_bully', [
  { label: 'Tell the bully off.', next: first('bully_tell'), set: { toldOffBully: true } },
  { label: 'Stay out of it and get to your next class.', next: first('stay_out'), set: { toldOffBully: false } },
]);

// ---------- Told the bully off (Endings 3 and 6 routes) ----------
export const bullyTell = seq('bully_tell', [
  U('Honestly, Quianna, ho--', { stageAs: 'angelique' }),
  D('I thought it was interesting.'),
  U('What?', { stageAs: 'angelique' }),
  D('I thought what she said was interesting. I didn’t think it was boring. I never knew it happened in the afternoon. The, um... Uh... The...'),
  Q('...Slave revolt.'),
  D('Yeah, that.'),
  U('Whatever. You and Quianna can chat about stupid and pointless facts and factoids all you want.', { stageAs: 'angelique' }),
  Q('Thanks...', { exit: ['angelique'] }),
  N('The girl’s eyes dart around, trying to look anywhere but at your eyes. Her voice seems to have become a tenth as louf as it was in the classroom.'),
], 'prompt_who_was_that');

export const promptWho = prompt('prompt_who_was_that', 'Who was that making fun of you?', first('bully_tell2'), ['Is that your bully?', 'She’s very mean!']);

export const bullyTell2 = seq('bully_tell2', [
  Q('Just some... Girl... her name is Angelique.'),
  N('Why do you let her talk to you like that?'),
  Q('I don’t let her.... She just does it...'),
  N('Well... That\'s stupid.'),
  Q('No... But sometimes she can be not very smart...'),
  N('She gives a soft smile between her VERY soft words.'),
  N('The girl gets quiet. Really quiet. She seems like she wants to say something, but she just... Looks at you.'),
  N('It’s starting to get awkward.'),
  N('However, the moment you’re about to say something, she speaks.'),
  Q('My name’s Quianna... But everyone calls me Anna... Well, everyone I like.'),
  D('I’ll make sure to call you Anna.'),
  N('She nods. However, the late bell rings loudly, and a look of panic falls over her face. You probably have the same one.', { sfx: { id: 'school_bell', volume: 1.2 } }),
  Q('GREAT! TALK TO YOU LATER, BYE!'),
  N('She runs a lot faster than you as she sprints off to her next class.', { sfx: 'footsteps_run' }),
  N('You end up pretty late to PE Class and get yelled at by Mr. Pietersz, in front of everyone. However, you quickly fail to do pull-ups like everyone else.', { scene: 'gym', sfx: { id: 'pullup_bar', delay: 600 } }),
], first('collision'));

// ---------- Stayed out of it (Endings 2 and 5 routes) ----------
export const stayOut = seq('stay_out', [
  N('You stay out of it, act as if you didn\'t notice at all, and make it to your next class.'),
  N('You end up pretty early for PE Class and don’t get yelled at by Mr. Pietersz in front of everyone. However, you quickly fail to do pull-ups like everyone else.', { scene: 'gym', sfx: { id: 'pullup_bar', delay: 600 } }),
], first('collision'));
