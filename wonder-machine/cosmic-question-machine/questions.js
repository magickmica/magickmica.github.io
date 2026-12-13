/* ============================================================
   THE COSMIC QUESTION MACHINE · QUESTION BANK
   Six drawers of original questions for journaling and
   conversation. Gentle, curious, never prying: nothing asks
   about health, money, relationship status or other private
   matters. Add a question by adding a line; the tests check
   for duplicates and question marks.
   ============================================================ */

export const DRAWERS = Object.freeze([
  { id: 'wonder', name: 'Wonder', color: '#8fe9ff', blurb: 'Questions that make the world feel bigger.', questions: [
    'What ordinary thing would astonish someone from a thousand years ago?',
    'If the moon could send you one text message, what would it say?',
    'Which sound would you bottle and keep forever?',
    'What is something small that still feels like magic to you?',
    'If clouds had names, what would you call the one outside right now?',
    'What color do you think Tuesday is?',
    'Which everyday object would make the best tiny spaceship?',
    'If you could hear the thoughts of one tree, which tree would you choose?',
    'What would a museum of your favorite smells contain?',
    'If stars could choose their own constellations, what shapes would they pick?',
    'What would you name a new shade of purple?',
    'Which weather matches your mood today, and why?',
    'If your shadow went on an adventure without you, where would it go?',
    'What question do you wish someone would ask you?',
    'What would the ocean write in a diary?',
    'If you could visit the inside of a song, which song would you pick?'
  ]},
  { id: 'memory', name: 'Memory', color: '#ffa6e1', blurb: 'Little time machines.', questions: [
    'What is a smell that instantly takes you back somewhere?',
    'What did you believe as a child that you secretly still half-believe?',
    'Which toy, game or show from long ago would you rescue from a time capsule?',
    'What is the best snack you have ever eaten at an unexpected moment?',
    'Which song would play during the opening credits of your childhood?',
    'What is a place you loved that no longer exists?',
    'What is a tiny kindness from years ago that you still remember?',
    'What was the first thing you ever made that you were proud of?',
    'Which room from your past could you still walk through with your eyes closed?',
    'What did your younger self think grown-ups did all day?',
    'What is a joke that still makes you laugh years later?',
    'What is a lesson you learned from an animal?',
    'Which season of a past year would you like to visit for one afternoon?',
    'What was the most beautiful sky you remember seeing?',
    'What is a word you used to say wrong, and how did you say it?',
    'What is the oldest thing you still own, and why did you keep it?'
  ]},
  { id: 'future', name: 'Future', color: '#c4a3e6', blurb: 'Postcards to the year 3000.', questions: [
    'What will people in the year 3000 find charming about today?',
    'What tiny invention would make your mornings better?',
    'What do you hope is still exactly the same in fifty years?',
    'If you could leave one note for your future self to find in a book, what would it say?',
    'Which skill would you love to have by this time next year?',
    'What would your ideal Saturday look like in ten years?',
    'What would a holiday invented in the future celebrate?',
    'What would you put in a time capsule to be opened in 2100?',
    'Which small adventure do you want to have before the year ends?',
    'If robots wrote poetry, what would their favorite subject be?',
    'What would your dream library on a space station have on its shelves?',
    'What is something you are curious to understand someday?',
    'What would you like to be surprisingly good at when you are very old?',
    'What would a future museum display about your favorite hobby?',
    'What new word should exist by next year?',
    'If you could plant one idea that grows over a hundred years, what would it be?'
  ]},
  { id: 'joys', name: 'Tiny Joys', color: '#8ff5c8', blurb: 'Small, bright, everyday.', questions: [
    'What is the best part of your favorite mug?',
    'Which small sound always makes you feel cozy?',
    'What is a food you could happily eat on the moon?',
    'What tiny ritual makes an ordinary day feel special?',
    'What is the most satisfying thing to organize?',
    'Which kind of light do you love most: candle, neon, sunset or moon?',
    'What is a word you love the sound of?',
    'What is your favorite thing to find in a pocket?',
    'Which texture makes you instantly happy?',
    'What is the best thing you have seen through a window this week?',
    'What small thing are you looking forward to right now?',
    'What is your favorite way to waste ten minutes beautifully?',
    'Which flavor of tea, cocoa or coffee matches your personality today?',
    'What is the most delightful thing you own that cost almost nothing?',
    'What is a compliment you still think about?',
    'Which tiny habit would you recommend to everyone?'
  ]},
  { id: 'imagination', name: 'Imagination', color: '#ffd88a', blurb: 'Build a world in a sentence.', questions: [
    'If you ran a shop that sold impossible things, what would be in the window?',
    'What would your personal planet be famous for?',
    'If dreams had a gift shop, what would you buy?',
    'Describe a vending machine from another galaxy. What does it sell?',
    'What would your castle be made of if stone was not allowed?',
    'If you could add one room to your home that defies physics, what would it be?',
    'What would a carnival ride powered by daydreams feel like?',
    'Which mythical creature would be the best roommate?',
    'If your thoughts had a weather report, what is today’s forecast?',
    'What would be printed on the ticket to your imagination?',
    'If you could design a new constellation, what would it honor?',
    'What would a secret menu at a cosmic diner include?',
    'What does the door to your inner universe look like?',
    'If every color had a flavor, which would you try first?',
    'What would your theme song sound like if it were played by the stars?',
    'If you could shrink and explore one object on your desk, which would it be?'
  ]},
  { id: 'connection', name: 'Connection', color: '#9fb4ff', blurb: 'For asking someone else.', questions: [
    'What is something you could talk about for an hour without notes?',
    'Who taught you something without knowing they were teaching you?',
    'What is the best recommendation anyone has ever given you?',
    'What do you love that most people overlook?',
    'Which small thing do people do that instantly makes you like them?',
    'What is a creative project you would start if you had a free week?',
    'What is something that always makes you feel understood?',
    'What would your perfect shared adventure with a friend be?',
    'Which book, song or film would you hand a stranger as a gift?',
    'What is a question you love asking people?',
    'What is something you have changed your mind about in a good way?',
    'What do you think you are better at than you give yourself credit for?',
    'Which tiny tradition would you love to start with someone?',
    'What is the kindest thing a stranger has done for you?',
    'What is a place you would love to show someone for the first time?',
    'What made you laugh the hardest this year?'
  ]}
]);

export function allQuestions(drawers = DRAWERS) {
  return drawers.flatMap(d => d.questions.map((q, i) => ({ id: d.id + '-' + i, drawer: d.id, text: q })));
}
