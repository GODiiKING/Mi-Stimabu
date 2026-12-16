// The collision with Mercedes, the "help her" chain (Endings 3 and 5),
// Mr. Pietersz's class (Endings 2, 3, 5), lunch, science class, and the cafe.
import { N, DIR, D, M, Q, Z, JM, DP, seq, first, choice, prompt, branch } from './helpers.js';

// ---------- Collision (shared by every route that reaches PE) ----------
export const collision = seq('collision', [
  N('Passing through the main campus after PE everything seems to have gone pretty--', { scene: 'campus_day', sfx: 'footsteps_walk' }),
  N('You turn just in time to SLAM into another student.', { shake: true, sfx: ['collision_thud', { id: 'diorama_crash', delay: 120 }] }),
  N('The young woman had been half running along, holding the diorama up and out... And it’s clear that the diorama took the brunt of the attack.'),
  N('It had probably been a school project before the collision; now it looked more like a diorama of... A smashed bunch of cardboard.'),
  M('Oh... Oh no...'),
], 'choice_collision');

// DECISION 4: stop to help, or keep going
export const choiceCollision = choice('choice_collision', [
  { label: 'Stop to help her...', next: first('help'), set: { helpedMercedes: true } },
  { label: 'Just keep going!', next: 'branch_keep_going', set: { helpedMercedes: false } },
]);

// Keep going: told the bully off -> Ending 6 route; stayed out -> Ending 2 route.
export const branchKeepGoing = branch('branch_keep_going', 'toldOffBully', first('science'), first('e2_keep'));

// ---------- Stop to help (Endings 3 and 5) ----------
export const help = seq('help', [
  N('You bend down to help her pick up the pieces.', { sfx: 'debris_pickup' }),
  M('I don’t even know how it crumpled like this... I thought it was sturdier than this.'),
  D('Um, let me help you.'),
  M('Oh! Thanks.'),
  N('The two of you collect the very sticky and broken bits of plastic, cardboard, and plaster.'),
], 'prompt_what_was_it');

export const promptWhat = prompt('prompt_what_was_it', 'What did this... Use to be?', first('help2'), ['This was a school project?', 'Lots of tiny pieces.']);

export const help2 = seq('help2', [
  M('Um... A school. A tiny one. A tiny fake one, I mean, kind of...'),
  M('I put a LOT of work into this.'),
  DIR('She gets a dark look as she stares at the remains of her diorama.'),
  M('I’m supposed to give a presentation on this school! The whole thing even spun; I spent a lot of time on this, like, a lot. Hours! I don’t even know. I mostly worked on it while watching TV.'),
  N('She takes a deep breath and stares at the broken wreckage of her work.'),
  M('This is horrible.'),
  N('As the two of you stack the debris, your hands bump... She looks away as they do, as if not wanting to meet your eyes.', { music: 'glimmer_love_loop' }),
  M('Well, mostly horrible...'),
  N('The smile you get from Mercedes makes this momentary embarrassment from having crushed the Diorama worth it.'),
  N('You peek into the gym during the break.', { scene: 'gym' }),
  N('Students seem to be using the PE gear mostly for play. At first, you thought they were playing dodgeball, but they just seem to be doing lots of things with the balls.'),
  N('Mostly throwing them at each other.', { sfx: 'ball_hit' }),
  DP('Ey! New kid. Uh...'),
  // Labelled "Dangelo Pietersz:" in the script but written as narration. Shown as narration.
  N('The PE teacher calls out for you, then checks his notebook.', { scriptSpeaker: 'Dangelo Pietersz', sfx: 'notebook_flip' }),
  DP('Right... They didn’t give me your name. Why do I always get last week’s sheets....'),
  DP('Did you know we’ve won two straight Caribbean Baseball Cups?'),
], 'prompt_care');

export const promptCare = prompt('prompt_care', 'Do you care what I have to say, or are you just talking to talk?', first('help3'), ['Are you telling me this for some kind of reason?', 'Championship don’t matter, you know.']);

export const help3 = seq('help3', [
  N('The coach does not even slow down as he talks over you. His practice at shutting down teenagers is clearly top-notch.'),
  DP('Whatever you do, new kid, don’t get into teaching. It seems good; summers off... Steady pay... Get to hang out at school all day. No one notices, no one cares...'),
  N('You don’t have anything to add, though you do wonder if he’s having a midlife crisis.'),
  N('Sensing that none of this is pertinent to you, you back out of the gym slowly.'),
  N('You go to the library to help Mercedes with her diorama.', { scene: 'library' }),
  N('Mercedes... Seems to have dismantled the diorama entirely.'),
  N('She is examining each piece, looking for something.', { sfx: 'diorama_pieces' }),
], 'prompt_looking_for');

export const promptLooking = prompt('prompt_looking_for', 'What are you looking for?', first('lib1'), ['You’ve broken it... More.', 'How can I help!']);

export const lib1 = seq('lib1', [
  M('Evidence!'),
  D('Evidence?'),
  N('Mercedes nods and keep looking.'),
  M('I’m looking for evidence of THIS!'),
  N('Mercedes slams a book down and shows a crazy school picture.', { sfx: 'book_slam' }),
  M('I think these are prom dates... See?'),
  N('Mercedes holds up the book that has some odd writing marks on it.'),
  N('Looking at what writing here look like some sort of meaning.'),
], 'prompt_more_evidence');

export const promptEvidence = prompt('prompt_more_evidence', 'I’ll help you find more evidence....', first('lib2'), ['I don’t think it is...', 'Looks pretty weird!']);

export const lib2 = seq('lib2', [
  M('If you find anything, you have to tell me! I gotta know.'),
  N('You look through the books, and you find more weird writing.', { sfx: 'page_turn' }),
  D('Is this something?'),
  N('Mercedes taps the book, and you see that they match and the words make more sense.', { sfx: 'book_tap' }),
  N('Mercedes laughs in a sort of chipmunk-like way as she begins to read more.'),
  M('That proves it!'),
  M('Based on the writing this is whistleblower evidence...'),
  N('She stops for a moment, obviously for dramatic effect.'),
], 'prompt_whistleblower');

export const promptWhistle = prompt('prompt_whistleblower', 'whistleblower evidence?', first('lib3'), ['Could have just been students trolling.', 'So, found more?']);

export const lib3 = seq('lib3', [
  M('MAYBE! Behind the scenes, they\'re experimenting... academic and romantic pairings.'),
  M('The university secretly studies which students are both academically strong and romantically compatible, and they use the prom to observe those relationships without telling anyone.'),
  D('So, what’s are we gonna do with this movie twist?'),
  M('I don’t know yet...'),
  M('But, I am going to find the meaning of this. Proof I can show my dad and be like...'),
  N('She motions to the found evidence even though she’s worried about her broken diorama.'),
  N('Then she points directly at you.'),
  M('And you’re going to help me!'),
  M('Er, please?'),
  N('You gave her a shrug and a smile, but it seems enough for her.'),
  M('Now I need to gather all this information...'),
], first('pietersz'));

// ---------- Mr. Pietersz's class (Endings 2, 3, 5) ----------
export const pietersz = seq('pietersz', [
  N('After a while, the break period is over, and you make your way to class.', { scene: 'classroom' }),
  DP('Greeting class...'),
  N('You look around the class in a double take, as the PE teacher seems to be at the front of the class. No one else seems surprised by this, so you assume it’s normal.'),
  N('Written on the board is the name MR. Pietersz. You assume that is the PE coach\'s name.'),
  DP('If everyone can open thier books, please, y’all kids, remember the last session we were on?'),
  Q('Wouldn’t a good starting place be where the subject matter is for the standardized tests?'),
  DP('Smart Quianna, okay, who wants to start reading the subject that gonna be on the test?'),
  Z('Anna, nobody cares.'),
  N('Quianna just sticks her tongue out, mocking Zoraida. Seems playful.'),
  N('The rest of the period is just people taking turns reading... not the same energy as History class.'),
], 'branch_after_pietersz');

// Helped Mercedes -> lunch (Endings 3 and 5). Did not help -> Ending 2.
export const branchAfterPietersz = branch('branch_after_pietersz', 'helpedMercedes', first('lunch'), first('e2_end'));

// ---------- Lunch with Mercedes (Endings 3 and 5) ----------
export const lunch = seq('lunch', [
  N('As the bell rings, Mercedes is already standing in front of your desk.', { sfx: 'school_bell' }),
  N('Mercedes and you went for lunch in the cafeteria.', { scene: 'cafeteria' }),
  M('So, this is the lunch area, where people... eat food...'),
  M('A lot of the teachers leave their rooms open during the break. So, if you don’t wanna be outside, it isn’t hard. The lab, History class, or the gym....'),
  M('Really nobody hangs out at the History class though, cause she’s a bit too much.'),
], 'prompt_not_so_bad');

export const promptNotSoBad = prompt('prompt_not_so_bad', 'She’s not so bad.', first('lunch2'), ['Really?', 'She’s a bit weird.']);

export const lunch2 = seq('lunch2', [
  M('Miss Maduro is legitimately the worst. She flirts with some of the boys. Which is just disrespectful for a woman her age.'),
  D('How old is she?'),
  M('I dunno. Old.'),
  M('She doesn’t teach History. She just... Rants.'),
  M('And she keeps telling me I have to work on my history knowledge. Every time I try, she says I’m getting worse! I don\'t know what she wants!'),
  M('My dad says... Oh, my dad is the chairman, by the way. He says that I should make friends with her. Which is not something I’m going to do.'),
  M('She’s not friendly to me, why should I be friendly to her!?'),
], 'prompt_chairman');

export const promptChairman = prompt('prompt_chairman', 'Your dad’s the chairman?', first('lunch3'), ['Your the daughter what?', 'So your popular?']);

export const lunch3 = seq('lunch3', [
  M('Yeah, Braithley Richardson. There\'s a board of governors in the background, but he holds the position.'),
  M('Whatever. I don’t want to think about him anymore.'),
  M('I don’t want to talk about that anymore! Tell me about you...'),
], 'branch_after_lunch');

// Told the bully off earlier -> continues to science + cafe (Ending 3). Otherwise Ending 5.
export const branchAfterLunch = branch('branch_after_lunch', 'toldOffBully', first('e3_cont'), first('e5_end'));

export const e3Cont = seq('e3_cont', [
  N('You and Mercedes spend time chit-chatting while having lunch till break is over.'),
], first('science'));

// ---------- Science class (Endings 3 and 6) ----------
export const science = seq('science', [
  N('Science class. You’re right on time. However, things are chaotic.', { scene: 'lab' }),
  JM('Everyone! Everyone, can you... Please open your books to page 100!'),
  N('You are shocked to see the History teacher here also, but you don’t care anymore.'),
  Q('Oh! OH OH! We’re working on the basic chemical reactions lab. It’s actually on page 105.'),
  N('The tone in her voice is unmistakable.'),
  N('The temperature in the room drops about five degrees.'),
  JM('We’ll be going over some basic chemical reactions. Everyone is going to need to put on goggles and know how to use the eyewash station. The eye station is over here...'),
  N('Anna, who is sitting right next to you... Wait, are you her lab partner? She huffs and talks low enough that probably no one else can hear.'),
  Q('Uh... Okay! So, we’re supposed to be doing this...'),
  N('She points at the book. It looks like a lot of words and colored images to you.'),
  Q('So, we’ll need... Here, put on these goggles.'),
  N('You put on the safety gear as Anna does the same and starts to gather and mess with chemicals.', { sfx: 'glassware' }),
  N('It looks like something out of a cartoon. She talks while she’s doing it, but it’s hard to keep up with.'),
  N('By the time the mess is cleaned up, the BELL RINGS.', { shake: true, sfx: 'school_bell' }),
], 'branch_after_science');

// Helped Mercedes -> cafe (Ending 3). Kept going -> Ending 6.
export const branchAfterScience = branch('branch_after_science', 'helpedMercedes', first('cafe'), first('e6_end'));

// ---------- School cafe (Ending 3) ----------
export const cafe = seq('cafe', [
  N('You got invited by Mercedes and Quianna to go out to the school cafe after classes.', { scene: 'cafe' }),
  M('This is where we go because they don\'t kick us out.'),
  Q('I’m here basically all the time, I’m not at home.'),
  M('I mostly only come here with other students... I can’t handle being in a restaurant alone. It makes me feel like everyone is watching me.'),
  Q('It’s one of the only times I\'m sure that people aren\'t watching me.'),
  M('You really come here alone?'),
  Q('Sometimes.'),
  M('You’re like so weird, Anna.'),
  Q('...Sometimes.'),
  N('There’s an awkward silence. Anna is the one to break it.'),
  Q('So, uh, what do you think of Blue Wave University?'),
  M('Yeah! What do you think? We WILL judge you.'),
  N('Their attention suddenly swivels to you.'),
], 'prompt_normal');

export const promptNormal = prompt('prompt_normal', 'Normal.', first('cafe2'), ['Nice.']);

export const cafe2 = seq('cafe2', [
  M('It is...'),
  Q('...No. It isn’t...'),
  M('Well, I think it’s nice. I guess some of the students aren\'t always as nice as the school itself.'),
  N('Anna just looks down while Mercedes says this.'),
  M('Anna gets bullied a lot. She’s a soft little flower that’s wilting.'),
  Q('I am not!'),
  M('Then stop wilting!'),
  N('Mercedes reaches over and pushes Anna playfully.'),
  N('Both girls giggle at that.'),
  N('It isn’t long before the evening wears on and the three of you say goodbye and you head to your dorm.', { scene: 'campus_night' }),
  N('You make it home... Well, to your dorm room, which is going to be your home for at least as long as you go to this school.', { scene: 'dorm', music: 'holding_your_hand', ambience: 'dorm_night_ambience', sfx: 'door_close' }),
  N('It was quite a day, but, maybe there’s a place for you here?'),
  N('You’re probably just letting things get to your head. You try to get some sleep...'),
], 'end_3');
