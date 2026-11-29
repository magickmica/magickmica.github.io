/* Magick Mica Emoji Playground: data only (no UI logic here).
   Every emoji here is looked up in the site's main emoji dataset (emoji-data.js),
   so names and accessible labels come from there. Add a category by adding an entry. */

/* Emoji Shuffler categories. "pool" lists emoji characters; "groups" pulls whole
   groups from the main dataset (by group slug), minus anything in "skip". */
const SHUFFLE_CATEGORIES = [
  {id:"everything", name:"Everything", icon:"✨", blurb:"a little bit of all the magic",
   pool:"🌙 🦋 🍓 💎 🌈 🪄 🐈 ✨ 🪐 🍄 💖 🧚 🌸 ☀️ 🦄 🔮 🫧 ⭐ 🍒 🪷 🛸 🧁 🌊 🪻", includeAll:true},
  {id:"cosmic", name:"Cosmic", icon:"🪐", blurb:"moons, planets and stardust",
   pool:"🌙 🪐 ⭐ 🌌 ☄️ 🛸 👽 🌟 🔭 🌞 🌠 💫 🌕 🌖 🌗 🌘 🌑 🌒 🌓 🌔 🌛 🌜 🌝 🚀 🛰️ 👾 ✨ 🌍 🌏 🌎 🌚"},
  {id:"love", name:"Love & Hearts", icon:"💖", blurb:"crushes, kisses and every heart",
   pool:"💖 💕 💗 💘 💝 ❤️ 💞 💓 😘 🌹 🥰 💌 😍 😻 💋 💟 ❣️ 🩷 🧡 💛 💚 🩵 💙 💜 🤍 🫶 🥂 🍫 💐 🧸 💍 👩‍❤️‍👨 💑 ❤️‍🔥"},
  {id:"nature", name:"Nature & Flowers", icon:"🌸", blurb:"blooms, leaves, sea and sky",
   pool:"🌸 🌻 🍄 🌿 🦋 🌈 🌊 🌷 🍓 🌳 🐝 🌼 🌺 🌹 🪷 🪻 💐 🌱 🍀 🍃 🍂 🍁 🌵 🌴 🌲 🪴 🐞 🐌 🐚 🪸 🌾 ☀️ 🌦️ 🪺"},
  {id:"magic", name:"Magic & Fantasy", icon:"🪄", blurb:"wands, fairies and crystal balls",
   pool:"🪄 🔮 🧚 ✨ 🦄 🪷 💎 🫧 🪞 🪽 🧿 🌟 🧙 🧜 🐉 🏰 👑 🗝️ 🕯️ 🍄 🌙 ⭐ 🪬 🃏 🧞 🐲 🦢 🌈 💫 🧝"},
  {id:"cute", name:"Cute & Kawaii", icon:"🎀", blurb:"soft, sweet and squishy",
   pool:"🎀 🧸 🐰 🐱 🐶 🐻 🐼 🐹 🐥 🦊 🍓 🧁 🍡 🍭 🌸 💗 🫧 🩰 🦢 🐣 🍰 🍬 🌷 🐾 🥺 🥹 ☁️ 🐨 🦔"},
  {id:"sweets", name:"Sweets & Treats", icon:"🧁", blurb:"dessert for your posts",
   pool:"🧁 🍰 🎂 🍩 🍪 🍫 🍬 🍭 🍮 🍯 🍦 🍨 🍧 🥧 🍡 🍓 🍒 🍑 🍉 🍇 🫐 🥐 🧇 🥞 ☕ 🧋 🍵 🍹"},
  {id:"y2k", name:"Y2K & Retro", icon:"💿", blurb:"discs, pagers and disco balls",
   pool:"💿 📀 📼 📺 📟 📱 💾 🖥️ 🕹️ 👾 🪩 🦋 💖 ⭐ 🌈 💅 👛 🕶️ 🎧 📸 ☎️ 💽 🛼 🔮 ✨ 💎"},
  {id:"faces", name:"Happy Faces", icon:"😊", blurb:"smiles and good moods",
   pool:"😊 😁 😄 😆 🥰 😍 🤩 😎 🥳 😇 🤗 😋 😌 😺 🙂 ☺️ 😸 🤭 😉 😚 🫶 🙌 👏 🌞"}
];

/* Every other tool in the Playground. status "live" = built and working;
   "soon" = shown as a Coming soon card (never presented as working). */
const PLAYGROUND_TOOLS = [
  {id:"shuffler", name:"Emoji Shuffler", icon:"🎲", blurb:"Shuffle a mix, lock the ones you love, copy it.", status:"live"},
  {id:"mood", name:"Mood Generator", icon:"💭", blurb:"Pick a mood. Find your emojis.", status:"live"},
  {id:"aesthetic", name:"Aesthetic Generator", icon:"🌈", blurb:"Y2K, fairycore, cosmic and more.", status:"live"},
  {id:"dice", name:"Emoji Dice", icon:"🎯", blurb:"Roll up to three emoji dice.", status:"live"},
  {id:"fortune", name:"Fortune Teller", icon:"🔮", blurb:"A tiny surprise from the emoji universe.", status:"live"},
  {id:"combo", name:"Combo Maker", icon:"🧩", blurb:"Build, reorder and copy your own sequence.", status:"live"},
  {id:"decorator", name:"Sentence Decorator", icon:"✍️", blurb:"Add the right emojis to your own words.", status:"live"},
  {id:"story", name:"Story Machine", icon:"📖", blurb:"Emoji sequences that start a story.", status:"live"}
];

const SHUFFLE_COUNTS = [3, 5, 6, 10];

/* Emoji 18.0: approved by Unicode in September 2026; phones and computers add the pictures
   during late 2026 and 2027. Code points from Unicode's UTC #186 ESR report (L2/26-008).
   They stay out of the main list until devices can draw them. */
const EMOJI_18 = [
  {cp:[0x1FAEB], name:"cracking face", note:"holding it together on the outside, cracking inside"},
  {cp:[0x1FADD], name:"pickle", note:"finally its own thing, separate from 🥒 cucumber"},
  {cp:[0x1FA8B], name:"meteor", note:"a falling space rock, different from ☄️ comet"},
  {cp:[0x1FACC], name:"monarch butterfly", note:"the orange-and-black butterfly"},
  {cp:[0x1F6D9], name:"lighthouse", note:"a light by the sea"},
  {cp:[0x1FA8C], name:"eraser", note:"for undoing and starting over"},
  {cp:[0x1FA8D], name:"net with handle", note:"for catching butterflies, bugs or fish"},
  {cp:[0x1FAF9], name:"leftwards thumb sign", note:"a thumb pointing left, in 5 skin tones too", skin:true},
  {cp:[0x1FAFA], name:"rightwards thumb sign", note:"a thumb pointing right, in 5 skin tones too", skin:true}
];

/* ===== Playground tools: data ===== */

/* Mood Generator: a curated starter mix, then a pool to shuffle from. */
const PG_MOODS = [
  {id:"happy", name:"Happy", icon:"😊", starter:"☀️ 🌈 🍓 💛 🎉", pool:"☀️ 🌈 🍓 💛 🎉 😊 😁 🌻 🥳 ✨ 🍋 🌼 🎈 🙌 💃 🧁 🌞 🐥 🎶 😄"},
  {id:"dreamy", name:"Dreamy", icon:"🌙", starter:"🌙 ☁️ 🦋 ✨ 🫧", pool:"🌙 ☁️ 🦋 ✨ 🫧 🌌 💭 🪐 🌸 🦄 🌠 💤 🕊️ 🌫️ 🩵 🪽 🌷 💫"},
  {id:"romantic", name:"Romantic", icon:"🌹", starter:"🌹 💌 🥂 💞 🕯️", pool:"🌹 💌 🥂 💞 🕯️ 💋 🥰 💘 🍓 🍫 💐 💍 🩷 ❤️ 🌙 🎻 🦢 💕"},
  {id:"mysterious", name:"Mysterious", icon:"🔮", starter:"🔮 🌑 🗝️ 🕯️ 🐈‍⬛", pool:"🔮 🌑 🗝️ 🕯️ 🐈‍⬛ 🦉 🌫️ 🃏 🕸️ 🪞 🧿 🌘 🦇 🖤 📜 ⏳ 🌒"},
  {id:"sassy", name:"Sassy", icon:"💅", starter:"💅 😏 👑 💋 ✨", pool:"💅 😏 👑 💋 ✨ 💁 🙄 🔥 💄 👠 🕶️ 💸 🍸 😼 💯 🌶️ 💃"},
  {id:"peaceful", name:"Peaceful", icon:"🕊️", starter:"🕊️ 🌿 🌊 🤍 🌸", pool:"🕊️ 🌿 🌊 🤍 🌸 🍃 ☁️ 🧘 🌙 🪷 🍵 🌾 🐚 🫧 🌤️ 🌱 🕯️"},
  {id:"magical", name:"Magical", icon:"🪄", starter:"🪄 🔮 🧚 💎 ✨", pool:"🪄 🔮 🧚 💎 ✨ 🦄 🌟 🍄 🌈 🫧 🪽 🧿 💫 🌙 🏰 🐉 🪞"},
  {id:"sleepy", name:"Sleepy", icon:"😴", starter:"😴 🌙 🧸 ☁️ 💤", pool:"😴 🌙 🧸 ☁️ 💤 🛌 🥱 🌛 ⭐ 🍵 🕯️ 🐑 🌌 🫖 🩵"},
  {id:"excited", name:"Excited", icon:"🤩", starter:"🤩 🎉 🚀 ⚡ 🙌", pool:"🤩 🎉 🚀 ⚡ 🙌 🔥 🥳 💥 🎊 🏃 🤸 ✨ 💯 🎢 🪅 😆"},
  {id:"playful", name:"Playful", icon:"🤪", starter:"🤪 🎈 🍭 🐶 🛝", pool:"🤪 🎈 🍭 🐶 🛝 🎮 🪀 🧃 🐸 😜 🎨 🦄 🍦 🪁 🐒 🎠"},
  {id:"grateful", name:"Grateful", icon:"🙏", starter:"🙏 💐 🤍 🌻 ✨", pool:"🙏 💐 🤍 🌻 ✨ 🥹 🫶 💖 🌸 🍂 🤗 🌟 🕯️ 💌 🌿"},
  {id:"inspired", name:"Inspired", icon:"💡", starter:"💡 ✍️ 🎨 🌟 🚀", pool:"💡 ✍️ 🎨 🌟 🚀 📚 🌈 🧠 🖋️ 🎶 🌱 🔭 ✨ 📸 🪄"}
];

/* Aesthetic Generator */
const PG_AESTHETICS = [
  {id:"y2k", name:"Y2K", icon:"💿", d:"glossy, chrome and very 2000", pool:"💿 🦋 💖 📱 🪩 ⭐ 💅 🕶️ 🎧 📟 💎 🌈 👛 🛼 ✨"},
  {id:"fairycore", name:"Fairycore", icon:"🧚", d:"mushrooms, moss and tiny wings", pool:"🧚 🌸 🍄 🦋 🌿 🍃 🌷 🐌 🪺 🌼 🫧 🪽 🍓 🐞 ✨"},
  {id:"cosmic", name:"Cosmic", icon:"🪐", d:"planets, stars and stardust", pool:"🌙 🪐 🌌 ⭐ 💫 ☄️ 🌠 🛸 👽 🔭 🌑 🌕 🚀 ✨"},
  {id:"cottagecore", name:"Cottagecore", icon:"🧺", d:"bread, gardens and gingham", pool:"🧺 🍞 🌻 🐓 🍓 🫖 🌾 🐝 🌷 🥧 🐑 🍯 🌿 🏡 🧶"},
  {id:"celestial", name:"Celestial", icon:"🌕", d:"golden moons and night skies", pool:"🌕 🌙 ⭐ 🌟 ✨ 💫 🌌 ☀️ 🌛 🌠 🔮 👑 💛 🕊️"},
  {id:"ocean", name:"Ocean", icon:"🌊", d:"shells, bubbles and tides", pool:"🐚 🫧 🐬 🌊 🪸 🐠 🐳 🦀 🧜 🐙 🪼 🏝️ 🐢 💙"},
  {id:"vintage", name:"Vintage", icon:"🕰️", d:"film, letters and old roses", pool:"🕰️ 📜 🎞️ 📷 🌹 🫖 💌 🕯️ 🎻 🗝️ 🪞 📻 🎩 ✒️"},
  {id:"kawaii", name:"Kawaii", icon:"🎀", d:"pastel, squishy and sweet", pool:"🎀 🧸 🐰 🍓 🍡 🌸 💗 🐱 🍭 🧁 ☁️ 🐥 🍰 🩷"},
  {id:"dreamcore", name:"Dreamcore", icon:"☁️", d:"soft, strange and half-asleep", pool:"☁️ 🌈 👁️ 🚪 🫧 🌫️ 🦋 🪞 🌙 🎠 💤 🌷 🧸 ✨"},
  {id:"glittercore", name:"Glittercore", icon:"💎", d:"sparkles on sparkles", pool:"💎 ✨ 🌈 💖 🪩 💫 🌟 👑 💅 🦄 💍 🫧 ⭐"},
  {id:"angelcore", name:"Angelcore", icon:"👼", d:"wings, halos and clouds", pool:"👼 🪽 ☁️ 🤍 🕊️ 😇 ✨ 🌸 🦢 🫧 🌤️ 💫"},
  {id:"pastel", name:"Pastel", icon:"🩷", d:"soft colors, soft vibes", pool:"🩷 🩵 💜 🤍 🌸 🧁 🍦 🦄 🐰 🫧 🌷 🍬 🎀"},
  {id:"goth", name:"Goth", icon:"🖤", d:"black lace and candlelight", pool:"🖤 🦇 🥀 🕸️ 🕯️ ⛓️ 🌑 💀 🐈‍⬛ 🔮 🍷 🗝️ ⚰️"},
  {id:"mermaid", name:"Mermaid", icon:"🧜", d:"pearls, scales and sea glass", pool:"🧜 🐚 🫧 🌊 🔱 🐠 🪸 💎 🐬 🩵 🌙 ✨ 🦪"},
  {id:"holiday", name:"Christmas & Holiday", icon:"🎄", d:"twinkle lights and cocoa", pool:"🎄 🎁 ❄️ ⛄ 🦌 🔔 🕯️ ⭐ 🍪 ☕ 🧦 🎅 ✨ 🍬"}
];

/* Fortune Teller: each emoji brings a word; templates turn three words into a fortune. */
const PG_FORTUNE_WORDS = {"🌙":"dreams","🦋":"change","🍓":"sweetness","💎":"your inner sparkle","🌈":"hope","🪄":"a little magic","🐈":"curiosity","✨":"wonder","🪐":"big ideas","🍄":"something unexpected","💖":"love","🧚":"playfulness","🌸":"new beginnings","☀️":"warmth","🦄":"your weird, wonderful self","🔮":"your intuition","🫧":"lightness","⭐":"a wish","🍒":"a happy surprise","🪷":"calm","🌊":"going with the flow","🌻":"good friends","🕊️":"peace","🍀":"luck","🎈":"joy","📚":"a good story","☕":"a slow morning","🌱":"growth","🗝️":"an open door","🎶":"a song you love","🌟":"courage","🧁":"a treat","🐚":"quiet moments","🦢":"grace","🕯️":"cozy evenings","🎨":"creativity","💌":"a kind message","🌷":"patience","🐝":"busy little wins","🍋":"fresh energy"};
const PG_FORTUNES = [
  "A little {a} is finding its way into an ordinary day. Follow {b}, and let {c} lead you somewhere bright.",
  "Today trades worry for {a}. Say yes to {b}; {c} is closer than it looks.",
  "The emoji universe whispers: make room for {a}. {B} is on its way, and {c} will make it sparkle.",
  "When in doubt, choose {a}. {B} will surprise you, and {c} will carry you home.",
  "Your week has a soundtrack: {a} in the morning, {b} by afternoon, and {c} before bed.",
  "Look for {a} in small places. Someone is about to share {b}, and you'll answer with {c}.",
  "Plant a seed of {a}. Water it with {b}. Watch {c} bloom.",
  "Your next chapter opens with {a}, turns the page on {b}, and ends with plenty of {c}."
];

/* Emoji Dice + Story Machine */
const PG_STORY_TYPES = [
  {id:"tiny", name:"Tiny Tale", icon:"🐭", pool:"🐭 🧀 🏠 🌧️ ☂️ 🐌 🍄 🎈 🍪 🐥 🚲 🗝️ 🧺 🌻 🐞 💌"},
  {id:"cosmic", name:"Cosmic Adventure", icon:"🚀", pool:"🚀 🪐 👽 🛸 🌌 ☄️ 🌙 🔭 👩‍🚀 🌍 ⭐ 🛰️ 👾 💫 🌠"},
  {id:"fairy", name:"Fairy Story", icon:"🧚", pool:"🧚 🏰 🐉 👑 🍄 🦄 🗡️ 🪄 🐸 🌹 🧙 🗝️ 🌙 🦢 🍎"},
  {id:"mystery", name:"Mystery", icon:"🕵️", pool:"🕵️ 🔍 🗝️ 🕯️ 📜 🚪 🐈‍⬛ 🌫️ ⏰ 🎩 💎 🦉 🪞 📦 🧩"},
  {id:"silly", name:"Silly Story", icon:"🤪", pool:"🤪 🦆 🍌 🧦 🐒 🎺 🍕 🦖 🛼 🥸 🐸 🎪 🧻 🦩 🌭"},
  {id:"dream", name:"Dream Sequence", icon:"💭", pool:"💭 ☁️ 🌙 🦋 🎠 🚪 🫧 🌈 🪞 🐋 🌷 🕰️ 👁️ 🎈 ✨"}
];
const PG_CHALLENGES = ["Write a tiny poem using all of them.", "Invent a character from these emojis.", "Turn them into a caption for your next post.", "Make a mini story, one sentence per emoji.", "Imagine a new world where these are everyday things.", "Use them as the title of a Substack post."];

/* Sentence Decorator: tones and their emojis (wording is never changed). */
const PG_TONES = [
  {id:"sweet", name:"Sweet", icon:"🍬", pool:"🍬 🌸 💕 🧁 🍓 🎀 🥰 🌷 ✨"},
  {id:"playful", name:"Playful", icon:"🤪", pool:"🤪 🎈 😜 🎉 🌈 🍭 🙃 🎠"},
  {id:"professional", name:"Professional", icon:"💼", pool:"💼 📈 ✅ 📌 💡 🗓️ 📝 🤝 🎯"},
  {id:"dreamy", name:"Dreamy", icon:"🌙", pool:"🌙 ☁️ 🦋 ✨ 🫧 💭 🌌 🌷"},
  {id:"cosmic", name:"Cosmic", icon:"🪐", pool:"🪐 🌌 ⭐ 💫 🌙 🚀 ✨ 🌠"},
  {id:"romantic", name:"Romantic", icon:"🌹", pool:"🌹 💞 💌 🥂 💋 🕯️ ❤️ 🥰"},
  {id:"funny", name:"Funny", icon:"😂", pool:"😂 🤣 💀 😹 🙈 🤡 😜 😅"},
  {id:"celebratory", name:"Celebratory", icon:"🎉", pool:"🎉 🥳 🎊 🍾 🎂 🏆 🥂 🎈 ✨"},
  {id:"peaceful", name:"Peaceful", icon:"🕊️", pool:"🕊️ 🌿 🌊 🤍 🍃 🪷 ☁️ 🌸"}
];

/* Combo Maker themes come from the Shuffler categories (SHUFFLE_CATEGORIES). */

/* Sentence Decorator: favorite picks for common words (checked before the name search). */
const PG_WORD_EMOJI = {coffee:"☕", tea:"🍵", new:"✨", read:"📖", reading:"📖", book:"📚", newsletter:"📰", post:"📝", blog:"📝", podcast:"🎙️", episode:"🎧",
  friend:"🤗", meeting:"🗓️", thank:"🙏", thanks:"🙏", birthday:"🎂", sleep:"😴", tired:"😴", moon:"🌙", sun:"☀️", sunny:"☀️", rain:"🌧️", rainy:"🌧️",
  party:"🎉", work:"💼", write:"✍️", writing:"✍️", art:"🎨", music:"🎶", song:"🎶", dog:"🐶", cat:"🐈", food:"🍽️", pizza:"🍕", money:"💸",
  travel:"✈️", trip:"✈️", home:"🏡", flower:"🌸", garden:"🌷", magic:"🪄", magick:"🪄", star:"⭐", dream:"💭", heart:"💖", sale:"🏷️", launch:"🚀",
  win:"🏆", goal:"🎯", idea:"💡", mail:"💌", subscribe:"💌", video:"🎬", photo:"📸", live:"🔴", weekend:"🎈", morning:"🌅", night:"🌙"};
