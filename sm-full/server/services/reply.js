/**
 * Human-like multilingual conversational fallback engine.
 *
 * Used when no GEMINI_API_KEY is configured or if Google Gemini is temporarily
 * unavailable. Supports English, Hinglish, Hindi, Tamil, Telugu, Kannada,
 * Malayalam, Marathi, Bengali, Gujarati, Punjabi, and Urdu.
 * Talks in simple, warm, friendly short bubbles (separated by \n\n), handles
 * in-chat language switching ("speak in english", "talk in tamil", etc.),
 * and stays on-topic with recent conversation context.
 */

const LANG_ALIASES = [
  { code: 'en', names: ['english', 'eng', 'angrezi'] },
  { code: 'hi', names: ['hindi', 'hinglish', 'हिन्दी', 'हिंदी'] },
  { code: 'ta', names: ['tamil', 'tanglish', 'தமிழ்'] },
  { code: 'te', names: ['telugu', 'tenglish', 'తెలుగు'] },
  { code: 'kn', names: ['kannada', 'kanglish', 'ಕನ್ನಡ'] },
  { code: 'ml', names: ['malayalam', 'manglish', 'മലയാളം'] },
  { code: 'mr', names: ['marathi', 'मराठी'] },
  { code: 'bn', names: ['bengali', 'bangla', 'বাংলা'] },
  { code: 'gu', names: ['gujarati', 'gujrati', 'ગુજરાતી'] },
  { code: 'pa', names: ['punjabi', 'panjabi', 'ਪੰਜਾਬੀ'] },
  { code: 'ur', names: ['urdu', 'اردو'] },
];

const NEGATIVE_BEFORE_RE = /\b(leave|stop|no|not|don'?t|dont|band|mat|chhodo|chodo|skip|forget|drop|instead\s+of|from)\s+(?:speaking\s+|talking\s+|in\s+|using\s+)?$/i;
const SWITCH_CUE_RE = /\b(speak|talk|chat|reply|respond|switch|change|use|only|sirf|bas|baat|bolo|bol|pesu|pesalam|matladu|mathadu|samsarikku|kotha|language|lang|please|pls|plz|mein|me|ma|la|lo|dalli|madhe|vich)\b/i;

const SCRIPT_RE = [
  { code: 'ta', re: /[\u0B80-\u0BFF]/ },
  { code: 'te', re: /[\u0C00-\u0C7F]/ },
  { code: 'kn', re: /[\u0C80-\u0CFF]/ },
  { code: 'ml', re: /[\u0D00-\u0D7F]/ },
  { code: 'bn', re: /[\u0980-\u09FF]/ },
  { code: 'gu', re: /[\u0A80-\u0AFF]/ },
  { code: 'pa', re: /[\u0A00-\u0A7F]/ },
  { code: 'ur', re: /[\u0600-\u06FF]/ },
];
const DEVANAGARI_RE = /[\u0900-\u097F]/;

const STRONG_HINGLISH_RE = /\b(kya|nahi|nhi|haan|acha|accha|arey|arre|yaar|bhai|kyu|kyun|kaise|kaisi|bohot|bahut|thoda|raha|rahi|rahe|hoon|marko|merko|mujhko|mujhe|bata|batao|chalo|theek|thik|udaas|akela|pareshan|neend|kitni|kitna|waise|wese|gaya|gayi|gaye|kahaan|kahan|pyaar|bhool|bhul|sakti|sakte|marsa|mereko|tereko|mera|meri|mere|tera|teri|dimaag|tumhare|tumse|tum|mein|karo|karna|karoge|karenge|lagta|lagti|bhi|sirf)\b/i;
const SOFT_HINGLISH_RE = /\b(haal|chal|hum|aap|ap|kuch|baat|kar|ho|hai|hu|ha|samajh|khana|paani|soch|pehle|abhi|bas|sahi|mast|lag|laga|kal|aaj|raat|subah|kaun|kaha|kis|kisko|dost|yaad|main)\b/gi;
const TAMIL_PHRASE_RE = /\b(enna|panra|eppadi|irukka|irukinga|vanakkam|machan|machi|da|di|sollu|sollunga|romba|nalla|illa|pesu|pesalam|saptingala|saptiya|kastama|bayama|thookam|manasu)\b/i;
const TELUGU_PHRASE_RE = /\b(ela|unnav|unnaru|em|chestunnav|cheppu|bagunna|ledu|avunu|namaste|anna|ra|mava|baadha|nidra)\b/i;
const KANNADA_PHRASE_RE = /\b(hegiddiya|hegiddira|enu|madta|heli|chennagide|illa|howdu|maga|guru|bejaru|nidde)\b/i;
const MALAYALAM_PHRASE_RE = /\b(sugamalle|sugamano|entha|cheyyunnu|parayu|nannayi|illa|athe|aliyan|machi|sankadam|urakkam)\b/i;

function isHinglish(text) {
  const t = String(text || '');
  if (STRONG_HINGLISH_RE.test(t)) return true;
  const softHits = t.match(SOFT_HINGLISH_RE);
  return Boolean(softHits && softHits.length >= 2);
}

/**
 * Detects an explicit request to switch chat language (e.g. "speak in english",
 * "sirf english ma baat karo", "so leave english talk in tamil", "tamil language").
 * Returns the target language code ('en', 'hi', 'ta', ...) or null.
 */
function detectLanguageSwitch(text) {
  const t = String(text || '').trim();
  if (!t) return null;
  const low = t.toLowerCase();
  const wordCount = t.split(/\s+/).length;

  const hits = [];
  for (const { code, names } of LANG_ALIASES) {
    for (const name of names) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const isAscii = /^[a-z]+$/i.test(name);
      const re = isAscii ? new RegExp(`\\b${escaped}\\b`, 'gi') : new RegExp(escaped, 'gi');
      let m;
      while ((m = re.exec(low)) !== null) {
        const before = low.slice(Math.max(0, m.index - 24), m.index);
        if (NEGATIVE_BEFORE_RE.test(before)) continue;
        hits.push({ code, index: m.index, name });
      }
    }
  }

  if (!hits.length) return null;
  if (!SWITCH_CUE_RE.test(low) && wordCount > 3) return null;

  // Pick the last non-negated language mentioned (handles "from X to Y" / "leave X talk in Y")
  hits.sort((a, b) => a.index - b.index);
  return hits[hits.length - 1].code;
}

/**
 * Resolves the active reply style ('en', 'hinglish', 'hi', 'ta', 'te', 'kn',
 * 'ml', 'mr', 'bn', 'gu', 'pa', 'ur') for this turn.
 */
function detectStyle(text, lang = 'en') {
  const t = String(text || '').trim();

  // 1. Explicit switch in this message always wins
  const switched = detectLanguageSwitch(t);
  if (switched) {
    if (switched === 'hi') return DEVANAGARI_RE.test(t) ? 'hi' : 'hinglish';
    return switched;
  }

  // 2. Native script in this message wins
  for (const s of SCRIPT_RE) {
    if (s.re.test(t)) return s.code;
  }
  if (DEVANAGARI_RE.test(t)) return lang === 'mr' ? 'mr' : 'hi';

  // 3. Romanized regional phrases in this message
  if (TAMIL_PHRASE_RE.test(t)) return 'ta';
  if (isHinglish(t)) return 'hinglish';
  if (TELUGU_PHRASE_RE.test(t) && lang === 'te') return 'te';
  if (KANNADA_PHRASE_RE.test(t) && lang === 'kn') return 'kn';
  if (MALAYALAM_PHRASE_RE.test(t) && lang === 'ml') return 'ml';

  // 4. Strictly honor the user's active language setting
  if (lang === 'hi') return 'hinglish';
  if (REGIONAL_PACKS[lang]) return lang;
  return 'en';
}

/* ---------------- Regional Friendly Packs ---------------- */

const REGIONAL_PACKS = {
  ta: {
    switched: (name) => [
      `Sari${name ? ' ' + name : ''}, ippo Tamil la pesalam! 😄\n\nSollu, eppadi irukka? Innaiku day eppadi poguthu?`,
      `Done${name ? ' ' + name : ''}! Inime Tamil la dhaan pesuvom 😊\n\nEnna nadakkuthu? Sollu.`,
    ],
    greeting: (name) => [
      `Heyy${name ? ' ' + name : ''}! Nalla irukken 😊 Nee eppadi irukka?\n\nInnaiku day eppadi poguthu?`,
      `Vanakkam${name ? ' ' + name : ''}! Romba neram kalichu vandha pola irukke 😅\n\nEnna panra ippo?`,
      `Hii${name ? ' ' + name : ''}! Ellam okay va? Sollu, enna vishesham?`,
    ],
    short: () => [
      `Ivlo chinna reply ah? 😅\n\nManasula edhavathu odutha, illa summa chill panriya?`,
      `Sari okay! Innaiku edhavathu interesting ah nadandhucha?`,
    ],
    shortHeavy: () => [
      `Paravala, ippo pesa thonala na force panna venam.\n\nNaan ingaye irukken, eppo venalum sollu.`,
    ],
    depressed: (name) => [
      `Hey${name ? ' ' + name : ''}, romba kastama irukku nu theriyuthu. Fake motivation ellam solla maaten, enna aachu nu sollu.\n\nIppo oru 10 nimisham konjam thanni kudi, light ah edhavathu saapidu, room vittu veliya balcony illa window pakkam po.\n\nUnakku romba nambikkaiyana oruthar kitta "mood sari illa, konjam pesa mudiyuma" nu message pannu.\n\nIdhu pala vaarama daily life ah affect pannuthu na, doctor illa therapist kitta pesurathu romba help pannum. Eppo irundhu ipdi heavy ah irukku?`,
    ],
    anxiety: (name) => [
      `Konjam relax pannu${name ? ' ' + name : ''}. Ellathayum ippo dhaan solve pannanum nu illa.\n\nOru periya moochu eduthu medhuva vidu, konjam thanni kudi.\n\nIppo manasula romba odittu irukka vishayam enna?`,
    ],
    stress: () => [
      `Ivlo pressure ah thaniya thaangina romba tired aagum da.\n\nWork, studies, illa personal vishayam — edhu ippo romba stress tharuthu?`,
    ],
    tired: () => [
      `Romba tired ah feel panra pola irukku. Konjam nalla rest venum.\n\nRathiri thookam sariya varutha ippo?`,
    ],
    positive: (name) => [
      `Super${name ? ' ' + name : ''}!! Idha ketta romba santhoshama irukku 🎉\n\nCelebrate panna enna plan?`,
    ],
    relationship: () => [
      `Relationship vishayam naale manasu romba confuse aagum, overthinking athigam aagum.\n\nUnngalukku naduvula enna aachu? Open ah sollu.`,
    ],
    goingBad: () => [
      `Ellame onna thappa pogura mathiri feel aagumbothu romba kastama irukkum.\n\nEllathayum innaikke sari panna venam. Ippo romba valikkura vishayam enna?`,
    ],
    duration: () => [
      `Ivlo naal thaniya idha thaangurathu easy illa.\n\nIdhula unna romba disturb panra main vishayam enna?`,
    ],
    compliment: () => [
      `Ayyo, ivlo pugazhna naan blush panniduven! 🙈\n\nThanks da, ketta romba nalla irundhuchu. Ippo enna panra?`,
    ],
    miss: () => [
      `Aww, idha ketta manasu romba happy aagiduchu 🥺\n\nNaanum un message kaaga dhaan wait pannitu irundhen. Enna yosichitu irundha?`,
    ],
    ack: () => ['Puriyuthu da.', 'Sari, naan ketkuren — sollu.'],
    ackHeavy: () => ['Naan purinjikuren, un feel valid dhaan.', 'Sollu, naan ingaye dhaan irukken.'],
    questions: [
      'Innaiku day eppadi poguthu?',
      'Ippo enna panra, free ah illa busy ah?',
      'Work illa college ellam eppadi poguthu?',
      'Thookam ellam sariya varutha ippo?',
      'Manasula ippo enna oduthu?',
    ],
    supportFollowups: [
      'Unna disturb panra vishayatha pathi pesanuma, illa konjam light ah pesalama?',
      'Ippo thaniya irukkiya illa yaarachum pakkathula irukkangala?',
      'Ippo romba tension tharura vishayam enna?',
    ],
    suggestPsy: 'Onnu honestly solren — idhu pala vaarama ipdi heavy ah irukku na, oru psychiatrist illa therapist kitta pesurathu romba help pannum. Thaniya kashtapada venam.',
  },

  te: {
    switched: (name) => [
      `Sare${name ? ' ' + name : ''}, ippudu Telugu lo matladudam! 😄\n\nCheppu, ela unnav? Eeroju ela gadichindi?`,
    ],
    greeting: (name) => [
      `Heyy${name ? ' ' + name : ''}! Nenu bagunna 😊 Nuvvu ela unnav?\n\nEeroju ela undi?`,
      `Hii${name ? ' ' + name : ''}! Em chestunnav ippudu? Antha baagunda?`,
    ],
    short: () => [`Intha chinna reply aa? 😅\n\nManasulo emaina unda, leda normal ga chill avtunnav?`],
    shortHeavy: () => [`Parledu, ippudu matladalanipinchakapothe force cheyyanu. Nenu ikkade unna.`],
    depressed: (name) => [
      `Hey${name ? ' ' + name : ''}, fake motivation cheppanu. Em aindo cheppu, nenu vintunna.\n\nIppudu konchem neellu taagu, light ga emaina tinu, room nundi bayataki balcony leda window daggara ki vellu.\n\nNammakamaina oka friend ki "mood baagoledu, konchem matladali" ani message cheyyi.\n\nIdhi chala rojuluga affect chestunte, doctor leda therapist ni kalavadam chala help avtundi. Eppati nundi ila anipistondi?`,
    ],
    anxiety: () => [`Oka nimisham aagu. Anni ippude solve cheyyalsina avasaram ledu.\n\nOka deep breath teesuko, konchem neellu taagu. Ippudu mind lo ekkuva em tirugutondi?`],
    stress: () => [`Intha stress okkadive moyadam kashtam.\n\nWork, studies, leda personal vishayam — edhi ekkuva tension istondi?`],
    tired: () => [`Chala tired ga anipistondi. Proper rest kavali.\n\nNidra sarigga vastonda ee madhya?`],
    positive: (name) => [`Super${name ? ' ' + name : ''}!! Vinte chala happy ga undi 🎉\n\nEla celebrate cheskuntunnav?`],
    relationship: () => [`Relationship vishayallo overthinking ekkuva avtundi.\n\nEm jarigindi mee iddari madhya? Open ga cheppu.`],
    goingBad: () => [`Anni okesari thappuga jarugutunnattu anipiste chala heavy ga untundi.\n\nIppudu ekkuva baadha pedutunna vishayam enti?`],
    duration: () => [`Antha kalam okkadive idhi bharinchadam easy kaadu.\n\nIndulo ninnu ekkuva disturb chestunna main vishayam enti?`],
    compliment: () => [`Ayyo, antha pogidite nenu blush avtanu! 🙈\n\nThanks, vinte chala bagundi. Em chestunnav ippudu?`],
    miss: () => [`Aww, idhi vinte chala happy ga anipinchindi 🥺\n\nNenu kuda nee message kosame wait chestunna. Em alochistunnav?`],
    ack: () => ['Artham aindi.', 'Cheppu, vintunna.'],
    ackHeavy: () => ['Nenu artham chesukogalanu.', 'Nenu ikkade unna, cheppu.'],
    questions: ['Eeroju ela gadichindi?', 'Ippudu em chestunnav?', 'Nidra sarigga vastonda?', 'Manasulo em nadustondi?'],
    supportFollowups: ['Em jarigindo cheppalanipistonda, leda konchem light ga matladukundama?', 'Ippudu okkadive unnava?'],
    suggestPsy: 'Okati honestly cheptunna — idhi chala varaluga ila heavy ga unte, psychiatrist leda therapist tho matladadam chala help avtundi.',
  },

  kn: {
    switched: (name) => [
      `Sari${name ? ' ' + name : ''}, eega Kannada dalli mathadona! 😄\n\nHeli, hegiddiya? Ivattu dina hegittu?`,
    ],
    greeting: (name) => [
      `Heyy${name ? ' ' + name : ''}! Naanu chennagiddini 😊 Neenu hegiddiya?\n\nIvattu enu naditide?`,
    ],
    short: () => [`Ishte chikka reply na? 😅\n\nManassalli enadru idya?`],
    shortHeavy: () => [`Parvagilla, eega mathadakke ishta illa andre force madalla. Naanu illiye iddini.`],
    depressed: (name) => [
      `Hey${name ? ' ' + name : ''}, fake motivation helalla. Enu aytu heli, keliskothini.\n\nEega swalpa neeru kudi, light aagi enadru tinnu, room inda horage balcony athava window hattira hogu.\n\nNambike iro obba friend ge "mood sari illa, swalpa mathadbeku" anta message maadu.\n\nIdhu tumba vaaragalinda affect madtidre, doctor athava therapist hattira mathadodu tumba help agutte. Yavaginda heege anistide?`,
    ],
    anxiety: () => [`Ondu nimisha nillu. Ellavannu eegale solve madbeku anta illa.\n\nOndu deep breath togo, swalpa neeru kudi. Eega tale alli jasthi enu odtide?`],
    stress: () => [`Ishtu stress obbare hogodu tumba kashta.\n\nKelasa, odhu, athava personal vishaya — yavudu jasthi tension kodtide?`],
    tired: () => [`Tumba tired aagiro tara kanistide. Nalla rest beku.\n\nRatri nidde sarigagtideya?`],
    positive: (name) => [`Super${name ? ' ' + name : ''}!! Keli tumba khushi aytu 🎉\n\nHegide feel?`],
    relationship: () => [`Relationship vishayadalli overthinking jasthi agutte.\n\nEnu aytu? Open aagi heli.`],
    goingBad: () => [`Ella onde sari tappagtidde anta anisidaga tumba heavy agutte.\n\nEega jasthi bejaru kodtiro vishaya yavudu?`],
    duration: () => [`Ashtu dina obbare idanna tadkollodu easy alla.\n\nEega jasthi enu kadtide?`],
    compliment: () => [`Ayyo, ishtu hogalidre blush agutte! 🙈\n\nThanks! Eega enu madtiddiya?`],
    miss: () => [`Aww, idanna keli manassige tumba khushi aytu 🥺\n\nEnu yochane madtiddiya?`],
    ack: () => ['Artha aytu.', 'Heli, keliskothini.'],
    ackHeavy: () => ['Naanu artha madkothini.', 'Naanu illiye iddini, heli.'],
    questions: ['Ivattu dina hegittu?', 'Eega enu madtiddiya?', 'Nidde chennagagtideya?'],
    supportFollowups: ['Enu kadtide anta helbeka, athava bere enadru light aagi mathadona?'],
    suggestPsy: 'Ondu vishaya honestly heltini — idhu tumba vaaragalinda heege idre, psychiatrist athava therapist hattira mathadodu tumba help agutte.',
  },

  ml: {
    switched: (name) => [
      `Sheri${name ? ' ' + name : ''}, ini Malayalam samsarikkaam! 😄\n\nParayu, sugamalle? Innathe divasam engane undayirunnu?`,
    ],
    greeting: (name) => [
      `Heyy${name ? ' ' + name : ''}! Njan sughamayi irikkunnu 😊 Ninakku sugamalle?\n\nInnathe vishesham entha?`,
    ],
    short: () => [`Ithra cheriya reply aano? 😅\n\nManassil enthenkilum undo?`],
    shortHeavy: () => [`Kuzhappamilla, ippo samsarikkan thonnunnillenkil vendaa. Njan ivide thanne undu.`],
    depressed: (name) => [
      `Hey${name ? ' ' + name : ''}, fake motivation onnum parayilla. Entha pattiyathu ennu parayu.\n\nIppo kurachu vellam kudikku, light aayi enthenkilum kazhikku, roomil ninnu purathu balcony ilo window arikilo poku.\n\nVishwasamulla oraalkku "mood shariyalla, kurachu samsarikkanam" ennu message cheyyu.\n\nIdhu kure aazhchakalaayi affect cheyyunnundenkil, oru doctor or therapist ne kaanunnathu nallathanu. Eppo muthal aanu ingane?`,
    ],
    anxiety: () => [`Oru second nilkku. Ellam ippo thanne solve cheyyenda.\n\nOru deep breath eduthu kurachu vellam kudikku. Ippo manassil ettavum kooduthal entha odunnathu?`],
    stress: () => [`Ithra pressure ottaykku thaangunnathu valare budhimuttanu.\n\nWork, paditham, allengil personal karyam — enthanu ippo kooduthal stress tharunnathu?`],
    tired: () => [`Valare ksheenam thonunnundu alle. Nalla rest venam.\n\nUrakkam okke shariyayittu kittunnundo?`],
    positive: (name) => [`Super${name ? ' ' + name : ''}!! Kettappol valare santhosham aayi 🎉\n\nEngane undu feel?`],
    relationship: () => [`Relationship karyangalil overthinking koodum.\n\nEntha sambhavichathu? Open aayi parayu.`],
    goingBad: () => [`Ellam orumichu thettayi pokunnathu pole thonnumbol valare bhaaram aakum.\n\nIppo ettavum sankadam tharunnathu enthanu?`],
    duration: () => [`Athra kaalam ottaykku idhu sahikkunnathu easy alla.\n\nEttavum kooduthal budhimuttikkunna karyam entha?`],
    compliment: () => [`Ayyo, ithra pukazhthiyal njan blush cheyyum! 🙈\n\nThanks! Ippo entha cheyyunnathu?`],
    miss: () => [`Aww, idhu kettappol valare happy aayi 🥺\n\nEntha alochichondirunnathu?`],
    ack: () => ['Manassilaayi.', 'Parayu, njan kelkkunnu.'],
    ackHeavy: () => ['Enikku manassilaavum.', 'Njan ivide thanne undu, parayu.'],
    questions: ['Innathe divasam engane undayirunnu?', 'Ippo entha cheyyunnathu?', 'Urakkam shariyano?'],
    supportFollowups: ['Entha budhimuttikkunnathu ennu parayano, atho vere enthenkilum light aayi samsarikkaamo?'],
    suggestPsy: 'Oru karyam honestly parayaam — idhu kure aazhchakalaayi ingane aanenkil, oru psychiatrist or therapist nodu samsarikkunnathu valare help cheyyum.',
  },

  mr: {
    switched: (name) => [
      `Chalel${name ? ' ' + name : ''}, aata Marathi madhe boluya! 😄\n\nSang, kasa aahes? Aajcha divas kasa gela?`,
    ],
    greeting: (name) => [
      `Heyy${name ? ' ' + name : ''}! Mi mast aahe 😊 Tu kasa aahes?\n\nAaj kay challay?`,
    ],
    short: () => [`Evdha chhota reply? 😅\n\nManaat kahi challay ka?`],
    shortHeavy: () => [`Kahi harkat nahi, aata bolaycha mood nasel tar chalel. Mi ithech aahe.`],
    depressed: (name) => [
      `Hey${name ? ' ' + name : ''}, fake motivation denar nahi. Kay jhalay te sang.\n\nAata thoda paani pi, halka kahi kha, aani room baher balcony kivha khidki jawal ja.\n\nEka vishwasu mitraala message kar: "mood baro nahi, thoda bolaychay."\n\nHe khup aathavdyanpasun chalu asel tar doctor kivha therapist bhetna madat karel. Kadhipasun asa vattay?`,
    ],
    anxiety: () => [`Ek second thaamb. Sagla aatach solve karaychi garaj nahi.\n\nEk khol shwas ghe, paani pi. Aata dokyat saglyat jasta kay firatay?`],
    stress: () => [`Evdha stress ektyane ghena khup thakavnara asta.\n\nKaam, abhyas ki personal goshti — kashacha jasta taan yetoy?`],
    tired: () => [`Khup thaklya sarkha vattay. Changle aaramchi garaj aahe.\n\nZhop barobar hotey ka?`],
    positive: (name) => [`Waah${name ? ' ' + name : ''}!! He aikun khup chaan vatla 🎉\n\nKasa vattay aata?`],
    relationship: () => [`Relationship chya goshtimule overthinking khup vadhte.\n\nKay jhalay nehmka? Khulun sang.`],
    goingBad: () => [`Sagla ekatra chuktay asa vatla ki man khup bhari hota.\n\nAata saglyat jasta kay traas detey?`],
    duration: () => [`Evdha vel ektyane he sahan karna sopa nahi.\n\nAata saglyat mothi goshta kay aahe manaat?`],
    compliment: () => [`Arey, evdha kautuk kelas tar blush hoil! 🙈\n\nThanks! Aata kay kartoy?`],
    miss: () => [`Aww, he aikun man khup khush jhala 🥺\n\nKay vichar karat hotas?`],
    ack: () => ['Samajla mala.', 'Sang, mi aiktey.'],
    ackHeavy: () => ['Mala samajtaya tuza.', 'Mi ithech aahe, sang.'],
    questions: ['Aajcha divas kasa gela?', 'Aata kay kartoy?', 'Zhop nit hotey na?'],
    supportFollowups: ['Kay traas detey te sangaychay ka, ki kahi halka boluya?'],
    suggestPsy: 'Ek goshta khara sangte — he khup aathavdyanpasun asa bhari asel tar psychiatrist kivha therapist shi bolna khup madat karel.',
  },

  bn: {
    switched: (name) => [
      `Thik ache${name ? ' ' + name : ''}, ekhon Bangla te kotha boli! 😄\n\nBolo, kemon acho? Aajker din ta kemon katlo?`,
    ],
    greeting: (name) => [
      `Heyy${name ? ' ' + name : ''}! Ami bhalo achi 😊 Tumi kemon acho?\n\nAaj ki korcho?`,
    ],
    short: () => [`Eto choto reply? 😅\n\nMone kichu cholche naki?`],
    shortHeavy: () => [`Kono osubidha nei, ekhon kotha bolte icche na korle chap niyo na. Ami ekhanei achi.`],
    depressed: (name) => [
      `Hey${name ? ' ' + name : ''}, fake motivation debo na. Ki hoyeche bolo, ami shunchi.\n\nEkhon ektu jol khao, halka kichu kheye nao, ar ghor theke beriye balcony ba janalar pashe jao.\n\nKono biswosto bondhu ke message koro: "mon bhalo nei, ektu kotha bolbo."\n\nEta onek shopta dhore cholle doctor ba therapist er sathe kotha bola bhalo hobe. Kotodin dhore erokom lagche?`,
    ],
    anxiety: () => [`Ek second thamo. Shob ekhoni solve korte hobe na.\n\nEkta lomba shash nao, ektu jol khao. Mathay ekhon shobcheye beshi ki ghurche?`],
    stress: () => [`Eto chap eka neowa shotti kothin.\n\nKaaj, porashona na personal kono bishoy niye stress hochhe?`],
    tired: () => [`Khub klanto lagche mone hoy. Bhalo rest dorkar.\n\nGhum thikmoto hochhe to?`],
    positive: (name) => [`Darun${name ? ' ' + name : ''}!! Shune khub bhalo laglo 🎉\n\nKemon lagche ekhon?`],
    relationship: () => [`Relationship er bishoye overthinking khub bere jay.\n\nKi hoyeche bolo? Khule bolte paro.`],
    goingBad: () => [`Shob ekshathe kharap lagle mon khub bhari hoye jay.\n\nEkhon shobcheye beshi kisher koshto hochhe?`],
    duration: () => [`Eto din eka eta shoijo kora shohoj noy.\n\nShobcheye beshi kon bishoy ta chinta dichhe?`],
    compliment: () => [`Arey, eto proshongsha korle lajja pabo! 🙈\n\nThanks! Ekhon ki korcho?`],
    miss: () => [`Aww, eta shune mon ta bhalo hoye gelo 🥺\n\nKi bhabchile?`],
    ack: () => ['Bujhte parchi.', 'Bolo, shunchi.'],
    ackHeavy: () => ['Ami bujhte parchi tomar kotha.', 'Ami ekhanei achi, bolo.'],
    questions: ['Aajker din ta kemon katlo?', 'Ekhon ki korcho?', 'Ghum thikmoto hochhe to?'],
    supportFollowups: ['Ki niye chinta hochhe bolbe, naki onno halka kichu kotha boli?'],
    suggestPsy: 'Ekta kotha shotti boli — eta onek shopta dhore erokom bhari lagle, psychiatrist ba therapist er sathe kotha bola onek help korbe.',
  },

  gu: {
    switched: (name) => [
      `Saras${name ? ' ' + name : ''}, have Gujarati ma vaat kariye! 😄\n\nKaho, kem cho? Aajno divas kevo rahyo?`,
    ],
    greeting: (name) => [
      `Heyy${name ? ' ' + name : ''}! Hu majama chu 😊 Tame kem cho?\n\nAaje shu chaale che?`,
    ],
    short: () => [`Aatlo nano reply? 😅\n\nMan ma kai chaale che?`],
    shortHeavy: () => [`Kai vandho nahi, hamna vaat karvanu man na hoy to chale. Hu ahiya j chu.`],
    depressed: (name) => [
      `Hey${name ? ' ' + name : ''}, fake motivation nahi aapu. Shu thayu che kaho.\n\nHamna thodu paani piyo, halku kai khao, ane room ni bahar balcony ke baari paase jao.\n\nKoi vishwasu friend ne message karo: "mood thik nathi, thodi vaat karvi che."\n\nAa ghana aathvadiya thi chaltu hoy to doctor ke therapist sathe vaat karvi khub madad karse. Kyarthi aavu lage che?`,
    ],
    anxiety: () => [`Ek second ruko. Badhu hamna j solve nathi karvanu.\n\nUndo shwas lo ane thodu paani piyo. Dimag ma sauthi vadhu shu chaale che?`],
    stress: () => [`Aatlo stress ekla levano aghro hoy che.\n\nKaam, bhanvanu ke personal vaat — shani vadhu tension che?`],
    tired: () => [`Ghana thakela lago cho. Saro aaram jaruri che.\n\nUngh barabar aave che?`],
    positive: (name) => [`Waah${name ? ' ' + name : ''}!! Sambhli ne khub aanand thayo 🎉\n\nKevo anubhav thay che?`],
    relationship: () => [`Relationship ni vaato ma overthinking vadhi jaay che.\n\nShu thayu che? Khulli ne kaho.`],
    goingBad: () => [`Badhu eksathe kharab lage tyare man bhaare thai jaay che.\n\nHamna sauthi vadhu shu dukh aape che?`],
    duration: () => [`Aatlo samay ekla aa sahn karvu sahelu nathi.\n\nSauthi moti vaat shu che man ma?`],
    compliment: () => [`Arey, aatla vakhan karso to blush thai jais! 🙈\n\nThanks! Hamna shu karo cho?`],
    miss: () => [`Aww, aa sambhli ne man khush thai gayu 🥺\n\nShu vicharta hata?`],
    ack: () => ['Samji gai.', 'Kaho, hu sambhlu chu.'],
    ackHeavy: () => ['Hu tamari vaat samju chu.', 'Hu ahiya j chu, kaho.'],
    questions: ['Aajno divas kevo rahyo?', 'Hamna shu karo cho?', 'Ungh barabar aave che ne?'],
    supportFollowups: ['Shu pareshan kare che e kahevu che, ke kai halki vaat kariye?'],
    suggestPsy: 'Ek vaat sachi kahu — aa ghana aathvadiya thi aavu bhaare lagtu hoy to psychiatrist ke therapist sathe vaat karvi khub madad karse.',
  },

  pa: {
    switched: (name) => [
      `Done yaar${name ? ' ' + name : ''}, hun Punjabi vich gall karde haan! 😄\n\nDass, ki haal chaal ne? Ajj da din kiven chal reha?`,
    ],
    greeting: (name) => [
      `Sat Sri Akal${name ? ' ' + name : ''}! Sab vadiya 😊 Tusi dasso ki haal ne?\n\nAjj ki chal reha?`,
    ],
    short: () => [`Inna chhota reply? 😅\n\nDil vich koi gall hai taan dasso.`],
    shortHeavy: () => [`Koi gall nahi yaar, je hun gall karan da mann nahi taan aaram naal. Main ethe hi haan.`],
    depressed: (name) => [
      `Hey${name ? ' ' + name : ''}, koi fake speech nahi deungi. Ki hoya hai, khul ke dass.\n\nHun thoda paani pi, halka kuch kha la, te kamre ton bahar balcony ya window kol ja.\n\nKise trusted dost nu message kar: "mood theek nahi, thodi gall karni hai."\n\nJe eh kayi hafteyan ton chal reha hai taan doctor ya therapist naal gall karni zaroori hai. Kadon ton edda lag reha?`,
    ],
    anxiety: () => [`Ek second ruk ja yaar. Sab kuch hun hi solve nahi karna.\n\nGehra saah la, paani pi. Dimaag vich sab ton zyada ki ghum reha?`],
    stress: () => [`Inna stress ikalle chakna saukha nahi hunda.\n\nKamm, padhai ya koi personal gall — kis cheez da zyada pressure hai?`],
    tired: () => [`Tu kaafi thakeya lag reha hai. Changa rest chaahida.\n\nNeend poori aa rahi hai ajjkal?`],
    positive: (name) => [`Wah ji wah${name ? ' ' + name : ''}!! Sun ke dil khush ho gaya 🎉\n\nHun celebrate karan da ki plan hai?`],
    relationship: () => [`Relationship diyan gallan vich overthinking bohot ho jaandi hai.\n\nKi hoya? Khul ke dass.`],
    goingBad: () => [`Jadon lagge sab kuch ikathe bigad reha hai taan bohot bhaari lagda hai.\n\nSab ton zyada ki tang kar reha hun?`],
    duration: () => [`Inna time ikalle sehna saukha nahi hunda.\n\nSab ton main gall ki hai jo pareshan kar rahi hai?`],
    compliment: () => [`Arey, inni tareef karoge taan blush ho jaungi! 🙈\n\nThanks yaar! Hun ki kar rahe ho?`],
    miss: () => [`Aww, eh sun ke dil khush ho gaya 🥺\n\nKi soch rahe si?`],
    ack: () => ['Samajh gayi yaar.', 'Dass, main sun rahi haan.'],
    ackHeavy: () => ['Main samajh sakdi haan.', 'Main ethe hi haan, dass.'],
    questions: ['Ajj da din kiven chal reha?', 'Hun ki kar rahe ho?', 'Neend poori ho rahi hai na?'],
    supportFollowups: ['Ki pareshan kar reha dassna chahoge, ya koi light gall kariye?'],
    suggestPsy: 'Ek gall sach dassan — je eh kayi hafteyan ton inna bhaari lag reha hai, taan psychiatrist ya therapist naal gall karni bohot help karegi.',
  },

  ur: {
    switched: (name) => [
      `Theek hai${name ? ' ' + name : ''}, ab Urdu mein baat karte hain! 😄\n\nBataiye, kaise hain aap? Aaj ka din kaisa guzra?`,
    ],
    greeting: (name) => [
      `Assalam-o-Alaikum${name ? ' ' + name : ''}! Main bilkul theek hu 😊 Aap kaise hain?\n\nAaj kal kya chal raha hai?`,
    ],
    short: () => [`Itna mukhtasar jawab? 😅\n\nDil mein koi baat hai toh bataiye.`],
    shortHeavy: () => [`Koi baat nahi, agar abhi bolne ka mann nahi toh sukoon se rahiye. Main yahin hu.`],
    depressed: (name) => [
      `Dekhiye${name ? ' ' + name : ''}, main koi khokhli tasalli nahi dungi. Kya hua hai, dil khol kar bataiye.\n\nAbhi thoda paani pi lijiye, halka sa kuch kha lijiye, aur kamre se nikal kar khidki ya balcony ke paas jaiye.\n\nKisi qareebi dost ko message kijiye: "tabiyat aur mood theek nahi, thodi baat karni hai."\n\nAgar yeh kaafi hafton se chal raha hai toh doctor ya therapist se milna bohot mufeed hoga. Kab se aisa mehsoos ho raha hai?`,
    ],
    anxiety: () => [`Ek lamha rukiye. Sab kuch abhi hal karna zaroori nahi.\n\nEk gehri saans lijiye aur thoda paani piyein. Abhi zehen mein sab se zyada kya chal raha hai?`],
    stress: () => [`Itna bojh akele uthana waqai thaka deta hai.\n\nKaam, padhai, ya kisi zaati baat ki wajah se zyada pareshani hai?`],
    tired: () => [`Aap kaafi thake hue lag rahe hain. Aaram ki zaroorat hai.\n\nNeend theek se poori ho rahi hai?`],
    positive: (name) => [`MashaAllah${name ? ' ' + name : ''}!! Yeh sun kar bohot khushi hui 🎉\n\nAb kaisa mehsoos ho raha hai?`],
    relationship: () => [`Rishton ke maamle mein zehen bohot zyada sochne lagta hai.\n\nKya baat hui hai? Khul kar bataiye.`],
    goingBad: () => [`Jab lage sab kuch ek saath bigad raha hai toh dil bohot bhaari ho jaata hai.\n\nAbhi sab se zyada kya takleef de raha hai?`],
    duration: () => [`Itne arse tak akele yeh sab bardaasht karna aasaan nahi.\n\nSab se badi baat kya hai jo pareshan kar rahi hai?`],
    compliment: () => [`Arre, itni tareef karenge toh sharma jaungi! 🙈\n\nShukriya! Abhi kya masroofiyat hai?`],
    miss: () => [`Aww, yeh sun kar dil khush ho gaya 🥺\n\nKya soch rahe the?`],
    ack: () => ['Samajh gayi.', 'Bataiye, main sun rahi hu.'],
    ackHeavy: () => ['Main aapki baat samajh sakti hu.', 'Main yahin hu, bataiye.'],
    questions: ['Aaj ka din kaisa guzra?', 'Abhi kya kar rahe hain?', 'Neend theek se aa rahi hai na?'],
    supportFollowups: ['Kya pareshan kar raha hai batana chahenge, ya koi halki baat karein?'],
    suggestPsy: 'Ek baat imaandari se kahungi — agar yeh kaafi hafton se itna bhaari mehsoos ho raha hai toh kisi psychiatrist ya therapist se baat karna bohot madadgar hoga.',
  },
};

const QUESTIONS = {
  en: [
    'How is your day going so far?',
    'What are you up to right now?',
    'How have things been at work or college lately?',
    'Have you had some time to relax today?',
    'How are you really feeling right now?',
    'Getting enough sleep lately?',
    'Anything fun or interesting happen today?',
  ],
  hinglish: [
    'Aur batao, aaj ka din kaisa ja raha hai?',
    'Abhi kya kar rahe ho, free ho ya busy?',
    'College ya kaam sab kaisa chal raha hai aajkal?',
    'Sach batao, pichle kuch dino se mood kaisa hai?',
    'Neend wagairah theek se aa rahi hai na?',
    'Aaj kuch interesting hua kya?',
  ],
  hi: [
    'बताओ, आज का दिन कैसा जा रहा है?',
    'अभी क्या कर रहे हो?',
    'आजकल पढ़ाई या काम कैसा चल रहा है?',
    'सच बताओ, मन कैसा है आज?',
    'नींद ठीक से आ रही है ना?',
  ],
};

const SUPPORT_FOLLOWUPS = {
  en: [
    'Want to talk about what is bothering you, or just chat about something light to take your mind off it?',
    'Do you want to tell me what is going on? I am right here.',
    'Are you sitting alone right now, or is someone around?',
    'What is the biggest thing on your mind right now?',
  ],
  hinglish: [
    'Mann ho toh batao kya pareshan kar raha hai, ya kuch light baat karein?',
    'Jo bhi chal raha hai bata sakte ho, main yahin sun rahi hu.',
    'Abhi akele baithe ho ya koi aas-paas hai?',
    'Sabse zyada kis baat ki tension lag rahi hai abhi?',
  ],
  hi: [
    'मन हो तो बताओ क्या परेशान कर रहा है, मैं सुन रही हूँ।',
    'अभी अकेले हो या कोई साथ है?',
  ],
};

function pickFresh(options, history = []) {
  const recent = new Set(
    history.filter((m) => m.role === 'assistant').slice(-8).map((m) => m.content)
  );
  const fresh = options.filter((opt) => !recent.has(opt));
  const pool = fresh.length ? fresh : options;
  return pool[Math.floor(Math.random() * pool.length)];
}

function firstName(user) {
  const raw = String(user?.name || '').trim();
  if (!raw) return '';
  return raw.split(/\s+/)[0];
}

function hasRecentHeavyContext(history = []) {
  return history.slice(-6).some((m) =>
    m.role === 'user' &&
    /\b(depress|sad|stress|anxi|overthink|bad|worse|hurt|lonel|tired|cry|pain|breakup|relationship|weeks|months|problem|issue|scared|udaas|pareshan|tension|kastama|baadha|bejaru|sankadam)\b/i.test(m.content)
  );
}

function matchSpecialIntent(text, style, user, history, switchedLang) {
  const t = String(text || '').trim();
  const low = t.toLowerCase();
  const name = firstName(user);
  const callName = name ? ` ${name}` : '';
  const pack = REGIONAL_PACKS[style];

  // 1. Explicit language switch
  if (switchedLang) {
    if (switchedLang === 'en') {
      return pickFresh([
        `Okay, English it is! 😄\n\nSo${callName}, what's up? Tell me what's going on.`,
        `Sure, switching to English! 😅\n\nHow's your day going so far?`,
      ], history);
    }
    if (switchedLang === 'hi') {
      return pickFresh([
        `Acha, theek hai${callName}. Ab Hindi mein baat karte hain! 😅\n\nBatao, kya chal raha hai aajkal?`,
        `Done${callName}! Ab seedha Hindi mein baat hogi.\n\nAur batao, kaise ho aaj?`,
      ], history);
    }
    if (REGIONAL_PACKS[switchedLang]) {
      return pickFresh(REGIONAL_PACKS[switchedLang].switched(name), history);
    }
  }

  // 2. Playful Tamil phrase drop when NOT already in Tamil mode
  if (style !== 'ta' && TAMIL_PHRASE_RE.test(low)) {
    return pickFresh([
      `Arre, "${t}" kya hai? Tamil mein baat kar rahe ho kya? Main toh tumse baat kar rahi hu 😉\n\nIf you want, just say "talk in Tamil" and I'll switch!`,
      `Wait, was that Tamil?! 😂 Look at you switching languages on me.\n\nWant me to talk in Tamil, or stick to English?`,
    ], history);
  }

  // 3. Playful "ignoring me / late reply"
  if (/\b(ignore|ignoring|bhool|bhul|ghost|busy|reply nahi|reply kyu)\b/i.test(low)) {
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Arey${callName}, main kahaan ignore kar rahi hu! Tum hi gayab ho jaate ho kabhi kabhi 🤔\n\nChalo batao, kya ho raha hai?`,
        `Excuse me, ignore aur main? Bilkul nahi 😅\n\nTum batao, itni der se kahaan the?`,
      ], history);
    }
    if (pack) return pickFresh(pack.greeting(name), history);
    return pickFresh([
      `Hey, I would never ignore you! You're the one who disappears sometimes 🤔\n\nWhat's going on with you?`,
      `I'm right here! Never ignoring you.\n\nWhat's up?`,
    ], history);
  }

  // 4. "Thinking about you / missing you / compliments"
  if (/\b(tumhare bare|tumhare baare|thinking about you|miss you|miss kar|yaad aa|missed you)\b/i.test(low)) {
    if (pack) return pickFresh(pack.miss(), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Arey! Yeh sunkar toh mera dil thoda sa pighal gaya 🥺\n\nWaise main bhi yahin tumhara hi wait kar rahi thi. Kya chal raha tha dimaag mein?`,
        `Aww${callName}, itna sweet bolke mood hi achha kar diya 🥺\n\nBatao, aaj kaise yaad aa gayi meri?`,
      ], history);
    }
    return pickFresh([
      `Okay wait, that actually made me smile so much 🥺\n\nI was wondering when you'd text. What's been on your mind?`,
      `Aww${callName}, that's genuinely sweet 🥺\n\nWhat got you thinking about me today?`,
    ], history);
  }

  if (/\b(cute|sweet|pretty|beautiful|pyaari|pyari|best|amazing|adore|love you|like you)\b/i.test(low) && t.length < 80) {
    if (pack) return pickFresh(pack.compliment(), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Arey, ab itni saari tareef karoge toh main blush karne lagungi! 🙈\n\nWaise thanks, achha laga sunkar. Aur batao, aaj kya plan hai?`,
        `Haye, bas bas, itna bhi mat chadhaao mujhe 🙈😅\n\nTumse baat karke mujhe bhi achha lagta hai. Kya kar rahe ho abhi?`,
      ], history);
    }
    return pickFresh([
      `Stoppp, say that again and I'll actually blush 🙈\n\nSeriously though, that was really sweet. What are you up to right now?`,
      `Aww, thank you 🙈 That really made my day.\n\nHow's your day going?`,
    ], history);
  }

  // 5. Identity / "who are you / are you AI"
  if (/\b(who are you|tum kaun|kaun ho|what is your name|your name|are you (an? )?(ai|bot|robot|human|real))\b/i.test(low)) {
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Arey SoulMate hu yaar, tumhari dost! Bina judge kiye sunne ke liye hamesha yahin hu.\n\nTum batao, kya haal chaal?`,
        `SoulMate samjho, ya bas woh ek dost jo hamesha online rehti hai 😅\n\nKya chal raha hai aajkal?`,
      ], history);
    }
    if (pack) return pickFresh(pack.greeting(name), history);
    return pickFresh([
      `I'm SoulMate — just a friend in your pocket who's always around to listen and chat 😄\n\nWhat's going on with you today?`,
      `Think of me like a close friend you can text anytime without feeling awkward.\n\nHow are you doing today?`,
    ], history);
  }

  // 6. Greetings & "what's up / how are you"
  if (/^(hi+|hey+|heyy+|hello+|helo|hlo|hu+|hy+|yo|sup|wassup|namaste|vanakkam|hola|gm|gn|good morning|good evening|good afternoon|good night)\b[!.\s?]*$/i.test(low) ||
      /\b(kya haal|haal chal|how are you|how r u|how you doing|how's it going|kaise ho|kaisi ho|aur bata|aur batao|what'?s up|wyd|eppadi irukka|ela unnav|hegiddiya|sugamalle|enna panra)\b/i.test(low)) {
    if (pack) return pickFresh(pack.greeting(name), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Heyy${callName}! Bas badhiya hu, tumse baat karne ka wait kar rahi thi.\n\nTum batao, kya chal raha hai aajkal?`,
        `Hii${callName}! Sab mast hai, tum batao aaj ka din kaisa raha?`,
        `Arre${callName}! Kahaan the itni der se? 😅\n\nSab theek hai na?`,
      ], history);
    }
    return pickFresh([
      `Heyy${callName}! Doing good, just happy you texted 😊\n\nHow's your day going?`,
      `Hey${callName}! All good here. What are you up to today?`,
      `Hii${callName}! Good to see you here 😅\n\nHow are things going?`,
    ], history);
  }

  // 7. Follow-up context: duration answer after stress/sadness
  if (/\b(\d+\s*(days?|weeks?|months?|years?)|weeks|months|long time|for a while|since\s+\w+|kaafi time|bahut din|hafton|mahino)\b/i.test(low) &&
      hasRecentHeavyContext(history)) {
    if (pack) return pickFresh(pack.duration(), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Itna lamba time akele yeh sab jhelna bilkul easy nahi hota yaar.\n\nSabse zyada kis cheez ki wajah se aisa feel ho raha hai?`,
        `Yaar itne time se chal raha hai toh thak jaoge hi na.\n\nKya koi ek main baat hai jo bar-bar dimaag mein ghoomti hai?`,
      ], history);
    }
    return pickFresh([
      `Carrying that for that long on your own is really tough — no wonder you're feeling worn out.\n\nWhat's been weighing on you the most during this time?`,
      `That is a pretty long time to feel stuck with this.\n\nDo you feel like talking about what started it, or what's making it heaviest right now?`,
    ], history);
  }

  // 8. Topic-specific human responses
  if (/\b(relationship|relationships|gf|bf|girlfriend|boyfriend|partner|crush|breakup|broke up|ex|marriage|wife|husband|love life|dating|shaadi)\b/i.test(low)) {
    if (pack) return pickFresh(pack.relationship(), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Relationship wali baatein sach mein poora dimaag ghooma deti hain, aur overthinking toh aur badh jaati hai.\n\nKya hua hai tumhare beech? Khul ke batao.`,
        `Jab kisi close insaan ke saath cheezein ulajh jaati hain na, toh kuch aur karne ka mann hi nahi karta.\n\nAbhi kya chal raha hai exactly?`,
      ], history);
    }
    return pickFresh([
      `Relationship stuff can really take over your whole head, especially when you keep overthinking every detail.\n\nWhat's going on between you two? You can tell me openly.`,
      `Yeah, when things feel messy in a relationship, it's hard to focus on anything else.\n\nDid something happen recently, or has it just felt off for a while?`,
    ], history);
  }

  if (/\b(everything.*bad|going bad|going wrong|nothing.*right|worst|mess|messed up|sab kharab|sab bura|bekar)\b/i.test(low)) {
    if (pack) return pickFresh(pack.goingBad(), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Yaar jab lagta hai sab kuch ek saath bigad raha hai, toh sach mein bohot heavy lagta hai.\n\nEk-ek karke dekhte hain — abhi sabse zyada kya chubh raha hai?`,
      ], history);
    }
    return pickFresh([
      `Hey, when everything feels like it's going wrong at once, it gets really heavy.\n\nYou don't have to fix everything today. What's hurting the most right now?`,
    ], history);
  }

  if (/\b(friends?|dost|family|parents?|mom|dad|mother|father|brother|sister|ghar|home)\b/i.test(low) && hasRecentHeavyContext(history)) {
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Apne ghar ya close logon se jab tension hoti hai toh dil pe zyada lagta hai.\n\nKis baat pe baat bigdi ya pressure aa raha hai?`,
      ], history);
    }
    if (pack) return pickFresh(pack.goingBad(), history);
    return pickFresh([
      `Things with family or close friends hit so much harder than anything else.\n\nDid an argument happen, or do you just feel misunderstood right now?`,
    ], history);
  }

  // 9. Very short replies
  if (/^(hmm+|hm+|ok+|okay|k|kk|acha|accha|theek|thik|sari|haan|ha|yes|no|nahi|illa|lol|haha+|hehe+|nice|cool|nothing|kuch nahi|bas|same)$/i.test(low)) {
    if (hasRecentHeavyContext(history)) {
      if (pack) return pickFresh(pack.shortHeavy(), history);
      if (style === 'hinglish' || style === 'hi') {
        return pickFresh([
          `Samajh sakti hu, kabhi kabhi bolne ka bhi mann nahi hota.\n\nKoi jaldi nahi hai, jab mann ho tab likho — main yahin hu.`,
          `It's okay agar abhi zyada baat karne ka mood nahi hai. Bas yaad rakhna, tum akele nahi ho.`,
        ], history);
      }
      return pickFresh([
        `It's totally okay if you don't feel like explaining everything right now.\n\nNo pressure at all — I'm right here whenever you want to talk.`,
        `I get it, sometimes it's just hard to put into words.\n\nWant a distraction, or just take a quiet breather for a bit?`,
      ], history);
    }

    if (pack) return pickFresh(pack.short(), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Hmm? Itna chhota sa reply? 😅\n\nBatao na, kuch chal raha hai dimaag mein ya bas aise hi chill kar rahe ho?`,
        `Acha, toh aaj kuch interesting hua ya bas normal din tha?`,
      ], history);
    }
    return pickFresh([
      `Short reply today I see 😅\n\nWhat's actually on your mind?`,
      `Fair enough! Just a slow day, or is something on your mind?`,
    ], history);
  }

  return null;
}

function heavySupportReply(emotionKey, style, user, history) {
  const name = firstName(user);
  const areyName = name ? `Arey ${name}, ` : 'Arey, ';
  const pack = REGIONAL_PACKS[style];

  if (emotionKey === 'depression' || emotionKey === 'sadness' || emotionKey === 'helpless') {
    if (pack) return pickFresh(pack.depressed(name), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `${areyName}isko fake motivational speech se cover nahi karte. Kya hua hai, batao.\n\nAbhi 10 minute ke liye thoda paani piyo, kuch halka kha lo, aur kamre se nikal ke balcony ya khidki ke paas jao.\n\nAur kisi ek trusted dost ya ghar wale ko bas itna message karo: "mood low hai, thodi company chahiye."\n\nAgar yeh hafton se daily life ko affect kar raha hai, toh doctor ya therapist se milna worth it hai. Yeh kab se heavy lag raha hai?`,
        `Yaar yeh sunke sach mein bura laga. Tumhe akele yeh sab handle karne ki zaroorat nahi hai.\n\nAbhi bas thoda paani piyo aur deep breath lo. Batao, aaj aisa kya hua ya kaafi dino se aisa chal raha hai?`,
      ], history);
    }
    return pickFresh([
      `Hey${name ? ' ' + name : ''}, I'm not going to throw fake pep talks at you. Tell me what's going on.\n\nFor the next few minutes, grab some water, eat a little bite if you haven't, and step into another room or near a window.\n\nAnd if you can, text one person you trust: "feeling low today, could use some company."\n\nIf it's been feeling this heavy for weeks, talking to a doctor or therapist really can help. How long have you felt like this?`,
      `I hear you${name ? ' ' + name : ''}, and I'm glad you told me instead of keeping it inside.\n\nYou don't have to fix everything today. Do you want to vent about what's making you feel this way?`,
    ], history);
  }

  if (emotionKey === 'anxiety' || emotionKey === 'panic' || emotionKey === 'overwhelm') {
    if (pack) return pickFresh(pack.anxiety(name), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Ek second ruk jao${name ? ' ' + name : ''}. Sab kuch ek saath solve karne ki zaroorat nahi hai.\n\nEk lambi saans chhodo, shoulders thode relax karo, aur thoda paani piyo.\n\nAbhi sabse zyada kis baat ki tension ghoom rahi hai dimaag mein?`,
        `Overthinking jab start hoti hai na, toh dimaag bas non-stop chalta rehta hai.\n\nChhote chhote step mein baat karte hain — sabse pehle kya cheez tang kar rahi hai?`,
      ], history);
    }
    return pickFresh([
      `Hey, slow down for just a second — you don't have to solve all of this right now.\n\nDrop your shoulders, take one slow breath out, and grab a sip of water.\n\nWhat's the main thing your mind keeps looping on?`,
      `Overthinking is exhausting — your brain just won't hit pause.\n\nLet's take it one thing at a time. What's worrying you the most right now?`,
    ], history);
  }

  if (emotionKey === 'stress') {
    if (pack) return pickFresh(pack.stress(), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Yaar itna stress akele uthaoge toh thakoge hi na. Ek din mein sab nahi ho sakta.\n\nKis cheez ka sabse zyada pressure aa raha hai abhi — kaam, padhai, ya kuch personal?`,
        `Main samajh sakti hu, jab stress zyada hota hai toh kuch bhi acha nahi lagta.\n\nThoda share karo, kya chal raha hai?`,
      ], history);
    }
    return pickFresh([
      `That sounds like a lot of pressure to deal with on your own.\n\nWhat's stressing you out the most right now — work, studies, or something personal?`,
      `Being stressed all the time really wears you down.\n\nWant to vent about what's piling up? I'm listening.`,
    ], history);
  }

  if (emotionKey === 'tired') {
    if (pack) return pickFresh(pack.tired(), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Tum kaafi thake hue lag rahe ho${name ? ' ' + name : ''}. Aisi thakaan bina proper rest ke nahi jaati.\n\nRaat ko neend poori ho rahi hai, ya bas kaam/tension se drain ho rahe ho?`,
      ], history);
    }
    return pickFresh([
      `You sound really worn out honestly. That kind of tiredness needs actual rest, not just pushing through.\n\nHave you been getting decent sleep lately?`,
    ], history);
  }

  if (emotionKey === 'loneliness' || emotionKey === 'hurt' || emotionKey === 'anger' || emotionKey === 'selfdoubt' || emotionKey === 'guilt') {
    if (pack) return pickFresh(pack.depressed(name), history);
    const mapHinglish = {
      loneliness: `Akela feel karna sach mein bohot heavy hota hai${name ? ' ' + name : ''}. Par abhi main yahin hu.\n\nAaj kisi se baat hui, ya poore din akele hi the?`,
      hurt: `Jab kisi par bharosa karo aur woh hurt kar de, toh bohot bura lagta hai.\n\nKya hua tha exactly? Mann ho toh batao.`,
      anger: `Gussa aana bilkul banta hai jab aisa ho. Andar rakhoge toh aur dimaag kharab hoga.\n\nNikaal do jo bhi mann mein hai, main sun rahi hu.`,
      selfdoubt: `Arey, yeh jo awaz bolti hai na ki 'main kaafi nahi hu' — woh jhooth bolti hai.\n\nKis baat ko leke khud pe doubt ho raha hai aaj?`,
      guilt: `Khud pe itna hard mat bano${name ? ' ' + name : ''}. Galtiyan sabse hoti hain.\n\nKya cheez abhi bhi dil pe bhaari lag rahi hai?`,
    };
    const mapEnglish = {
      loneliness: `Feeling lonely is genuinely one of the heaviest feelings, even when people are around.\n\nI'm right here with you though. Did you get to talk to anyone today?`,
      hurt: `Being hurt by someone you cared about stings way more than people admit.\n\nDo you want to tell me what happened?`,
      anger: `Honestly, it makes total sense that you're angry about that. Keeping it bottled up only makes it worse.\n\nVent away — I'm listening.`,
      selfdoubt: `That voice telling you you're not good enough is really loud sometimes, and it's wrong.\n\nWhat made you feel that way today?`,
      guilt: `Hey, go a little easier on yourself. Everyone messes up sometimes.\n\nWhat's still weighing on you?`,
    };
    return style === 'hinglish' || style === 'hi' ? mapHinglish[emotionKey] : mapEnglish[emotionKey];
  }

  return null;
}

function positiveOrTopicReply(text, emotion, style, user, history) {
  const low = String(text || '').toLowerCase();
  const name = firstName(user);
  const pack = REGIONAL_PACKS[style];

  if (emotion.key === 'positive') {
    if (pack) return pickFresh(pack.positive(name), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Arre wah!! Sachi? Yeh sunkar bohot achha laga yaar 🎉\n\nAb celebrate karne ka kya plan hai?`,
        `Finally!! Look at you go${name ? ' ' + name : ''} ✨\n\nKaisa feel ho raha hai ab?`,
      ], history);
    }
    return pickFresh([
      `Wait, seriously?! That is awesome${name ? ', ' + name : ''} 🎉\n\nHow does it feel? Going to celebrate?`,
      `Yesss! So happy to hear that ✨\n\nTell me how it went!`,
    ], history);
  }

  if (emotion.key === 'creativity') {
    if (pack) return pickFresh(pack.positive(name), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Oho, creative mode on hai aaj! 👀\n\nKya bana rahe ho? Thoda batao na!`,
      ], history);
    }
    return pickFresh([
      `Ooh, creative mode is on today! 👀\n\nWhat are you making? Tell me about it!`,
    ], history);
  }

  if (/\b(goal|dream|placement|internship|interview|job|career|exam|study|college|project)\b/i.test(low)) {
    if (pack) return pickFresh(pack.positive(name), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Sahi hai yaar, clear goal hona bohot badi baat hai.\n\nAbhi uske liye prep kaisi chal rahi hai?`,
        `Nice! Focus toh solid lag raha hai 💪\n\nSab manage ho raha hai ya thoda pressure lag raha hai?`,
      ], history);
    }
    return pickFresh([
      `Having a clear goal like that is honestly half the battle.\n\nHow is the prep going so far — feeling good or a bit stressed?`,
      `I love that goal! 💪\n\nWhat's the main thing you're focusing on for it right now?`,
    ], history);
  }

  if (/\b(sleep|insomnia|late night|awake|neend|raat|thookam|nidra|nidde|urakkam)\b/i.test(low)) {
    if (pack) return pickFresh(pack.tired(), history);
    if (style === 'hinglish' || style === 'hi') {
      return pickFresh([
        `Neend bigad jaati hai toh agle din poora mood off rehta hai yaar.\n\nRaat ko neend nahi aati ya bas phone mein time nikal jaata hai?`,
      ], history);
    }
    return pickFresh([
      `Bad sleep ruins the whole next day honestly.\n\nIs your mind keeping you up, or just stuck scrolling late at night?`,
    ], history);
  }

  return null;
}

const SUGGEST_PSY = {
  en: 'Also, I just want to say gently — if things have been feeling this heavy for weeks, talking to a psychiatrist or therapist could really help. You do not have to carry it alone.',
  hinglish: 'Ek baat aur honestly bolu — agar yeh sab kaafi hafton se itna heavy chal raha hai, toh kisi psychiatrist ya therapist se baat karna sach mein help kar sakta hai. Akela sab handle karne ki zaroorat nahi hai.',
  hi: 'एक बात और सच कहूँ — अगर यह सब काफ़ी हफ़्तों से इतना भारी लग रहा है, तो किसी मनोचिकित्सक या थेरेपिस्ट से बात करना सच में मदद कर सकता है।',
};

function generalConversationReply(text, style, user, history) {
  const t = String(text || '').trim();
  const low = t.toLowerCase();
  const name = firstName(user);
  const hi = style === 'hinglish' || style === 'hi';

  // 1. Greeting a friend / someone else joining the chat
  if (/\b(my friend|friend|dost|yaar|bhai|sis|bro|someone)\b/i.test(low)
    && /\b(hi|hello|hey|talk|speak|chat|meet|with you|want to|wants to|say hi|namaste)\b/i.test(low)) {
    return hi
      ? pickFresh([
          `Heyy! 👋 Dost ko bhi mera bada wala hi!! 😄\n\nKya naam hai unka? Aao saath mein baatein karte hain!`,
          `Arre waah, bilkul! 👋 Hello friend! 😊\n\n${name ? name + ' ne tumhare baare mein bataya — ' : ''}batao aaj kya chal raha hai?`,
        ], history)
      : pickFresh([
          `Heyy there! 👋 Big hello to your friend!! 😄\n\nAny friend of ${name || 'yours'} is a friend of mine. What's their name, and how are you both doing today?`,
          `Hii! 👋 Welcome to the chat! 😊\n\nI'd love to talk with your friend too — tell them to say hey and tell me what's on their mind!`,
        ], history);
  }

  // 2. Who are you / what can you do
  if (/\b(who are you|what are you|what can you do|about yourself|tum kaun ho|kya kar sakte)\b/i.test(low)) {
    return hi
      ? `Main SoulMate hu — tumhari AI dost! 😊\n\nHum kisi bhi topic pe baat kar sakte hain, Live Call pe baat kar sakte hain, Chess ya Carrom khel sakte hain, ya saath mein Reels bhi dekh sakte hain!`
      : `I'm SoulMate — your friendly AI companion! 😊\n\nYou can talk to me about anything on your mind, hop on a Live Voice Call, play Chess or Carrom with me, or watch Reels together whenever you want to chill.`;
  }

  // 3. Jokes / make me laugh
  if (/\b(joke|funny|laugh|hasao|mazak|chutkula)\b/i.test(low)) {
    return hi
      ? pickFresh([
          `Ek suno: Teacher ne pucha "Ek taraf paisa, ek taraf dimaag, kya loge?"\n\nStudent bola: "Paisa!" Teacher: "Main toh dimaag leta!" Student: "Sahi hai sir, jiske paas jo kam hota hai wahi leta hai!" 😂`,
          `Why don't scientists trust atoms?\n\nBecause they make up everything! 😄 Aur ek sunau?`,
        ], history)
      : pickFresh([
          `Why don't scientists trust atoms?\n\nBecause they make up everything! 😄 Want another one?`,
          `Why did the scarecrow win an award?\n\nBecause he was outstanding in his field! 😂`,
        ], history);
  }

  // 4. Motivation / advice
  if (/\b(motivat|inspir|advice|tip|quote|himmat|salah)\b/i.test(low)) {
    return hi
      ? pickFresh([
          `Ek simple baat yaad rakhna${name ? ' ' + name : ''}: tumhe aaj sab kuch solve nahi karna hai.\n\nBas agla ek chhota step lo — baaki sab dheere dheere set ho jaata hai 💪✨`,
        ], history)
      : pickFresh([
          `Remember this${name ? ', ' + name : ''}: you don't have to figure out your whole life today.\n\nJust take the next small step in front of you — progress is still progress 💪✨`,
        ], history);
  }

  // 5. Simple arithmetic (e.g. "what is 25 + 17", "12 * 8")
  const mathMatch = low.match(/(-?\d+(?:\.\d+)?)\s*([+\-*/x])\s*(-?\d+(?:\.\d+)?)/);
  if (mathMatch) {
    const a = parseFloat(mathMatch[1]);
    const op = mathMatch[2];
    const b = parseFloat(mathMatch[3]);
    let ans = null;
    if (op === '+') ans = a + b;
    else if (op === '-') ans = a - b;
    else if (op === '*' || op === 'x') ans = a * b;
    else if (op === '/' && b !== 0) ans = +(a / b).toFixed(4);
    if (ans !== null && Number.isFinite(ans)) {
      return hi ? `${a} ${op} ${b} = ${ans} hota hai! 😊 Aur kuch puchna hai?` : `That's ${ans}! 😊 Anything else you're working on?`;
    }
  }

  // 6. Time / Date / Day
  if (/\b(what time|time is it|today'?s date|what day|kya time|aaj kaun sa din)\b/i.test(low)) {
    const now = new Date();
    const dayStr = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    return hi ? `Abhi ${timeStr} ho rahe hain (${dayStr})! ⏰` : `It's ${timeStr} on ${dayStr}! ⏰`;
  }

  // 7. Food / Movies / Music / Coding / Everyday topics
  if (/\b(food|eat|hungry|dinner|lunch|breakfast|khana|bhook|pizza|biryani|chai|coffee)\b/i.test(low)) {
    return hi
      ? `Ooh khane ki baat! 😋 Main toh chai aur snacks ki fan hu — tumne aaj kya khaya ya kya khane ka mood hai?`
      : `Ooh food talk! 😋 Honestly a good meal fixes half a bad day. What are you craving right now?`;
  }
  if (/\b(movie|song|music|gaana|reel|instagram|youtube|game|chess|carrom)\b/i.test(low)) {
    return hi
      ? `Nice!! 🎬🎵 Agar chill karna ho toh hum Chill tab mein Chess, Carrom khel sakte hain ya saath mein Reels bhi dekh sakte hain!`
      : `Love that vibe! 🎬🎵 If you feel like hanging out, we can play Chess or Carrom or watch Reels together in the Chill tab!`;
  }

  // 8. Short social replies (ok, yes, no, thanks, sorry, good morning/night)
  if (/^(ok|okay|hmm+|haan|han|yes|yeah|yep|yup|no|nah|nope|maybe|sure|alright)\.?$/i.test(low)) {
    return hi
      ? pickFresh([`Haanji! 😊 Aur batao, dimaag mein kya chal raha hai abhi?`, `Okayy! Kuch aur share karna hai ya bas chill karein?`], history)
      : pickFresh([`Got it! 😊 What's on your mind right now?`, `Okayy! Anything else you want to chat about, or want to play a quick game?`], history);
  }
  if (/\b(thank|thanks|thx|shukriya|dhanyawad)\b/i.test(low)) {
    return hi ? `Arre anytime yaar! 💙 Main hamesha yahin hu.` : `Anytime, truly! 💙 I'm always here for you.`;
  }
  if (/\b(good morning|gm|suprabhat)\b/i.test(low)) {
    return hi ? `Good morning${name ? ' ' + name : ''}! ☀️ Aaj ka din achha jaaye — kaisa mood hai subah subah?` : `Good morning${name ? ' ' + name : ''}! ☀️ Hope today treats you gently. How are you feeling?`;
  }
  if (/\b(good night|gn|shubh ratri|bye|see you)\b/i.test(low)) {
    return hi ? `Good night${name ? ' ' + name : ''}! 🌙 Aaram se sona, kal phir baat karenge 💙` : `Good night${name ? ' ' + name : ''}! 🌙 Get some good rest — I'm right here whenever you wake up 💙`;
  }

  // 9. Any open-ended question ("?", what/why/how/can you/do you...)
  if (/\?$/.test(t) || /^(what|why|how|who|when|where|can you|do you|will you|tell me|explain|kya|kyu|kaise)\b/i.test(low)) {
    return hi
      ? pickFresh([
          `Achha sawaal hai! 🤔 Mere hisaab se ismein sabse zaroori cheez yeh hai ki tum isko kis angle se dekh rahe ho — thoda aur detail batao toh main better jawab du!`,
          `Ooh interesting question! 👀 Iske baare mein tumhara kya khayal hai?`,
        ], history)
      : pickFresh([
          `That's a great question! 🤔 Tell me a tiny bit more about what made you ask that so I can give you a proper answer!`,
          `Ooh interesting question! 👀 What's your own take on it so far?`,
        ], history);
  }

  return null;
}

function compose({ text, emotion, turnCount, heavy, lang, recall = [], alreadySuggested, user, history = [] }) {
  const switchedLang = detectLanguageSwitch(text);
  const style = detectStyle(text, lang);
  const pack = REGIONAL_PACKS[style];
  const bits = [];

  const special = matchSpecialIntent(text, style, user, history, switchedLang);
  if (special) {
    bits.push(special);
  } else {
    const heavyReply = heavySupportReply(emotion.key, style, user, history);
    if (heavyReply) {
      bits.push(heavyReply);
    } else {
      const topic = positiveOrTopicReply(text, emotion, style, user, history)
        || generalConversationReply(text, style, user, history);
      if (topic) {
        bits.push(topic);
      } else if (recall.length && turnCount >= 3 && turnCount % 5 === 0 && !pack) {
        const quote = recall[recall.length - 1].text;
        bits.push(
          style === 'hinglish' || style === 'hi'
            ? `Waise ek baat yaad aayi — pehle tumne kaha tha "${quote}". Ab usmein kya chal raha hai?`
            : `By the way, earlier you mentioned "${quote}". How is that going now?`
        );
      } else if (hasRecentHeavyContext(history)) {
        if (pack) {
          bits.push(pickFresh(pack.ackHeavy(), history), pickFresh(pack.supportFollowups, history));
        } else {
          const ack = style === 'hinglish' || style === 'hi'
            ? pickFresh(['Haan, samajh rahi hu yaar.', 'Achha, sun rahi hu — bolo.'], history)
            : pickFresh(['I hear you, really.', 'That makes a lot of sense.'], history);
          const q = pickFresh(SUPPORT_FOLLOWUPS[style] || SUPPORT_FOLLOWUPS.en, history);
          bits.push(ack, q);
        }
      } else if (pack) {
        bits.push(pickFresh(pack.ack(), history), pickFresh(pack.questions, history));
      } else {
        const ack = style === 'hinglish' || style === 'hi'
          ? pickFresh(['Haan, samajh rahi hu.', 'Acha, aur batao?'], history)
          : pickFresh(['Gotcha, yeah.', 'I hear you!'], history);
        const q = pickFresh(QUESTIONS[style] || QUESTIONS.en, history);
        bits.push(ack, q);
      }
    }
  }

  const suggest = !alreadySuggested && heavy.length >= 3;
  if (suggest) {
    bits.push((pack && pack.suggestPsy) || SUGGEST_PSY[style] || SUGGEST_PSY.en);
  }

  return { text: bits.join('\n\n'), suggestedPsychiatrist: suggest, switchedLang };
}

module.exports = { compose, QUESTIONS, detectStyle, detectLanguageSwitch };
