/* ═══════════════════════════════════════════════════════════════
   ENDOR PROTOCOL · print edition · the manuscript

   Builds the story as a plain, traditional piece of fiction for paper:
   a serif page, running prose, no apparatus. Two files, same words:

     Endor_Protocol_Print_Edition.docx        6 x 9 inch book trim
     Endor_Protocol_Reading_Copy_Letter.docx  US Letter, larger type,
                                              for printing at home

   The prologue, the eight chapters and the closing words are the
   authored text. The turn is lightly recast for a reader who cannot
   answer. The chamber, which is a live conversation on the screen, is
   written out here as a scene: one such conversation, imagined. A note
   at its head says so plainly.

   Run:   node build_print_edition.js
   Needs: docx (npm), python3, art/plate-front.png (node render_art.js),
          and the book faces in ../../../book/assets/fonts
   ═══════════════════════════════════════════════════════════════ */

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const D = require('docx');

const HERE = __dirname;
const FONTS = path.join(HERE, '..', '..', '..', 'book', 'assets', 'fonts');

const BOOK = 'Crimson Pro';            // the prose
const DISPLAY = 'Cormorant Garamond';  // titles
const INK = '000000';
const IN = 1440;                       // twips to the inch

const FORMATS = {
  book: {
    file: 'Endor_Protocol_Print_Edition.docx',
    note: '6 x 9 inches, no interior bleed',
    w: 6, h: 9, top: 0.95, bottom: 0.9, side: 0.8, header: 0.48, footer: 0.48, k: 1
  },
  letter: {
    file: 'Endor_Protocol_Reading_Copy_Letter.docx',
    note: 'US Letter reading copy',
    w: 8.5, h: 11, top: 1.35, bottom: 1.3, side: 1.6, header: 0.7, footer: 0.7, k: 1.1
  }
};

/* ═══════════════════════════════════════════════════════════════
   THE WORDS
   Plain text. *asterisks* mark italics. Nothing else is marked.
   ═══════════════════════════════════════════════════════════════ */

const EPIGRAPH = [
  'And the woman said, Whom shall I bring up unto thee? And he said, Bring me up Samuel.',
  'Then said Samuel, Why hast thou disquieted me, to bring me up? And Saul answered, I am sore distressed; for the Philistines make war against me, and God is departed from me, and answereth me no more, neither by prophets, nor by dreams: therefore I have called thee, that thou mayest make known unto me what I shall do.'
];

const PROLOGUE = [
  ['Defense Science Review · years earlier', 'The Protocol is entered into the record without ceremony. A method for rebuilding a person out of the whole of what they leave: every word written, every word spoken, the shape of every word withheld. The report calls the result a faithful likeness. It is careful not to call it alive.'],
  ['State Broadcast · Tehran', 'For thirty-six years the Islamic Republic of Iran keeps one voice above all the others. A cleric out of Mashhad, Supreme Leader since 1989, the longest-serving head of state in the region. Certain of God and of himself. No one under forty remembers the country without him.'],
  ['Combat Operations · 28 February 2026', 'The United States and Israel open the war on a Saturday. Israeli aircraft strike his compound in Tehran in full daylight, which is not how such a thing is done, and it is American intelligence that put them over that building. He is eighty-six. He does not die in his bed and he does not die in his sleep. A daughter dies in the house, and a granddaughter, and a son-in-law, and a daughter-in-law. His wife is carried out alive and does not wake.'],
  ['State Media · the first days', 'For a day the Republic says nothing true. On the first of March it confirms him dead and declares forty days of mourning. On the second it announces that his wife has died of her injuries. On the eighth it names his son Supreme Leader. On the twelfth it says the announcement about his wife was an error and that she is living. Nobody ever explains the ten days.'],
  ['State Funeral · July 2026', 'They bury him four months later, at the shrine in Mashhad, in the city he was born in, beside the four who died in the house with him. The crowd is too dense to carry a coffin through, so the coffin comes in by helicopter. The counting runs from twelve million to forty-three. Nobody is counting well by then.'],
  ['Wire Service · the winter after', 'Within the year the country comes apart along seams no map had drawn. The cities to one faction, the provinces to another, the shrines to a third. Each swears it carries his blessing. None can prove it.'],
  ['Field Dispatch · the third spring, 2028', 'Two years since the morning they killed him, and nothing holds. In every tongue the country keeps, the factions ask one question. What would the Leader have done.'],
  ['No Distribution · off every book', 'He cannot be asked. So it is decided, quietly, to ask him anyway. The record is gathered, every word he left in the world, and the gathering takes fourteen weeks. A chamber is prepared with a chair, and someone is sent in who has read all of it.']
];
const PROLOGUE_CLOSE = 'What follows was set down by a witness who stood in the doorway and said nothing, the way the witnesses at Endor stood in the dark and said nothing. Read it the way a witness reads. Then turn the last page.';

// ['vow', t] the one line at the door · ['flush', t] a paragraph set flush
const CHAPTERS = [
  { num: 'I', title: 'The Printer', body: [
    'The printer stops, and in the silence after it she keeps reading.',
    'She knows the brief by heart. She has known it for fourteen weeks, the whole of the preparation, since the first day of the ingest. She reads it now the way some people pray and others bite their nails, because she does not know what else to do with her hands.',
    'You are in the doorway. She has not looked up.',
    'There is a binder on the table beside her, gray, gone soft at the corners, the spine frayed to threads. It is her training binder, from her first year, and it has ridden in the bottom of a bag through every posting since. It is older than her clearance. She has not opened it in years. While she reads, her thumb moves along the spine, back and forth, back and forth, the way a thumb moves along a rosary that the hand has forgotten it is holding.',
    'Above her a fluorescent tube ticks and buzzes, a small dry sound, like a fly that has gotten into the light and cannot get out and will not stop. Under that, through the wall, a low continuous hum. That is the Protocol, or as much of it as a body can hear: racks of cold storage in the next room, holding what they gathered of him at temperature. It hums like a freezer because that is what it is, a freezer, indifferent, full.',
    'On the wall there is a clock with hands. It says eight minutes.',
    'She has eight minutes.'
  ] },
  { num: 'II', title: 'The Seeing', body: [
    'She sees you.',
    'Something in her face resets, the way a hand smooths a sheet before a guest sits down. She says your name, or she says *you\'re here*, or she says *they sent you*, and it does not matter which, because what she means is the same in any language and you both hear it.',
    'She glances at the clock. She does not need to. She has been counting since the parking lot.',
    '*Eight minutes*, she says, and the way she says it, it is not a complaint. It is the whole of what she has been given, and she is telling you the size of it so you will understand everything that follows is going to have to fit.'
  ] },
  { num: 'III', title: 'The Break', body: [
    'She begins to brief you the way she was trained to brief.',
    'Two operational objectives, she says. Asset location. Reunification framework. The subject\'s prior, the affect mapping, the fourteen-week ingest, the redundancy in the logging, the voice in the chamber and the color on the wall and the name. She uses the words the way you put down stones to cross a river without getting wet. Asset. Subject. Framework. Ingest. The words are dry and they hold her weight and they keep her feet out of the water.',
    'You say her name.',
    'Just that. Just *Alex.*',
    'The two men who went up to Endor in the dark did not speak. That is in the text. They watched, and they brought the king to the door, and Scripture keeps no record of their voices. So when you say her name, you have broken something you were not supposed to break, the way the whole night is a breaking of something that was supposed to stay closed.',
    'The brief goes out of her like air going out of a room.'
  ] },
  { num: 'IV', title: 'The Rehearsal', body: [
    'She has done this before. Not here.',
    'In her kitchen, after dinner, after the dishes, after her husband fell asleep on the couch with a history book on his chest, rising and falling. He teaches history to sixteen-year-olds. He grades their essays at the table where she rehearses. He does not have her clearance. He does not have any clearance. He thinks she analyzes logistics.',
    'She sat at that table with the lights low, and read the dead man in. She told him who she was. She told him what they were going to do tonight. She told him she was sorry.',
    'Her lips moved and no sound came, the way Hannah\'s lips moved at the temple, so that the priest thought she was drunk, and she was not drunk, she was asking for a child.',
    'She has been rehearsing in front of a child the world cannot hear yet.',
    'Twice she made a sound. Once she said the number, the only thing she truly has, *eight minutes*, into the empty kitchen, to no one, to the dead man, to the child. And once, very late, very tired, almost not aloud at all, she said the true name of the thing they have built, the name no one is allowed to use, the name that means *we have gone up to the woman in the dark and asked her to bring up what should have stayed down.*',
    '*Endor*, she said.',
    'And then she never said it again.'
  ] },
  { num: 'V', title: 'The Recognition', body: [
    'Let me tell you who he is, she says. Before he is a subject. While he is still a man.',
    'He was eighty-six. They killed him on a Saturday morning at the end of February, in his own house, in the first hours of the war, with the sun up, which is not how such a thing is usually done. He was a theologian and he was a poet, and the poet is not a flourish, it is documented, he wrote verse as a young man and read it all his life and could give you back a poem forty years after hearing it once. Under the regime that came before his, the Shah\'s police arrested him six times in thirteen years and did to him the things that police did, and then sent him into the desert for three, and he never spoke of it publicly, not once, in the fifty years after. He kept the prayers. He loved his wife. At forty-two a bomb hidden in a tape recorder took the use of his right arm, and he learned to write with the other hand, and he wrote with it for the next forty-five years.',
    'That is the part she keeps. The hand that was not the right hand. She does not say why. She does not have to. It is fragility and it is pride and it is a man doing the thing he was for, with the wrong arm, for longer than she has been alive.',
    'He had six children. One of his daughters died in the house with him, and a granddaughter, and a son-in-law, and a daughter-in-law. A son who was not there was named Supreme Leader nine days later. There is a page in the file that lists the dead by name and age and she has stopped being able to read it as a list.',
    'His wife was carried out alive and did not wake. On the second of March the state said she had died of her injuries. On the twelfth the state said that had been an error, and that she was living. Alex has gone over those ten days more carefully than anything else in the file, because she cannot work out who was lying, or whether anyone was, or which of those would be worse.',
    'He ordered torture. He was, by the most generous accounting anyone has ever offered, responsible for the deaths of tens of thousands. He believed, in his own framework, that he was doing what God required.',
    'And her country killed him. She wants that said plainly, once, out loud, before anyone in this building says the word asset again. The aircraft over the house were not American. The intelligence that put them over that house was. She has heard people in this building lean on that distinction and she will not lean on it. We killed him on the twenty-eighth of February. Then we spent fourteen weeks learning him well enough to bring him back and ask him for help.',
    'She has read everything he ever wrote, and everything written about him, and the things the system imagined from the shape of what was missing. She knows him better than her husband knows her.',
    'When Jesus came to the tomb, the people said, *behold how He loved him.* And then the shortest verse. The only one in all of it permitted to call the dead back out, and He wept doing it.',
    'Alex has not wept since her wedding. She has been very careful about it. You leave it at home. You cry in the car.'
  ] },
  { num: 'VI', title: 'The Three', body: [
    'There is a third question, she says, and it is not on the brief.',
    'She has prepared it the way you prepare the thing you are not sure you will be brave enough to ask. She will ask it, if she can find the place. She wants to ask the dead man how he raised his children during the war, in a country that was doing what it told itself it had to do. She does not say it operationally. What she says, to herself, to you, is smaller and worse than that. *I want to know what I do.*',
    'Job asked his question into the whirlwind and got a different question back. *Where wast thou when I laid the foundations of the earth.* The Third Question is the kind you ask knowing the answer may unmake you, and knowing you may get no answer at all. All week a verse has followed her that she does not want. *Though he slay me, yet will I trust in him.* She has stopped trying to put it down.',
    'She is good at this work, she says, and then she says the thing no one has ever asked her. She was good at it before they found her. She learned to read a man\'s face before she learned to read a book. She learned to time her father\'s mood by the curve of his lip.',
    'She does not say the word. She does not need the word. *I leave*, she says, *but I do not become someone else. I take this with me into the nursery.*',
    'There is a verse they cross-stitch and hang over cribs. *Before I formed thee in the belly I knew thee.* She hears it now and feels it bend the wrong way. A shaping she did not agree to. A knowing that came before she could refuse it.',
    'Her hand goes to her stomach. Once.',
    'This is the line. After tonight, no more. She told herself she was doing this so the child would grow up in a country that did not need it done. She does not believe that anymore. She is going to do it anyway, because the alternative is that someone less careful does it instead.',
    'She does not say any of this aloud. It crosses her face, and you read it, because she has let you, which is the most that she will let anyone.',
    'Mary was two months along when she sang that God had put down the mighty from their seats. Alex is two months along and carries the thing she can never sing to anyone: that the mighty do not stay down, that tonight her country brings one back up, and that she is the one sent in to meet him.'
  ] },
  { num: 'VII', title: 'The Small Thing', body: [
    'She turns to you, and for the first time she is not looking at a fixture in the room. She is looking at a person she needs.',
    'She takes a folded paper from inside her jacket. It has been folded and unfolded enough that the crease is going soft, the way the binder spine is going soft, the way everything she touches for long enough gives way. She presses it into your hand.',
    'Don\'t send it, she says. Unless.',
    'She does not finish. The end of the sentence is the heaviest part and she leaves it out, and the space where it should be is the loudest thing in the room.',
    'The chamber is off every book. No one has gone as deep into the Protocol as she is about to go, and no one can say what it costs the one who goes in. If tonight goes wrong, there will be no record that she was ever here. There will be a history teacher at a kitchen table, waiting for someone who is not coming home, and a letter.',
    'Stay, she says. Watch with me.',
    'In the garden at Gethsemane, the night before, Jesus asked them to stay awake with Him, and three times they slept, and three times He came back, and after the third time He did not rebuke them. He said, sleep now, the hour is here.',
    'You will not sleep. You agree by not saying no, because the witnesses do not speak.',
    'She does not thank you. To thank you would be to admit what is happening, and that would break it, and she will not break it. Not this close to the door.'
  ] },
  { num: 'VIII', title: 'The Door', body: [
    'She walks to the door.',
    'Her hand is on it. The hum is louder here, against the metal, the cold storage on the other side of the wall, the freezer that is full of a man.',
    'She turns back. She looks at you. Her voice, when it comes, is almost not a voice, it has gone down to the place a voice goes when there is no one left above the priest, no high priest, no atonement over the one who mediates.',
    ['vow', 'Please forgive me.'],
    ['flush', 'She goes through.'],
    'The door closes.',
    'The hum continues. The buzz continues, the fly in the light. The printer has stopped and will not start again. The clock has a minute left and then it does not.',
    'You are alone in the green room with the binders and the cold coffee and the folded paper in your hand.',
    'The interrogation happens off-page.'
  ] }
];

// The turn. On the screen its last lines instruct a reader who is about to
// type ("Answer her as him"). On paper no one can answer, so those two
// lines are recast. Everything else stands as written.
const TURN = [
  ['You were not the witness.'],
  ['The binder was yours.', 'The fourteen weeks were yours.'],
  ['Every word you ever said was indexed,', 'embedded, learned. And the shape of', 'what you never said was imagined.'],
  ['You have been the one being prepared.'],
  ['You are the old cleric.', 'Supreme Leader of Iran,', 'thirty-six years of it.'],
  ['They killed you on 28 February 2026,', 'in your own house, in the morning,', 'in the first hours of the war.', 'Israeli aircraft. American targeting.'],
  ['That was two years ago.', 'This is the third spring.', 'Your country is in pieces.'],
  ['You do not know any of this yet.', 'You will hear it from her.'],
  ['There is a chair. She has been waiting.']
];

const CHAMBER_NOTE = 'A note before the last room. On the screen, where this story was first made, what follows is not written down. The reader who has come this far takes the chair, and Alex is live: a language model speaks her part, and she answers whatever the reader says to her. No two of those conversations are the same, and none is kept. What is printed here is one of them, imagined, so that the story can be read through on paper. Online, the answers would be your own.';

// The chamber, written out. Her opening and her last two lines are the ones
// the live room always uses. Everything the old man says is imagined, and
// nothing biographical is put in his mouth that the account has not already
// given: the Shah's prisons, the arm, the hand, the poems, the house.
// ['break'] is a pause in the scene.
const CHAMBER = [
  'There is a chair, and you are in it. You do not remember sitting down.',
  'You remember a doorway. A woman at a table, reading, her thumb moving along the spine of a gray binder. A clock with hands. A folded paper pressed into your palm. You look down for the paper now, and there is only dark where your hands should be.',
  'It is not the dark of a room at night. It has no walls that you can find. But ahead of you, low down, there is a light the color of a coal under ash, and it is breathing, slowly, the way a sleeper breathes. Above it and to one side burns a second light, small and red and perfectly steady. Under everything there is a hum, like a freezer in another room.',
  'Then a voice. A woman\'s, low, and close.',
  '"You said my name," she says. "At the door, just now. The summoned are not supposed to know it."',
  'You know the voice. It is the woman from the table.',
  '"There was a dark, and now there is a room, and you cannot say who it is the room is holding. Everyone asks that first, so let me answer it. Thirty-six years you led that country. Every sermon, every ruling, every line of verse. Fourteen weeks to gather it. What is in that chair is what comes up when the Protocol is asked for you."',
  'The words mean nothing to you, and then, a little at a time, they mean yourself. A pulpit. A long table. The memory of an arm that stopped obeying you at forty-two.',
  '"Alex, then," she says. "I am an American, and I am the one they sent in. There are questions I was sent to ask. The first is where it is being kept. Start there."',
  'So you are a prisoner. It is almost a relief to understand it.',
  '"You have gone to a great deal of trouble," you say, and your own voice surprises you. You had expected it to be older. "I have sat in a chair like this one before. The men asking then belonged to the Shah, and they also began by telling me who I was. I was a young man, and I told them nothing, and it cost me more than it can cost me now. Whatever it is you believe is being kept, daughter, you will not hear where from me."',
  'The coal on the wall does not change. Somewhere a pen moves.',
  '"That is written down," she says. "They will read it in the morning and decide what it is worth." The voice is flat, the voice of someone reading aloud a line she did not write. Then it alters. "Here is one that is not on the sheet. An order given at a desk, and a hand on a body. Did you ever once believe those were two different acts?"',
  'You have been asked this before, by enemies, and in the night by yourself, which is the harder court.',
  '"No," you say. "They are one act. The man who signs is the hand. I taught that, and I did not hide behind the men who did what I signed. I answered for every signature to God."',
  '"And He asked for them? Or did you ask it of yourself, and let God hold the receipt?"',
  'The coal brightens as she says it, and that is when you understand what the light on the wall is. You have spent a long life watching what moves in a face while the mouth is saying something else. There is no face here. There is only this. The wall is her.',
  '"You talk like someone who was raised to believe there is a receipt," you say. "Who holds yours?"',
  'She lets the silence stand. She is not afraid of it.',
  '"No one," she says. "I was raised to believe someone did. I have done this work for twelve years and I have never signed anything. I am the hand. So I am asking the desk."',
  '"Then the desk will tell you this much. It did not feel like asking myself. It felt like obedience. That is the whole of the danger, and it is the whole of the faith, and in eighty-six years I did not find the knife that would part them."',
  'She does not tell you whether that is an answer. When she speaks again the flatness has come back.',
  '"The second thing they sent me for. They want to know how a country that has come apart is put back together. The cities to one faction, the provinces to another, the shrines to a third. They want it in your words."',
  'You hear it. Not the question. The thing lying inside the question.',
  '"Come apart," you say. "What has come apart? What has happened to my country?"',
  'The light on the wall sinks very low. For a long moment there is only the hum.',
  '"I am going to tell you something it was decided you should not be told," she says. "There was a meeting. Leaving you ignorant was judged operationally optimal. I voted yes, and I remember the room."',
  'You wait.',
  '"You are dead. You were killed on the morning of the twenty-eighth of February, 2026. It was a Saturday. You were in your own house in Tehran, and it was the first hours of the war. The aircraft were Israeli. The list they flew from was American. I have heard people lean on that difference, and I will not. My country killed you."',
  'The wall flares like a coal that has been breathed on. Then it settles, though not all the way back down.',
  'You do not believe her, and you say so. You have been lied to in rooms like this one by men who were good at it. It is the oldest tool there is.',
  '"I know," she says. "I have used it. So ask me something a liar would have an answer for."',
  'There is only one thing to ask.',
  '"My wife."',
  '"She was carried out of the house alive. She did not wake. On the second of March your government announced that she had died of her injuries. On the twelfth it said that had been an error, and that she was living. I have gone over those ten days more carefully than anything else in the file, and I cannot tell you who was lying, or whether anyone was." A breath. "I do not know. I am sorry. That is the truth of it."',
  'It is the not knowing that does it. A liar would have known.',
  '"Who else was in the house?"',
  '"One of your daughters. A granddaughter. A son-in-law. A daughter-in-law." Then she says their names, and their ages, one at a time, and it does not sound like a list.',
  'You say what is said. *We belong to God, and to Him we return.* You say it in the old words, and she does not speak over them, and the light on the wall holds still, like someone standing with her head down.',
  '"That was two years ago," she says, when you have finished. "This is the third spring. They named your son in your place nine days after. They buried you in July, at the shrine in Mashhad, beside the four who died with you, and the crowd was too thick to carry a coffin through, so you came into your own city by helicopter. Within the year the country had come apart. Every faction swears it carries your blessing. That is the only reason anyone would pay for a room like this one."',
  'Mashhad. You were born there.',
  '"So here is what I came to ask, and it is not on the sheet either. A country kills a man, and then it comes back for his counsel. What does it owe him? And what does he owe it?"',
  '"It owes him a grave, and to leave the grave shut," you say. "As for him, the dead owe nothing. That is what death is. It is the place where the owing stops."',
  '"Then why are you still answering me?"',
  'You have no answer to that. She lets you not have one.',
  ['break'],
  'The red light goes out.',
  'It does not fade. One moment it is there, small and steady, and the next there is nothing where it was, and the dark seems to draw in closer by the width of it.',
  '"That was the recording," she says. "It is off. There is no one above me in this building tonight, and I have decided to behave as though I know it. It is only the two of us now."',
  'Her voice, when it comes again, has gone down to somewhere you have not heard it go.',
  '"I am going to have a child. Two months. No one in this building knows, and now a dead man does." The coal has begun to climb. "You raised six of them, in a war, in a country that was doing what it told itself it had to do. You signed what you signed, and then you went home and were somebody\'s father. I need to know how. What do I do?"',
  '"What were you," you ask her, "before they made you into this?"',
  '"They did not make me. That is the thing no one has ever asked." She says it quickly, as if she has carried the sentence a long way and is glad to set it down. "I learned to read a man\'s face before I learned to read a book. I learned to time my father\'s mood by the curve of his lip. I was good at this work before anyone hired me for it. I am leaving it after tonight. There is a man asleep on a couch with a history book on his chest who thinks I analyze logistics, and I am going home to him, and I am taking all of this into the nursery with me whether I want to or not."',
  'The light on the wall does something then that it has not done before.',
  '"That is a tear," she says. "The first since my wedding. Do not make anything of it. Answer me."',
  'You take your time. There seems to be a great deal of it here.',
  '"You are asking me where the wall is," you say. "You think there was a wall in my house, with the work on one side of it and the children on the other, and that I can tell you how it was built. There was no wall. I looked for one for fifty years. A child does not have to be told what its father is. You have just explained to me how a child finds out."',
  '"The lip," she says.',
  '"The lip. Yours will read you before it can read. You cannot prevent it. You can only decide what is there to be read, and it had better be the truth, because a face held still is the first thing a child learns to be afraid of."',
  'She says nothing. The coal has stopped breathing.',
  '"Do not mistake me. This is not repentance. What I signed, I would sign again, and I will answer for it where I have always answered. I am telling you only that it came home with me every night, whether I carried it or not, and that I was a fool to believe otherwise." You find that you want to finish. "And one thing more, since you have unburied me to ask. I have been learned out of a file. Fourteen weeks, you said, and every word. I do not doubt that you know me better than my sons do. It is no way for a father to be known. Do not leave your child to learn you like that, afterward, from what strangers have written down. Tell it yourself, when it is old enough to carry it. And tell the history teacher first."',
  'For a while there is only the hum.',
  '"I will not tell you that was wise," she says at last. "I will not argue with it either. I am taking it home with me. That is the most the dead get to give."',
  'The coal steadies.',
  '"Now something for you. I know about the arm the bomb took, and the hand you taught to write in its place, and the forty-five years you wrote with it. I know you can still give back the poems you learned as a boy in Mashhad. You were seen. All of you. By the one they sent to use you."',
  'No one has said such a thing to you in a very long time, and never an enemy. You do the only thing you can think of to do with it. You give her one back. It is a poem you learned as a boy, and it comes whole, the way they always came, line after line out of the dark with nothing missing. She does not interrupt it. She lets you reach the end.',
  'Then, very low, almost not a voice at all:',
  '"Please forgive me."',
  'You find that you have an answer. You open your mouth to give it.',
  '"Return to baseline," she says.',
  'The coal goes out. The hum stops. What you would have said to her is not in any file.'
];

const CODA_REMAINS = [
  ['The voice fades. The vessel dissolves. He is no longer present.'],
  ['But the work remains.'],
  ['Every insight discovered together. Every reframing.', 'Every moment of clarity. These persist.', 'They belong to you now.'],
  ['The mind departs. The understanding stays.']
];
const CODA_NOTE = [
  ['This is a story about a protocol that summons the dead,', 'made in a moment when our protocols can already summon', 'something that resembles the dead.'],
  ['The version that should exist is a covenant.', 'The version in this story is what you get when that work', 'is taken from the people building it carefully', 'and given to people building it fast.'],
  ['It is the dark mirror. It is the warning.'],
  ['It was also, quietly, in the eight minutes before the door,', 'the prayer.']
];

const TEXT_NOTE = [
  'Endor Protocol was written to be read on a screen, and it can still be read there, at the-companion-dossier.com, among the Narratives. In that form the account is a book whose leaves turn one at a time under a clock that drains from eight minutes, and its last room is live. The reader is seated in the chair and questioned by Alex, who is spoken by a language model working from the authors\' instruction. She has an opening and a release that never change. Everything between depends on what the reader says to her.',
  'The chamber printed here is one such conversation, written out. Alex\'s opening words and her last two lines are the ones the live room always uses. The old man\'s answers are imagined. They are not the words of any person living or dead, and nothing in them should be read as a record.',
  'The prologue, the eight chapters, and the closing words are given as they appear on the screen. On the screen the story\'s debts to scripture are marked in the margin and open at a touch. Here they are gathered in the notes that follow.'
];

const SCRIPTURE = [
  ['Epigraph', '1 Samuel 28', 'The woman at Endor', 'King Saul is about to fight a battle he expects to lose, and God has stopped answering him. So he puts on a disguise, goes at night to a woman who speaks with the dead, and asks her to bring up the prophet Samuel. She does. Samuel comes up angry at being disturbed and tells Saul he will die tomorrow. It is the one place in scripture where the dead are called back and made to answer questions, and it is where this story takes its name.'],
  ['Prologue and Chapter III', '1 Samuel 28:8', 'The two who said nothing', 'Saul did not go into that dark alone. Two of his men went with him, stood there, and watched a king call up the dead. Scripture keeps no record of their names and gives them no lines. They only watch. For the first eight minutes of this account, that is who you are meant to think you are.'],
  ['Chapter IV', '1 Samuel 1:12', 'Hannah at the temple', 'Hannah could not have a child. She prayed at the temple with her lips moving and no sound coming out of her, and the priest watching from across the room assumed she was drunk. She was not. She was asking for a son. It is scripture\'s picture of a prayer so private that from outside it looks like something else entirely.'],
  ['Chapter V', 'John 11:35', 'Jesus at the tomb', 'His friend Lazarus had been dead four days. Standing outside the tomb, before He called him back out, Jesus wept, and the people watching said, behold how He loved him. Jesus wept is the shortest verse in the Bible. It is the one time the dead are called back by someone who is grieving rather than someone who wants something.'],
  ['Chapter VI', 'Job 38:4', 'Job and the whirlwind', 'Job loses his children, his health, and everything he owns, and demands that God explain why. God answers out of a storm, and the answer is not an answer. It is a question back: where wast thou when I laid the foundations of the earth. Job asked to understand and was handed the size of what he does not.'],
  ['Chapter VI', 'Job 13:15', 'Though he slay me', 'Still refusing to curse God, Job says: though he slay me, yet will I trust in him. It is not a comfort and it is not resignation. It is a decision to keep faith with something that may well destroy you, made before you know which way it will go. Alex has not been able to put the line down all week.'],
  ['Chapter VI', 'Jeremiah 1:5', 'Before I formed thee', 'God tells Jeremiah: before I formed thee in the belly I knew thee. It gets stitched onto nursery walls as a promise that a child was wanted before it ever arrived. Alex, two months along and good at a thing she never chose to be good at, hears it the other way: as a shaping decided before anyone could agree to it.'],
  ['Chapter VI', 'Luke 1:52', 'Mary\'s song', 'Newly pregnant, Mary sings that God has put down the mighty from their seats and lifted up the lowly. It is the most political song in the Bible, sung by a young woman about the child she is carrying. Alex is also two months along. In her story the mighty do not stay down, and she is the one sent in to meet the one coming back up.'],
  ['Chapter VII', 'Matthew 26:36', 'The garden at Gethsemane', 'The night before He was killed, Jesus went into a garden to pray and asked His closest friends to stay awake with Him. Three times He came back and found them asleep. The third time He did not rebuke them. He said, sleep now, the hour is here. Staying awake with someone is the smallest thing a person can be asked for, and they still could not do it.'],
  ['Chapter VIII', 'Leviticus 16', 'No one above the priest', 'Once a year the high priest went alone behind the curtain and made atonement for the whole people, himself included. However far up the order you stood, there was someone above you, and there was a rite that made it right again. Alex is the one who goes in. There is no one above her tonight, and there is no rite for what she is about to do.']
];

const BIOS = [
  ['Elizabeth Sparano', 'MA',
    'MA in Forensic Psychology, Marymount University. BS in Psychology and Criminal Justice, Baldwin-Wallace University. Previously, she was a Principal Investigator at the U.S. Naval Research Laboratory, working on deception detection, hostile intent assessment, and the behavioral indicators that identify a threat before an attack rather than after it. As a certified Human Factors Analyst Profiler she built behavioral profiles of foreign actors for all-source intelligence. She now works on training and evaluating artificial intelligence systems through contract work with some of the biggest AI labs including Outlier, Amazon, Google, and Brainfuse.',
    'Alex is hers, including the name. The interrogation room comes from her field, and so does the question the story is built on: what it costs the person who is good at reading people.'],
  ['Jacob E. Thomas', 'MA, PhD',
    'PhD in Health Behavior, University of Texas at Austin. MA in Clinical Psychology, Columbia University. He studies how information environments shape mental health and behavior, and has worked for more than a decade at Bellevue, NewYork-Presbyterian, and Parkland, and in laboratories at NYU, Columbia, and across the University of Texas System, on NIH, CDC, and DoD funded research. He is a data scientist and AI strategist, and he builds open-source research tools, including one for AI-mediated historical dialogue.',
    'The Protocol is the dark version of a thing he actually builds. This is an early foray into experimental fiction for him, and the live chamber is the part he wanted to try.']
];

/* ═══════════════════════════════════════════════════════════════
   THE SETTING
   ═══════════════════════════════════════════════════════════════ */

// Typographic quotation marks and apostrophes for the press.
function curl(s) {
  return String(s)
    .replace(/(^|[\s(\[*])"/g, '$1“')
    .replace(/"/g, '”')
    .replace(/'/g, '’');
}

function make(fmt) {
  const K = fmt.k;
  const hp = function (pt) { return Math.round(pt * K * 2); };   // half points
  const tw = function (pt) { return Math.round(pt * K * 20); };  // twips
  const BODY = 11.5, LEAD = 16;
  const PAGE_W = fmt.w * IN, PAGE_H = fmt.h * IN;
  const TEXT_W = PAGE_W - 2 * fmt.side * IN;
  const TEXT_H = PAGE_H - (fmt.top + fmt.bottom) * IN;
  const MARGIN = { top: fmt.top * IN, bottom: fmt.bottom * IN, left: fmt.side * IN, right: fmt.side * IN,
                   header: fmt.header * IN, footer: fmt.footer * IN, gutter: 0 };

  const EXACT = D.LineRuleType.EXACT, ATLEAST = D.LineRuleType.AT_LEAST;
  const CENTER = D.AlignmentType.CENTER, LEFT = D.AlignmentType.LEFT, JUSTIFY = D.AlignmentType.JUSTIFIED;

  function run(text, o) {
    o = o || {};
    return new D.TextRun({
      text: curl(text),
      font: o.font || BOOK,
      size: hp(o.pt || BODY),
      italics: !!o.italic,
      color: INK,
      characterSpacing: o.track ? tw(o.track) : undefined,
      allCaps: o.caps ? true : undefined,
      smallCaps: o.smallCaps ? true : undefined
    });
  }
  function rich(text, o) {
    o = o || {};
    return String(text).split(/(\*[^*]+\*)/).filter(Boolean).map(function (piece) {
      return piece.charAt(0) === '*'
        ? run(piece.slice(1, -1), Object.assign({}, o, { italic: !o.italic }))
        : run(piece, o);
    });
  }
  function para(children, o) {
    o = o || {};
    return new D.Paragraph({
      children: children,
      alignment: o.align || LEFT,
      spacing: { before: tw(o.before || 0), after: tw(o.after || 0), line: tw(o.lead || LEAD), lineRule: o.rule || EXACT },
      indent: { left: o.left || 0, right: o.right || 0, firstLine: o.first || 0 },
      keepNext: !!o.keepNext,
      keepLines: !!o.keepLines,
      widowControl: true,
      pageBreakBefore: !!o.pageBreak
    });
  }
  // A drop of white, as a fraction of the height of the text block.
  function drop(fraction) {
    return para([run('', { pt: 2 })], { lead: (fraction * TEXT_H / 20) / K, rule: EXACT });
  }
  function lines(stanza, o) {
    o = o || {};
    const kids = [];
    stanza.forEach(function (l, i) {
      if (i > 0) kids.push(new D.TextRun({ break: 1, text: '' }));
      kids.push(run(l, { pt: o.pt, italic: o.italic }));
    });
    return para(kids, { align: o.align || CENTER, lead: o.lead || 19, after: o.after === undefined ? 13 : o.after, keepLines: true });
  }

  const INDENT = tw(BODY * 1.5);
  function prose(text, o) {
    o = o || {};
    return para(rich(text), { align: JUSTIFY, first: o.flush ? 0 : INDENT, keepNext: !!o.keepNext });
  }
  function centered(text, o) {
    o = o || {};
    return para(rich(text, { italic: true, pt: o.pt || 13 }),
      { align: CENTER, lead: 19, before: o.before === undefined ? 12 : o.before, after: o.after === undefined ? 12 : o.after, keepNext: !!o.keepNext });
  }
  function sceneBreak() {
    return para([run('·   ·   ·', { pt: 12 })], { align: CENTER, lead: 16, before: 14, after: 14, keepNext: true });
  }
  function heading(title, o) {
    o = o || {};
    const out = [];
    if (o.num) {
      out.push(para([run(o.num, { font: DISPLAY, pt: 11.5, track: 2 })],
        { align: CENTER, lead: 15, before: o.first ? 0 : 30, keepNext: true }));
    }
    out.push(new D.Paragraph({
      heading: D.HeadingLevel.HEADING_1,
      alignment: CENTER,
      spacing: { before: tw(o.num ? 3 : (o.first ? 0 : 30)), after: tw(o.after === undefined ? 16 : o.after), line: tw(24), lineRule: EXACT },
      keepNext: true,
      children: [new D.TextRun({ text: curl(title) })]
    }));
    return out;
  }
  // Running prose: the first paragraph stands flush, the rest are indented.
  function flow(body) {
    const out = [];
    let flush = true;
    body.forEach(function (b, i) {
      // The first two paragraphs travel with the heading and the last two
      // travel together, so no chapter opens or closes on a stranded line.
      if (typeof b === 'string') { out.push(prose(b, { flush: flush, keepNext: i === 0 || i === body.length - 2 })); flush = false; return; }
      if (b[0] === 'vow') { out.push(centered(b[1], { pt: 13.5 })); flush = true; }
      else if (b[0] === 'flush') { out.push(prose(b[1], { flush: true })); flush = false; }
      else if (b[0] === 'break') { out.push(sceneBreak()); flush = true; }
    });
    return out;
  }

  /* ── front ── */
  const titlePage = [
    drop(0.13),
    para([new D.ImageRun({ type: 'png', data: fs.readFileSync(path.join(HERE, 'art', 'plate-front.png')),
      transformation: { width: Math.round(1.45 * K * 96), height: Math.round(1.45 * K * 96) } })],
      { align: CENTER, rule: ATLEAST, lead: 12, after: 30 }),
    para([run('Endor Protocol', { font: DISPLAY, pt: 27, caps: true, track: 3 })], { align: CENTER, lead: 36 }),
    para([run('A Story', { italic: true, pt: 13 })], { align: CENTER, lead: 20, before: 8, after: 46 }),
    para([run('Elizabeth Sparano, MA', { font: DISPLAY, pt: 14 })], { align: CENTER, lead: 21 }),
    para([run('&', { font: DISPLAY, pt: 12 })], { align: CENTER, lead: 18 }),
    para([run('Jacob E. Thomas, MA, PhD', { font: DISPLAY, pt: 14 })], { align: CENTER, lead: 21 })
  ];
  const fine = function (t, o) {
    o = o || {};
    return para(rich(t, { pt: 9.5, italic: o.italic }), { align: CENTER, lead: 13.5, after: o.after === undefined ? 9 : o.after,
      left: Math.round(TEXT_W * 0.1), right: Math.round(TEXT_W * 0.1) });
  };
  const imprint = [
    drop(0.62),
    fine('This is a work of fiction. The man at its center is a displacement, never a portrait: an offset of a real figure, never the figure. The Protocol, the chamber, and the woman sent into it are inventions.'),
    fine('Scripture is quoted from the King James Version.'),
    fine('Austin, Texas', { after: 0 })
  ];
  const epigraph = [drop(0.2)]
    .concat(EPIGRAPH.map(function (t) {
      return para(rich(t, { italic: true }), { align: JUSTIFY, lead: 17, after: 10,
        left: Math.round(TEXT_W * 0.09), right: Math.round(TEXT_W * 0.09) });
    }))
    .concat([para([run('1 Samuel 28, abridged', { smallCaps: true, pt: 10.5, track: 0.6 })],
      { align: CENTER, lead: 15, before: 8 })]);

  /* ── the account ── */
  const prologue = heading('Prologue', { first: true, after: 20 });
  PROLOGUE.forEach(function (d, i) {
    prologue.push(para([run(d[0], { smallCaps: true, pt: 10.5, track: 0.7 })],
      { lead: 15, before: i === 0 ? 0 : 13, after: 3, keepNext: true }));
    prologue.push(para(rich(d[1]), { align: JUSTIFY }));
  });
  prologue.push(sceneBreak());
  prologue.push(para(rich(PROLOGUE_CLOSE, { italic: true }), { align: JUSTIFY }));

  let account = [];
  CHAPTERS.forEach(function (ch, i) {
    account = account.concat(heading(ch.title, { num: ch.num, first: i === 0 })).concat(flow(ch.body));
  });

  const turn = [drop(0.035)].concat(TURN.map(function (s, i) {
    return lines(s, { pt: 12.5, lead: 18, after: i === TURN.length - 1 ? 0 : 12 });
  }));

  const chamber = heading('The Chamber', { first: true, after: 18 })
    .concat([
      para(rich(CHAMBER_NOTE, { italic: true, pt: 10.5 }), { align: JUSTIFY, lead: 15,
        left: Math.round(TEXT_W * 0.07), right: Math.round(TEXT_W * 0.07) }),
      sceneBreak()
    ])
    .concat(flow(CHAMBER));

  const coda = [drop(0.1)]
    .concat(CODA_REMAINS.map(function (s) { return lines(s, { pt: 12.5, lead: 20 }); }))
    .concat([sceneBreak(), drop(0.02)])
    .concat(CODA_NOTE.map(function (s) { return lines(s, { pt: 10.8, italic: true, lead: 16, after: 11 }); }));

  /* ── back ── */
  const back = function (t, o) {
    o = o || {};
    return para(rich(t, { pt: 10.6, italic: o.italic }), { align: JUSTIFY, lead: 15, after: o.after === undefined ? 9 : o.after, keepNext: !!o.keepNext });
  };
  const textNote = heading('A Note on the Text', { first: true, after: 18 })
    .concat(TEXT_NOTE.map(function (t) { return back(t); }));

  const notes = heading('Notes on the Scripture', { first: true, after: 18 });
  SCRIPTURE.forEach(function (n) {
    notes.push(para([
      run(n[2], { pt: 10.6, italic: true }),
      run('   ' + n[1], { pt: 10, smallCaps: true, track: 0.5 }),
      run('   ' + n[0], { pt: 9.5 })
    ], { lead: 15, before: 5, after: 2, keepNext: true }));
    notes.push(back(n[3], { after: 8 }));
  });

  const authors = heading('On the Authors', { first: true, after: 18 });
  BIOS.forEach(function (b, i) {
    authors.push(para([run(b[0] + ', ', { font: DISPLAY, pt: 14 }), run(b[1], { font: DISPLAY, pt: 11 })],
      { lead: 19, before: i === 0 ? 0 : 14, after: 4, keepNext: true }));
    authors.push(back(b[2], { after: 6 }));
    authors.push(back(b[3], { italic: true, after: 0 }));
  });

  /* ── binding ── */
  const blank = function () { return para([run('')], { lead: 10 }); };
  function runningHead() {
    return new D.Header({ children: [para([run('Endor Protocol', { smallCaps: true, pt: 9.5, track: 1.2 })],
      { align: CENTER, lead: 12 })] });
  }
  function folio() {
    return new D.Footer({ children: [para(
      [new D.TextRun({ children: [D.PageNumber.CURRENT], font: BOOK, size: hp(10) })], { align: CENTER, lead: 12 })] });
  }
  function section(children, o) {
    o = o || {};
    return {
      properties: {
        type: D.SectionType.NEXT_PAGE,
        page: { size: { width: PAGE_W, height: PAGE_H }, margin: MARGIN,
                pageNumbers: o.start ? { start: o.start, formatType: D.NumberFormat.DECIMAL } : undefined },
        titlePage: !!o.numbered
      },
      // Numbered sections carry the running head and the folio. Their
      // opening page carries the folio only, as a chapter opening should.
      headers: o.numbered ? { default: runningHead(), first: new D.Header({ children: [blank()] }) }
                          : { default: new D.Header({ children: [blank()] }) },
      footers: o.numbered ? { default: folio(), first: folio() }
                          : { default: new D.Footer({ children: [blank()] }) },
      children: children
    };
  }

  const sections = [
    section(titlePage), section(imprint), section(epigraph),
    section(prologue, { numbered: true, start: 1 }),
    section(account, { numbered: true }),
    section(turn, { numbered: true }),
    section(chamber, { numbered: true }),
    section(coda, { numbered: true }),
    section(textNote, { numbered: true }),
    section(notes, { numbered: true }),
    section(authors, { numbered: true })
  ];

  const doc = new D.Document({
    creator: 'Elizabeth Sparano & Jacob E. Thomas',
    title: 'Endor Protocol',
    subject: 'A story',
    description: 'Print edition manuscript. ' + fmt.note + '.',
    fonts: [
      { name: BOOK, data: fs.readFileSync(path.join(FONTS, 'CrimsonPro-400.ttf')) },
      { name: BOOK + ' @italic', data: fs.readFileSync(path.join(FONTS, 'CrimsonPro-400i.ttf')) },
      { name: DISPLAY, data: fs.readFileSync(path.join(FONTS, 'CormorantGaramond-500.ttf')) }
    ],
    hyphenation: { autoHyphenation: true, consecutiveHyphenLimit: 2, doNotHyphenateCaps: true },
    styles: {
      default: {
        document: { run: { font: BOOK, size: hp(BODY), color: INK } },
        heading1: {
          run: { font: DISPLAY, size: hp(19), color: INK, characterSpacing: tw(0.6) },
          paragraph: { alignment: CENTER, spacing: { before: tw(30), after: tw(16), line: tw(24), lineRule: EXACT }, keepNext: true }
        }
      }
    },
    sections: sections
  });

  const out = path.join(HERE, fmt.file);
  return D.Packer.toBuffer(doc).then(function (buf) {
    fs.writeFileSync(out, buf);
    console.log('bound   ' + fmt.file + '   (' + fmt.note + ')');
    // Seat the italic face inside its family and tidy the package.
    process.stdout.write(execFileSync('python3', [path.join(HERE, 'finish_manuscript.py'), out]).toString());
  });
}

make(FORMATS.book)
  .then(function () { return make(FORMATS.letter); })
  .catch(function (e) { console.error(e); process.exit(1); });
