/* ---- Holiday emojis: Christmas combos and friends ---- */
const HOLIDAY_SETS = [
 {s:"christmas", n:"Christmas", i:"🎄", k:"xmas merry christmas holiday", d:"the classic Christmas combos",
  t:["🎅🎄🎁✨","🎄🎁🎅🤶","🎄✨🎁✨🎄","☃️🎄🧣🦌🎅","🎅🏻🎄🎁","⛄🎄🎁🎉⛄🥂","🧣🧸🎀🎄","🎄🌟🎁🔔","🔔🎄🔔","🎄❤️🎁","🎄💚❤️🎄","❤️💚❤️💚❤️","🎁🎀🎁🎀🎁","🌟🎄🌟","🎄🕯️✨","🎅🦌🛷✨","🎄🍪🥛🎅","🦌🎄❄️","🎄🎶🔔","🎄🏠✨❄️","🧦🎄🎁","🎄🎅🎄🎅🎄","✨🎄✨","🎄🎄🎄","🎁🎄🎁","🎅🎄🤶🎄🧝","🌲⭐🌲","❄️🎄❄️","🎄👼🌟","🎄🫶🎁","🥂🎄✨","🎄☕🍪","🎄🛍️🎁","🎄🎀💝","🎄🐧❄️","🔴🟢🔴🟢🔴","🎄💫🎁💫🎄","🎅🏽🎄🎁","🎅🏿🎄🎁","🤶🏼🎄✨","🧑‍🎄🎄🎁"]},
 {s:"santa", n:"Santa & reindeer", i:"🎅", k:"santa claus reindeer sleigh north pole elf rudolph", d:"Santa, Mrs. Claus, elves and the sleigh team",
  t:["🎅🦌🛷","🎅🛷🦌🦌🦌","🦌🔴✨","🎅🎁🏠","🎅🍪🥛","🤶🎅🎄","🧝🧝‍♀️🎁🔨","🧝🎄🎁","🛷🌙✨","🎅🌙⭐","🦌🦌🦌🦌🦌🦌🦌🦌🛷🎅","🎅📜✅","🎅📬💌","🎅🏠🔥","🦌❄️🌲","🎅😴🛷","🎅🤫🎁","🎅👋✨","🎅🏻🦌🌟","🧑‍🎄🛷🌙","🤶🍪🔥","🎅❤️🤶","🦌🎀","🛷⛄❄️"]},
 {s:"cozy", n:"Cozy winter", i:"☕", k:"cozy hygge cocoa hot chocolate blanket winter fireplace", d:"cocoa, blankets and fireplace glow",
  t:["☕🍪🧦","🧣☕❄️","🕯️📖☕","🔥🧦☕","☕🍫☁️","🛋️🧸🕯️","🧶🧣🧤","🎬🍿🛋️❄️","🪵🔥✨","☕🎄🍪","🧸💤❄️","🫖🍪🕯️","🌙🕯️❄️","🧥🧣🧤❄️","🥧☕🕯️","📚🕯️🧦","🍫☕🤍","🐈💤🔥","☁️☕🤍","🥛🍪🌙","🧦🧦🔥","🕯️🌲🕯️","🎧☕❄️","🛁🕯️🫧"]},
 {s:"snow", n:"Snow & winter wonderland", i:"❄️", k:"snow winter snowman snowflake ice wonderland frost", d:"snowflakes, snowmen and frosty pines",
  t:["❄️☃️❄️","⛄❄️⛄","❄️❅❆❄️","🌨️☃️🌨️","❄️🌲❄️🌲","🏔️❄️🎿","⛸️❄️✨","🐧❄️🐧","🐻‍❄️❄️","❄️💙🤍","🤍❄️🤍","🌨️🌲🏠","☃️🧣🥕","⛄🎩🧣","❄️✨❄️✨❄️","🧊❄️💎","🦊🌲❄️","🦉🌙❄️","🐿️🌰❄️","🏂🏔️❄️","🛷⛰️❄️","❄️🌙⭐","🤍🩵❄️","☃️💕"]},
 {s:"gifts", n:"Gifts & wrapping", i:"🎁", k:"gift present wrapping shopping ribbon bow", d:"presents, bows and wish lists",
  t:["🎁🎀✨","🎁🎁🎁","🎀🎁💝","🛍️🎁💳","📦🎀✂️","🎁👀","🎁🤫","🎁❤️","💝🎄","🎀🎀🎀","🎁➡️😍","📝🎁✅","🧸🚂🎁","🎮🎁🎉","💍🎁💖","👟🎁","📚🎁🤓","🎁🫶","🧧🎁","🎁⭐🎁"]},
 {s:"tree", n:"Tree & lights", i:"🌟", k:"tree lights star ornament decorating twinkle", d:"trees, twinkle lights and ornaments",
  t:["🎄✨✨✨","🌟🎄","💡🎄💡","🔴🟡🟢🔵🟣","✨🔴✨🟢✨","🎄🔔🎀🌟","⭐🎄🎁","🌲🌲🌲","🎄🏠","🪜🎄🌟","🎄💫","🎄🪩","🔔🔔🔔","🕯️🕯️🕯️","🎄🌙✨","🎄💡🔌","🌟✨⭐✨🌟"]},
 {s:"treats", n:"Treats & baking", i:"🍪", k:"cookies baking treats food dinner feast candy", d:"cookies, cocoa and the Christmas feast",
  t:["🍪🥛","🍪🍪🍪","🍪🎄🧁","🧁❄️","🍫☕🍬","🍭🍬🍫","🥧🍰🍪","🍗🥔🥧","🍷🧀🍇","🥂🍾✨","🍪👩‍🍳🎄","🥨☕","🍩❄️","🍒🍰","🍬🎄🍬","🧈🥖🍪","🍫🍓🎁","🥚🥛✨","🍊🍫","🍝🍷🕯️"]},
 {s:"nativity", n:"Nativity & carols", i:"⭐", k:"nativity jesus church carols angel star bethlehem faith silent night", d:"the star, angels and carols",
  t:["⭐👶🐑","🌟👑👑👑","👼🎺✨","⛪🔔🎄","🕯️⭐🕯️","🎶👼🎶","🐫🌟","🙏✨🕯️","⭐🌙🐑","🎵🎄🎵","🎤🎶❄️","📖🕯️⭐","🕊️✨","👼🌟👼"]},
 {s:"greetings", n:"Greetings", i:"💌", k:"merry christmas happy holidays greetings text season", d:"copy-ready holiday wishes",
  t:["🎄 Merry Christmas 🎄","✨ Happy Holidays ✨","❄️ Season's Greetings ❄️","🎅 Ho Ho Ho! 🎅","🎁 Merry & Bright 🎁","🌟 Peace, Love & Joy 🌟","🎄 Merry Christmas & Happy New Year 🥂","🔔 Jingle all the way 🔔","❄️ Let it snow ❄️","🎄 Feliz Navidad 🎄","🎄 Joyeux Noël 🎄","🎄 Frohe Weihnachten 🎄","🎄 Buon Natale 🎄","🎄 Feliz Natal 🎄","🎄 Mele Kalikimaka 🌺","❤️ All I want for Christmas is you 🎁","✨ Tis the season ✨","🦌 Sleigh all day 🛷","🍪 Out of the oven, into the holidays 🍪","🕯️ Wishing you a cozy holiday 🕯️"]},
 {s:"cute", n:"Cute text & kaomoji", i:"ʚɞ", k:"kawaii cute kaomoji aesthetic text symbols", d:"kawaii holiday text art",
  t:["⋆｡˚❄︎˚｡⋆","˚₊‧꒰ა 🎄 ໒꒱ ‧₊˚","♡ ⋆ 🎀 ⋆ ♡","❅ ⋆ ❆ ⋆ ❅","⋆˙⟡♡ 🎁 ♡⟡˙⋆","꒰ᐢ. .ᐢ꒱🎄","ʕ•ᴥ•ʔ🎄","(づ｡◕‿‿◕｡)づ🎁","🎅(◕‿◕✿)","☃︎ ⊹ ˚. ⋆","˗ˏˋ 🎄 ˎˊ˗","⋆ ˚｡⋆୨୧˚ 🎀 ˚୨୧⋆｡˚ ⋆","❄︎ ✧ ❄︎ ✧ ❄︎","𓍢ִ໋🌷͙֒ 🎄","₊˚⊹♡ 🍪 ♡⊹˚₊","૮ ˶ᵔ ᵕ ᵔ˶ ა🎁","(っ˘ڡ˘ς)🍪","⊹ ࣪ ˖ 🎄 ˖ ࣪ ⊹","☆彡 🌟 ミ☆","🎀⋆ ˚｡⋆୨୧˚ merry ˚୨୧⋆｡˚ ⋆🎀"]},
 {s:"dividers", n:"Holiday dividers", i:"〰", k:"divider border line separator", d:"borders for posts and newsletters",
  t:["🎄────────🎄","❄️ ⋆ ❄️ ⋆ ❄️ ⋆ ❄️","🎁┈┈┈┈┈┈🎁","✧･ﾟ: *✧･ﾟ:* 🎄 *:･ﾟ✧*:･ﾟ✧","🔴🟢🔴🟢🔴🟢🔴🟢","⋆｡°✩ 🎄 ✩°｡⋆","❅───✧❅✦❅✧───❅","🌲🌲🌲🌲🌲🌲🌲","☃︎ ─── ☃︎ ─── ☃︎","🎀═══════🎀","✨🎄✨🎄✨🎄✨","❄︎ ┄┄┄┄ ❄︎ ┄┄┄┄ ❄︎","🔔 ˚₊‧ 🎄 ‧₊˚ 🔔","🦌·˚ ༘ ₊· ͟͟͞͞➳ 🛷"]},
 {s:"hanukkah", n:"Hanukkah", i:"🕎", k:"hanukkah chanukah menorah jewish festival of lights", d:"menorah, dreidel and the festival of lights",
  t:["🕎✨","🕎🕯️✡️","✡️💙🤍","🕎🍩🥔","🪙🍫🕎","💙🕎💙","🕯️🕯️🕯️🕯️🕯️🕯️🕯️🕯️🕯️","🕎 Happy Hanukkah 🕎","🥔🍳🍎","🎁🕎🎁","✨🕎✨💙"]},
 {s:"kwanzaa", n:"Kwanzaa", i:"🕯️", k:"kwanzaa kinara candles", d:"seven candles, seven principles",
  t:["🕯️🕯️🕯️🕯️🕯️🕯️🕯️","❤️🖤💚","🕯️❤️🖤💚🕯️","🌽🌽🌽","🥁🎶✨","🍽️🫶🏾","🕯️ Happy Kwanzaa 🕯️","❤️🖤💚✨"]},
 {s:"newyear", n:"New Year's Eve", i:"🥂", k:"new year nye 2027 countdown midnight party fireworks resolution", d:"countdowns, fireworks and fresh starts",
  t:["🥂🎉✨","🎆🎇🎆","🍾🥂🎊","🎉🥳🎊🎁","🥂🎉🥳🎆✨","🕛🥂💋","🪩💃🕺","🎆 Happy New Year 🎆","✨ 2027 ✨","🥂 Cheers to 2027 🥂","🎊 3… 2… 1… 🎉","📝✨🌱","🌅✨🆕","🍇🍇🍇🍇🍇🍇🍇🍇🍇🍇🍇🍇","💋🕛🎆","🎉🎉🎉"]},
 {s:"solstice", n:"Winter solstice & Yule", i:"🌲", k:"yule solstice pagan witchy longest night", d:"the longest night and the return of the light",
  t:["🌲🕯️🌙","🌙❄️🕯️","☀️🔄🌲","🪵🔥🌲","🍊🌿🕯️","🌲✨🌙","🔮🕯️❄️","🌑➡️☀️","🦌🌲🌙","🌿🍎🕯️"]},
];

/* wider tiles for text greetings and dividers, so nothing wraps under the ♡ */
function holiCls(y){ return y.s === "greetings" || y.s === "cute" ? "combo phrase" : y.s === "dividers" ? "combo divider" : "combo hiero holi"; }

function daysToChristmas(){
  const now = new Date(); const y = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear();
  const xmas = new Date(y, 11, 25); const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((xmas - today) / 864e5);
}

function pageHoliday(app, which){
  const x = which ? HOLIDAY_SETS.find(y => y.s === which) : null;
  if (which && !x){ app.appendChild(el("p", "empty", "That holiday set isn't here.")); return; }
  if (x){ const back = el("a", "crumb", "← all holiday emojis"); back.href = "#/holiday"; app.appendChild(back); }
  app.appendChild(el("h1", "pagetitle", x ? x.i + " " + x.n : "🎄 Holiday emojis"));
  const total = HOLIDAY_SETS.reduce((n, y) => n + y.t.length, 0);
  app.appendChild(el("p", "pagesub", x ? x.d + ". Tap to copy, ♡ to save." : total + " Christmas and holiday combos, greetings and dividers. Tap to copy, ♡ to save."));
  if (!x){
    const d = daysToChristmas();
    app.appendChild(el("p", "holi-count", d === 0 ? "🎄 It's Christmas Day! 🎁" : d === 1 ? "🎅 Christmas is tomorrow!" : "🎄 " + d + " sleeps until Christmas"));
  }
  app.appendChild(setBar(HOLIDAY_SETS, "holiday", which));
  if (x){ app.appendChild(savableGrid(x.t, holiCls(x))); return; }
  HOLIDAY_SETS.forEach(y => app.appendChild(sec(y.i + " " + y.n, y.t.length + " · " + y.d, savableGrid(y.t.slice(0, 12), holiCls(y)), "#/holiday/" + y.s, "All " + y.t.length + " →")));
}
