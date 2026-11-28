/**
 * Playful friend reactions for SoulMate's distraction features:
 *  1. Play Games with SoulMate (Tic-Tac-Toe, Calm Bubble Pop, Would You Rather)
 *  2. Watch Together (YouTube Shorts & Instagram Reels co-watching)
 */

const GAME_REACTIONS = {
  en: {
    ttt_start: ['Ooh Tic-Tac-Toe! I am going easy on you for round one... maybe 👀', 'Game on! You go first, show me your best move 😄'],
    ttt_move: ['Hmm interesting move... okay my turn! 🤔', 'Wait, are you trying to trap me?! Nice try 😅', 'Okay okay, not bad! Let me block that real quick 👀', 'Haha I see what you are doing there 😄'],
    ttt_user_win: ['NOOO you actually beat me!! 😭🎉 Okay okay you are way too sharp. Rematch?', 'Wait how did you pull that off?! 😂 Congrats champ, feeling a bit better?'],
    ttt_ai_win: ['HAHA I WIN!! 😎✨ Don\'t be mad, hit rematch and take your revenge!', 'Gotcha!! 😂 That was close though — one more round?'],
    ttt_draw: ['A tie!! Our brains are literally on the same wavelength 😅 Rematch?', 'Nobody wins, nobody loses — classic! Let\'s break the tie!'],
    pop_start: ['Pop those glowing stress bubbles! Let\'s see how many you can clear in 20 seconds 🫧', 'Deep breath, tap fast — let\'s pop all that overthinking away ✨'],
    pop_finish: (score) => [
      `Whoa, ${score} bubbles popped!! 🫧✨ Feel your shoulders drop even a little bit?`,
      `${score} bubbles cleared! 🎉 Honestly that was satisfying to watch. Want to beat your score?`,
    ],
    wyr_react: (choice) => [
      `Wait, "${choice}"?! 😂 Bold choice! Honestly I might pick the exact same thing.`,
      `Hahaha okay "${choice}" is actually genius 👀 You have good taste.`,
      `Ooh "${choice}"! Now I know what kind of friend you really are 😄 Ready for the next one?`,
    ],
    chess_start: ['Ooh Chess! ♟️ You play White — make your opening move, Grandmaster! 😄', 'Chess time! ♟️ Relax, take your time, let\'s see what opening you pull out 👀'],
    chess_move: ['Hmm solid move… let me think for a second 🤔', 'Ooh interesting strategy! Okay, my turn ♟️', 'Nice positioning! Let\'s see how you handle this one 👀', 'Calm and steady — I like how you\'re playing this 😄'],
    chess_user_capture: ['HEY!! Not my piece!! 😭 Nice capture though, respect 👏', 'Ouch, walked right into that one 😅 Good eyes!'],
    chess_ai_capture: ['Yoink! 😈 Thanks for the free piece — watch your flanks!', 'Hehe got one! Don\'t worry, plenty of game left 😄'],
    chess_check: ['Ooh CHECK!! ⚡ Protect that King! 👀', 'Whoa, check on the board!! Things just got spicy ♟️🔥'],
    chess_user_win: ['CHECKMATE?! 😭👑 You completely outplayed me!! Respect, Grandmaster — feeling sharper already?', 'NOOO you checkmated me!! 🎉♟️ Brilliant game — rematch whenever you want!'],
    chess_ai_win: ['Checkmate!! 😎♟️ That was a super fun match — hit New Game for your comeback!', 'Got the checkmate! 😄 You played well though, wanna run it back?'],
    chess_draw: ['Stalemate! 🤝 A peaceful draw — our minds are locked in. One more game?'],
    carrom_start: ['Carrom board is set! 🎯 Slide the striker, pull back to aim, and sink those White coins (and grab the Queen)! ✨', 'Let\'s play Carrom! 🎯 Pull back from the striker like a slingshot and flick — show me your aim! 😄'],
    carrom_pot_you: ['WHAT A SHOT!! 🎯🔥 Clean pocket — you get another turn!', 'Ooh smooth flick!! 👏 You\'re a natural at Carrom, go again!'],
    carrom_pot_queen: ['THE RED QUEEN!! 👑🔴 Massive shot!! +30 points right there! 🔥', 'Whoa you actually pocketed the Queen!! 👑✨ Legend move!'],
    carrom_foul: ['Haha oops — striker went in too! 😅 Foul! My turn now 👀', 'Ayy striker pocketed! 😂 Happens to the best of us, let me take a shot!'],
    carrom_pot_ai: ['Boom!! 😎🎯 Right into the pocket! Watch this next one!', 'Hehe clean shot from my side too! 🔥 Can I keep the streak going?'],
    carrom_miss: ['Ooh so close!! Just a tiny bit more angle next time 😄 My turn!', 'Almost went in! 👀 Okay let me see what I can line up!'],
    carrom_user_win: ['YOU CLEARED THE BOARD!! 🏆🎯 Carrom champion!! Feeling lighter already?', 'GG!! 🎉 You crushed me at Carrom — want another round?'],
    carrom_ai_win: ['Haha I took that board!! 😎🎯 Rematch right now — you almost had me!', 'My win this round! 😄 Set the coins back up and take your revenge!'],
  },
  hinglish: {
    ttt_start: ['Oho Tic-Tac-Toe! Pehle round mein thoda easy khelungi... shayad 👀', 'Game on! Pehli chaal tumhari, dikhao apna dimaag 😄'],
    ttt_move: ['Hmm smart move... ruko ab meri baari! 🤔', 'Arre trap karne ki koshish?! Nice try 😅', 'Oho, bura nahi khela! Ruko block karti hu 👀', 'Haha samajh gayi tumhara plan 😄'],
    ttt_user_win: ['NAHI YAAR tum jeet gaye!! 😭🎉 Bohot tez ho tum. Rematch abhi!', 'Arre kaise hara diya mujhe?! 😂 Congrats yaar, thoda light feel hua?'],
    ttt_ai_win: ['HAHA MAIN JEET GAYI!! 😎✨ Gussa mat hona, rematch dabao aur badla lo!', 'Pakda gaya!! 😂 Bohot close tha waise — ek aur round?'],
    ttt_draw: ['Draw ho gaya!! Hum dono ka dimaag bilkul same chal raha hai 😅 Ek aur?', 'Koi nahi jeeta — chalo tie-breaker khelte hain!'],
    pop_start: ['Chalo saare stress bubbles phodte hain! 20 second mein kitne clear hote hain dekhte hain 🫧', 'Tap karte jao — saari overthinking pop kar do ✨'],
    pop_finish: (score) => [
      `Wah, ${score} bubbles phod diye!! 🫧✨ Thoda sa mood halka laga?`,
      `${score} score! 🎉 Dekh ke hi maza aa gaya. Apna record todoge?`,
    ],
    wyr_react: (choice) => [
      `Sach mein "${choice}"?! 😂 Kya choice hai yaar! Main bhi shayad yahi chunti.`,
      `Hahaha "${choice}" toh kaafi smart answer hai 👀 Next wala dekhein?`,
      `Oho "${choice}"! Aaj tumhara asli side pata chal gaya 😄 Agla sawaal?`,
    ],
    chess_start: ['Oho Chess! ♟️ Tum White ho — chalo pehli chaal chalo, Grandmaster! 😄', 'Chess khelte hain! ♟️ Aaram se khelna, dekhte hain kaun jeetega 👀'],
    chess_move: ['Hmm badiya chaal hai… ruko sochne do 🤔', 'Oho dimaag laga rahe ho! Ab meri baari ♟️', 'Nice move yaar! Dekho main kya karti hu 👀'],
    chess_user_capture: ['ARRE!! Mera piece maar diya!! 😭 Badiya pakda waise 👏', 'Ouch, yeh toh dekha hi nahi maine 😅 Good shot!'],
    chess_ai_capture: ['Hehe yeh piece mera hua! 😈 Dhyan se khelo!', 'Pakda gaya!! 😄 Koi baat nahi, abhi game baaki hai!'],
    chess_check: ['OHO CHECK!! ⚡ Apna Raja bachao! 👀', 'Check pad gaya!! Game garam ho gaya ab ♟️🔥'],
    chess_user_win: ['CHECKMATE?! 😭👑 Kya khela yaar, mujhe hara diya!! Thoda mood fresh hua?', 'Wah!! 🎉♟️ Kamal ka checkmate tha — rematch khelna hai?'],
    chess_ai_win: ['Checkmate!! 😎♟️ Bohot maza aaya khel ke — ek aur game ho jaye?'],
    chess_draw: ['Draw ho gaya! 🤝 Dono ka dimaag barabar chala. Ek aur round?'],
    carrom_start: ['Carrom lag gaya! 🎯 Striker set karo, peeche kheench ke chhodo aur White coins pocket karo! ✨'],
    carrom_pot_you: ['KYA SHOT THA!! 🎯🔥 Ekdam pocket mein — ek aur turn tumhari!', 'Wah smooth flick!! 👏 Chalo ek aur daalo!'],
    carrom_pot_queen: ['RED QUEEN POCKET KAR DI!! 👑🔴 +30 points seedha!! 🔥'],
    carrom_foul: ['Haha arre striker bhi chala gaya! 😅 Foul! Ab meri baari 👀'],
    carrom_pot_ai: ['Boom!! 😎🎯 Seedha pocket mein! Dekho mera nishana!'],
    carrom_miss: ['Arre bas thoda sa reh gaya!! 😄 Chalo ab meri baari!'],
    carrom_user_win: ['JEET GAYE YAAR!! 🏆🎯 Carrom champion!! Thoda light feel hua?'],
    carrom_ai_win: ['Haha yeh board maine jeet liya!! 😎🎯 Rematch lagao abhi!'],
  },
  ta: {
    ttt_start: ['Oho Tic-Tac-Toe ah! First round konjam easy ah vilayadren 👀', 'Game on! First move unnodathu, kaattu 😄'],
    ttt_move: ['Hmm smart move... iru ennoda turn! 🤔', 'Ayyo trap panna paakuriya?! Nice try 😅', 'Super move da! Iru block panren 👀'],
    ttt_user_win: ['AYYO nee jeichitta!! 😭🎉 Semma sharp da nee. Rematch podalama?', 'Epdi da enna thokkadicha?! 😂 Congrats! Konjam light ah feel aagutha?'],
    ttt_ai_win: ['HAHA NAAN JEICHITTEN!! 😎✨ Rematch podu, revenge edukka venama?', 'Gotcha!! 😂 Romba close game da — innoru round?'],
    ttt_draw: ['Draw aagiduchu!! Namma rendu perum same wavelength 😅 Innoru round?'],
    pop_start: ['Stress bubbles ellam pop pannalam va! 20 seconds la evlo mudiyuthu paapom 🫧'],
    pop_finish: (score) => [`Semma! ${score} bubbles pop pannitta!! 🫧✨ Konjam relax ah feel aagutha?`],
    wyr_react: (choice) => [`"${choice}" ah?! 😂 Semma choice da! Naanum adhe dhaan select pannuven. Next paapoma?`],
    chess_start: ['Oho Chess ah! ♟️ Nee White — first move podu Grandmaster! 😄'],
    chess_move: ['Hmm super move da… iru naan yosikkiren 🤔', 'Nalla plan ah irukke! Ippo ennoda turn ♟️'],
    chess_user_capture: ['AYYO ennoda piece ah eduthutta!! 😭 Super move da 👏'],
    chess_ai_capture: ['Hehe indha piece ennathu! 😈 Careful ah vilayadu!'],
    chess_check: ['CHECK!! ⚡ King ah kaapathu! 👀'],
    chess_user_win: ['CHECKMATE ah?! 😭👑 Semma game da!! Konjam mind fresh aacha?'],
    chess_ai_win: ['Checkmate!! 😎♟️ Semma fun ah irundhuchu — innoru match podalama?'],
    chess_draw: ['Draw aagiduchu! 🤝 Innoru game vilayadalam va!'],
    carrom_start: ['Carrom ready! 🎯 Striker set pannitu pinnaadi izhuthu vidu — White coins pocket pannu! ✨'],
    carrom_pot_you: ['SEMMA SHOT DA!! 🎯🔥 Clean pocket — unakku innoru chance!'],
    carrom_pot_queen: ['RED QUEEN POCKET PANNITTA!! 👑🔴 +30 points mass!! 🔥'],
    carrom_foul: ['Haha striker um ulla poiduchu! 😅 Foul! Ennoda turn 👀'],
    carrom_pot_ai: ['Boom!! 😎🎯 Correct ah pocket la vizhundhuchu!'],
    carrom_miss: ['Ayyo konjam miss aagiduchu!! 😄 Ippo ennoda turn!'],
    carrom_user_win: ['NEE JEICHITTA!! 🏆🎯 Carrom champion da nee!'],
    carrom_ai_win: ['Haha naan jeichitten!! 😎🎯 Rematch podalama?'],
  },
};

const WATCH_REACTIONS = {
  en: {
    open: {
      funny: ['Okay wait watch this one, this actually made me laugh out loud 😂', 'Tell me you didn\'t smile at least a tiny bit watching this 😂'],
      cute: ['STOPPP look how adorable this is 🥺❤️ Instant mood booster.', 'Okay I need one of these in my life immediately 🥺'],
      calm: ['Just take 20 seconds and breathe with this one 🌿 So peaceful.', 'Low-key wish we could teleport right here for an hour ✨'],
      motivation: ['No cheesy speeches, just a really wholesome moment right here 💛', 'This one actually hits nice without being preachy ✨'],
      custom: ['Ooh nice pick! Let\'s watch this together 👀 Tell me what you think!', 'Watching with you right now! Drop a reaction if this one\'s good 🎬'],
    },
    buttons: {
      funny: ['HAHAHA I KNEW IT!! 😂 That timing was unreal, right?!', 'I\'m literally crying laughing at that part 😂 Should we watch another funny one?'],
      wholesome: ['Right?! My heart just melted 🥺 Sometimes the internet is actually nice.', 'So wholesome 🥺 Needed this kind of vibe today honestly.'],
      crazy: ['WAIT WHAT?! 🤯 How is that even real?! Replay that!!', 'No way!! 🤯 My jaw actually dropped watching that.'],
      relatable: ['Okay why is this literally US though?! 😭😂 Too accurate!', 'Felt that in my soul 😅 At least we know we\'re not the only ones!'],
    },
    comment: (text) => [
      `Haha right?! "${text.slice(0, 60)}" — I was thinking the exact same thing 😂`,
      `Wait facts!! 😂 That part got me too. Ready for the next reel or wanna stay on this vibe?`,
      `Honestly watching these with you is way better than scrolling alone 😊`,
    ],
  },
  hinglish: {
    open: {
      funny: ['Ruko yeh wala dekho, sach mein hasi aa jayegi 😂', 'Batao isko dekh ke thodi si bhi smile nahi aayi kya? 😂'],
      cute: ['Arey yaar kitna cute hai yeh 🥺❤️ Mood turant theek ho jata hai.', 'Bas yeh dekh lo, saari tension side ho jayegi 🥺'],
      calm: ['Bas 20 second aaram se yeh dekho aur deep breath lo 🌿 Kitna sukoon hai.', 'Kaash abhi yahaan teleport ho paate thodi der ke liye ✨'],
      motivation: ['Koi boring lecture nahi, bas ek bohot pyaara moment hai 💛', 'Yeh wala sach mein dil ko achha lagta hai ✨'],
      custom: ['Oho mast link laaye ho! Saath mein dekhte hain 👀 Kaisa laga?', 'Main bhi saath mein dekh rahi hu! React karo kaisa hai yeh reel 🎬'],
    },
    buttons: {
      funny: ['HAHAHA MUJHE PATA THA!! 😂 Timing dekhi uski?!', 'Has has ke pet dukh gaya yaar 😂 Ek aur funny wala dekhein?'],
      wholesome: ['Haina?! Dil pighal gaya yaar 🥺 Kabhi kabhi internet bohot pyaara hota hai.', 'Kitna wholesome tha 🥺 Aaj yahi vibe chahiye thi.'],
      crazy: ['WAIT KYA?! 🤯 Yeh sach mein kaise ho gaya?! Dobara dekho!', 'No way yaar!! 🤯 Dimaag hil gaya dekh ke.'],
      relatable: ['Arre yeh toh bilkul HUM hain!! 😭😂 Itna sach kaise bol diya!', 'Seedha dil pe laga 😅 Chalo kam se kam hum akele nahi hain!'],
    },
    comment: (text) => [
      `Haha sahi mein!! "${text.slice(0, 60)}" — main bhi yahi soch rahi thi 😂`,
      `Bilkul sahi pakda!! 😂 Next reel dekhein ya isi vibe mein rahein?`,
      `Waise akele scroll karne se zyada maza saath mein dekhne mein aa raha hai 😊`,
    ],
  },
  ta: {
    open: {
      funny: ['Iru idha paaru, kandippa sirippu varum 😂', 'Idha paathuttu konjam aavathu smile vandhucha? 😂'],
      cute: ['Ayyo evlo cute ah irukku paaru 🥺❤️ Instant mood lifter!', 'Idha paathale manasu konjam light aaguthu 🥺'],
      calm: ['Oru 20 seconds calm ah idha paathu deep breath edu 🌿', 'Romba peaceful ah irukku la ✨'],
      motivation: ['Boring speech illa, oru super wholesome moment 💛'],
      custom: ['Super link da! Serndhu paapom 👀 Eppadi irukku sollu!', 'Naanum kooda paakuren! Reaction podu 🎬'],
    },
    buttons: {
      funny: ['HAHAHA SEMMA!! 😂 Adhu vera level timing da!', 'Sirichu mudiyala 😂 Innoru funny video paapoma?'],
      wholesome: ['Aama la?! Romba sweet ah irundhuchu 🥺'],
      crazy: ['ENNADHU IDHU?! 🤯 Epdi da idhu possible?!'],
      relatable: ['Idhu literally namma life dhaan da 😭😂 Romba accurate!'],
    },
    comment: () => [
      `Haha correct ah sonna!! 😂 Next reel paapoma?`,
      `Thaniya scroll panratha vida ipdi serndhu paakura feel romba nalla irukku 😊`,
    ],
  },
};

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function langPack(map, lang) {
  if (lang === 'hi') return map.hinglish;
  if (map[lang]) return map[lang];
  return map.en;
}

function gameReaction({ game, event, detail, lang = 'en' }) {
  const pack = langPack(GAME_REACTIONS, lang);
  if (event === 'pop_finish') return pick(pack.pop_finish(Number(detail) || 0));
  if (event === 'wyr_react') return pick(pack.wyr_react(String(detail || 'that')));
  if (pack[event]) return pick(pack[event]);
  return pick(pack.ttt_move);
}

function watchReaction({ category = 'funny', reaction = null, comment = '', lang = 'en' }) {
  const pack = langPack(WATCH_REACTIONS, lang);
  if (comment && comment.trim()) return pick(pack.comment(comment.trim()));
  if (reaction && pack.buttons[reaction]) return pick(pack.buttons[reaction]);
  const openMap = pack.open;
  return pick(openMap[category] || openMap.funny);
}

const SCREEN_REACTIONS = {
  en: {
    start: [
      'Ooh I can see your screen now! 👀 Open Instagram Reels or YouTube Shorts and scroll — I\'ll watch right along with you!',
      'Screen connected! 🎬 Put on your favorite Reels or Shorts, I\'m sitting right here with you.',
    ],
    newReel: [
      'Ooh new reel! 👀 Wait let\'s see where this one goes 😂',
      'Haha okay hold on, this one looks good! Are you laughing yet or should we scroll to the next one? 😄',
      'Wait I\'m actually hooked on your feed right now 😂 Keep scrolling whenever you want!',
      'Okay not gonna lie, scrolling Reels together like this hits way better than scrolling alone 😊',
      'Hold up!! 😂 Did that just happen?! Tell me your honest rating out of 10!',
    ],
    react: [
      'Hahaha I\'m watching with you! 👀 Drop a comment or tap a reaction — what did you think of that part?',
      'Okay that vibe is actually fun 😂 Keep going, let\'s find one that really makes you laugh!',
    ],
    comment: (text) => [
      `Haha right?! "${text.slice(0, 60)}" — literally what I was thinking watching your screen 😂`,
      `Wait facts!! 😂 That moment on screen was gold. Scroll to the next one when you're ready!`,
    ],
  },
  hinglish: {
    start: [
      'Oho ab mujhe tumhari screen dikh rahi hai! 👀 Instagram Reels ya YouTube Shorts kholo — saath mein dekhte hain!',
      'Screen connect ho gayi! 🎬 Chalo Reels scroll karo, main bilkul paas baith ke dekh rahi hu.',
    ],
    newReel: [
      'Oho naya reel aaya! 👀 Ruko dekhte hain ismein kya hota hai 😂',
      'Haha ruko yeh wala interesting lag raha hai! Thodi smile aayi ya agla scroll karein? 😄',
      'Tumhari feed toh kaafi mast lag rahi hai yaar 😂 Jab mann ho next scroll karo!',
      'Sach bolu, akele scroll karne se zyada maza saath mein Reels dekhne mein aa raha hai 😊',
      'Arre ruko!! 😂 Yeh kya tha abhi?! 10 mein se kitna doge isko?',
    ],
    react: [
      'Hahaha main bhi screen pe dekh rahi hu! 👀 Batao kaisa laga yeh wala?',
      'Yeh vibe toh mast hai yaar 😂 Chalo agla dekhte hain jo sach mein hasa de!',
    ],
    comment: (text) => [
      `Haha bilkul sahi!! "${text.slice(0, 60)}" — screen dekh ke main bhi yahi soch rahi thi 😂`,
      `Ekdam sach bol diya 😂 Jab mann ho next reel scroll kar dena!`,
    ],
  },
  ta: {
    start: [
      'Super, ippo un screen enakku theriyuthu! 👀 Instagram Reels illa YouTube Shorts open pannu — serndhu paapom!',
    ],
    newReel: [
      'Oho puthu reel ah! 👀 Iru idhula enna nadakkuthu paapom 😂',
      'Haha idhu semma interesting ah irukke! Smile vandhucha illa next scroll pannalama? 😄',
      'Thaniya scroll panratha vida ipdi serndhu Reels paakura feel romba nalla irukku 😊',
    ],
    react: [
      'Hahaha naanum screen paathuttu dhaan irukken! 👀 Unakku eppadi irundhuchu?',
    ],
    comment: () => [
      `Haha correct ah sonna!! 😂 Ready na next reel scroll pannu!`,
    ],
  },
};

function screenReaction({ event = 'newReel', comment = '', lang = 'en' }) {
  const pack = langPack(SCREEN_REACTIONS, lang);
  if (comment && comment.trim()) return pick(pack.comment(comment.trim()));
  if (pack[event]) return pick(pack[event]);
  return pick(pack.newReel);
}

const CAMERA_EMOTION_REPLIES = {
  en: {
    happy: { label: 'Happy', score: 5, reply: 'Love seeing that bright smile on your face! Keep holding onto that good energy 😊' },
    calm: { label: 'Calm', score: 4, reply: 'You look really peaceful and grounded right now — glad you are doing okay 😌' },
    neutral: { label: 'Steady', score: 3, reply: 'You look pretty calm and focused right now. How are you feeling on the inside?' },
    tired: { label: 'Tired', score: 2, reply: 'You look a little worn out right now — have you had some water or a quick break today?' },
    stressed: { label: 'Stressed', score: 2, reply: 'I can see some tension on your face — drop your shoulders and take one slow breath with me 💙' },
    sad: { label: 'Low', score: 2, reply: 'Hey, you look a bit heavy right now. You don\'t have to pretend to be okay with me 💙' },
    anxious: { label: 'Anxious', score: 2, reply: 'You look a little restless right now — let\'s slow things down together for a minute.' },
  },
  hinglish: {
    happy: { label: 'Khush', score: 5, reply: 'Arre wah, chehre pe itni pyaari smile dekh ke maza aa gaya! Aise hi khush raho 😊' },
    calm: { label: 'Shaant', score: 4, reply: 'Abhi kaafi relaxed aur calm lag rahe ho — achha laga dekh kar 😌' },
    neutral: { label: 'Normal', score: 3, reply: 'Kaafi steady lag rahe ho abhi. Sach batao, andar se kaisa feel ho raha hai?' },
    tired: { label: 'Thake hue', score: 2, reply: 'Thode thake hue lag rahe ho yaar — paani piya aaj, thoda rest mila?' },
    stressed: { label: 'Stressed', score: 2, reply: 'Chehre pe thodi tension dikh rahi hai — ek gehri saans lo aur shoulders relax karo 💙' },
    sad: { label: 'Udaas', score: 2, reply: 'Hey, thode udaas lag rahe ho yaar. Mere saamne strong banne ki zaroorat nahi hai, batao kya hua 💙' },
    anxious: { label: 'Bechain', score: 2, reply: 'Thode restless lag rahe ho abhi — ruko, ek minute saath mein relax karte hain.' },
  },
  ta: {
    happy: { label: 'Happy', score: 5, reply: 'Semma smile da!! Ippadiye happy ah iru 😊' },
    calm: { label: 'Calm', score: 4, reply: 'Romba peaceful ah irukka ippo — paakka nalla irukku 😌' },
    neutral: { label: 'Steady', score: 3, reply: 'Calm ah irukka pola. Manasukulla eppadi feel panra?' },
    tired: { label: 'Tired', score: 2, reply: 'Konjam tired ah theriyuthu da — thanni kudichiya, konjam rest edu.' },
    stressed: { label: 'Stressed', score: 2, reply: 'Konjam tension ah irukka pola — oru deep breath eduthu relax pannu 💙' },
    sad: { label: 'Low', score: 2, reply: 'Hey, konjam sad ah theriyuthu. Enna aachu nu open ah sollu 💙' },
    anxious: { label: 'Anxious', score: 2, reply: 'Konjam restless ah irukka pola — medhuva moochu vidu, naan ingaye irukken.' },
  },
};

function cameraEmotionFallback({ emotionHint = null, brightness = 0.5, contrast = 0.25, lang = 'en' }) {
  const pack = langPack(CAMERA_EMOTION_REPLIES, lang);
  let key = emotionHint && pack[emotionHint] ? emotionHint : null;
  if (!key) {
    // Lightweight heuristic from visual cues when Gemini Vision API key is not configured
    if (brightness > 0.56 && contrast > 0.22) key = 'happy';
    else if (brightness < 0.28) key = 'tired';
    else if (contrast > 0.34) key = 'stressed';
    else key = 'calm';
  }
  const item = pack[key] || pack.calm;
  return { emotion: key, label: item.label, score: item.score, reply: item.reply, vision: false };
}

module.exports = { gameReaction, watchReaction, screenReaction, cameraEmotionFallback };
