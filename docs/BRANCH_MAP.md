# Mi Stimabu — Branch Map

Built only from Game_Script.pdf (story), Dialogue_check.pdf (choices) and README_Index.pdf.
`npm run check` and `node scripts/simulate.mjs` verify this map against the real story data.

## Decision points (4 real choices)

| # | Node | Options | Result |
|---|------|---------|--------|
| 1 | `choice_phone` | **Get up...** / **Go on phone!** | Get up → Ending 1 route. Phone → decision 2 |
| 2 | `choice_wake` | **Get up...** / **Nap!** | Nap → Ending 4. Get up → shared History class |
| 3 | `choice_bully` | **Tell the bully off.** / **Stay out of it and get to your next class.** | sets flag `toldOffBully` |
| 4 | `choice_collision` | **Stop to help her...** / **Just keep going!** | sets flag `helpedMercedes` |

## Route table

| Ending | Choices |
|--------|---------|
| 1 Bad | Get up... |
| 2 Education | Go on phone → Get up → Stay out of it → Just keep going |
| 3 Best Friends | Go on phone → Get up → Tell the bully off → Stop to help her |
| 4 Loser | Go on phone → Nap |
| 5 Mercedes | Go on phone → Get up → Stay out of it → Stop to help her |
| 6 Quianna | Go on phone → Get up → Tell the bully off → Just keep going |

## Flow

```mermaid
flowchart TD
  I[intro: shared prologue] --> C1{choice_phone}
  C1 -- Get up --> E1[e1_wake: Mercedes hello, Maduro intros, Tula, girls chat] --> END1((Ending 1))
  C1 -- Go on phone --> P[phone: 8:30 AM] --> C2{choice_wake}
  C2 -- Nap --> END4((Ending 4))
  C2 -- Get up --> W[wake_up + Tula lesson + whispers] --> C3{choice_bully}
  C3 -- Tell off --> BT[bully_tell: Quianna intro, late to PE] --> COL
  C3 -- Stay out --> SO[stay_out: early to PE] --> COL
  COL[collision: Mercedes' diorama] --> C4{choice_collision}
  C4 -- Keep going --> BK{toldOffBully?}
  BK -- no --> K2[e2_keep] --> PZ
  BK -- yes --> SCI
  C4 -- Stop to help --> H[help, gym/Dangelo, library evidence] --> PZ
  PZ[Pietersz class] --> BA{helpedMercedes?}
  BA -- no --> END2((Ending 2))
  BA -- yes --> LUN[lunch with Mercedes] --> BL{toldOffBully?}
  BL -- no --> END5((Ending 5))
  BL -- yes --> SCI[science class with Quianna] --> BS{helpedMercedes?}
  BS -- no --> END6((Ending 6))
  BS -- yes --> CAFE[school cafe + dorm] --> END3((Ending 3))
```

## Shared scenes (stored once, reused by several routes)

- `intro`, `phone`, `wake_up`, `tula`, `whispers`: all routes except as noted
- `tulaEntries`: used by Ending 1 and by all other routes
- `collision`: Endings 2, 3, 5, 6
- `help` / `help2` / `help3` / `lib1-3`: Endings 3 and 5
- `pietersz`: Endings 2, 3, 5
- `lunch`, `lunch2`, `lunch3`: Endings 3 and 5
- `science`: Endings 3 and 6

## How I classified the 41 Dialogue_check entries

The 41 entries are 11 unique decisions/prompts repeated across endings.

- **Real branching choices (4 decisions):** Get up/Go on phone, Get up/Nap, Tell the bully off/Stay out, Stop to help/Just keep going.
- **Reply menus (11):** confirmed by you: each is a menu of three options, and every option continues the same scene (no branching). The first option is the Dialogue_check text; the two extra options were transcribed from your screenshots. The diorama prompt has 3 options; the café prompt (`Normal.`) has 2 (`Normal.` / `Nice.`), as in your screenshots. The 11 are: "Yes, that me.", "Yes.", "Who was that making fun of you?", "What did this... Use to be?", "Do you care what I have to say, or are you just talking to talk?", "What are you looking for?", "I’ll help you find more evidence....", "whistleblower evidence?", "She’s not so bad.", "Your dad’s the chairman?", "Normal." 
- **Stage direction, not a button (1):** "She gets a dark look as she stares at the remains of her diorama." Shown as italic narration.

## Items needing your confirmation

1. **Ending 5 listing.** In the script, Ending 5 lists both "Tell the bully off." and "Stay out of it…" under one spot, but only the narration for "Stay out" follows. I used: Stay out + Stop to help = Ending 5, and Tell off + Stop to help = Ending 3. Please confirm.
2. **Ending 2 vs 6 "Just keep going!".** Ending 2 has the line "You didnt stop at all as she begin to pick up what she broke." Ending 6 goes straight to Science class with no such line. I kept it exactly that way.
3. **Reply prompts.** Are "Yes, that me." / "Yes." etc. meant to be spoken by Dennis (voiced)? The script has no Dennis line after them, so they are currently silent buttons.
4. **Speaker-labelled narration.** "Judeska Maduro: She grabs you by the shoulder and looks at you seriously." and "Dangelo Pietersz: The PE teacher calls out for you, then checks his notebook." read as narration. I show them as unvoiced narration (flagged `scriptSpeaker` in the data). Say so if they should be spoken lines.
5. **Duplicate line.** Ending 5 has "Mercedes: Oh... Oh no..." twice in a row; I used it once.
6. **Radio count.** README_Index says 6 Radio entries; I find 5 distinct Radio lines in the script.
7. **Title screen image.** Not among the 10 PNGs supplied (all are backgrounds).
8. **Typos kept as written:** "louf", "thier", "October 3th", "didnt", "what’s are we gonna do", "begin to pick up", "Anna, give you a smile".
