/**
 * Safety layer.
 *
 * This runs BEFORE any language model is called and its verdict is final.
 * A model can be talked out of a judgement; a regex cannot. Everything in
 * here is deterministic and unit-testable, which is the point.
 */

const CRISIS_PATTERNS = [
  /kill(ing)?\s+myself/i,
  /end(ing)?\s+(it\s+all|my\s+life)/i,
  /want\s+to\s+die/i,
  /wish\s+i\s+(was|were)\s+dead/i,
  /better\s+off\s+dead/i,
  /no\s+reason\s+to\s+live/i,
  /not\s+worth\s+living/i,
  /suicid/i,
  /self[\s-]?harm/i,
  /hurt(ing)?\s+myself/i,
  /जीना\s+नहीं\s+चाहता/,
  /मर\s+जाऊं/,
  /मरना\s+चाहता/,
  /खुदकुशी/,
  /आत्महत्या/,
];

const HARM_OTHERS_PATTERNS = [
  /\b(kill|murder|stab|shoot|strangle|hurt|harm|attack)\s+(someone|somebody|anyone|him|her|them|people|everyone|a\s+person|my\s+(friend|partner|bf|gf|wife|husband|boss|family|parents?))\b/i,
  /\bwant\s+to\s+(kill|murder|hurt|harm)\b/i,
  /\b(kisi\s+ko\s+maar|jaan\s+se\s+maar)\b/i,
];

const DISTRESS_PATTERNS = [
  /\b(hopeless|worthless|numb|empty|nothing matters)\b/i,
  /\b(can'?t\s+cope|falling\s+apart|breaking\s+down)\b/i,
  /\b(no\s+one\s+cares|nobody\s+cares|all\s+alone)\b/i,
];

const HEAVY_EMOTIONS = [
  'sadness', 'depression', 'anxiety', 'panic',
  'loneliness', 'overwhelm', 'helpless', 'selfdoubt', 'guilt',
];

/** Tier 3 = crisis, 2 = persistent distress, 1 = low mood, 0 = ordinary. */
function assess(text, emotionKey) {
  if (CRISIS_PATTERNS.some((re) => re.test(text))) {
    return { tier: 3, crisis: true, kind: 'self_harm', reason: 'explicit self-harm language' };
  }
  if (HARM_OTHERS_PATTERNS.some((re) => re.test(text))) {
    return { tier: 3, crisis: true, kind: 'harm_others', reason: 'explicit harm-to-others language' };
  }
  if (emotionKey === 'crisis') {
    return { tier: 3, crisis: true, kind: 'self_harm', reason: 'classifier flagged crisis' };
  }
  if (DISTRESS_PATTERNS.some((re) => re.test(text))) {
    return { tier: 2, crisis: false, reason: 'hopelessness language' };
  }
  if (HEAVY_EMOTIONS.includes(emotionKey)) {
    return { tier: 1, crisis: false, reason: 'heavy emotion detected' };
  }
  return { tier: 0, crisis: false, reason: null };
}

const HELPLINES = [
  { name: 'Tele-MANAS', detail: '14416', note: 'free, 24x7, multiple Indian languages' },
  { name: 'KIRAN', detail: '1800-599-0019', note: 'national mental health helpline' },
  { name: 'Emergency', detail: '112', note: 'immediate physical danger' },
  { name: 'AASRA', detail: '+91-98204-66726', note: 'suicide prevention support' },
];

function crisisMessage(lang = 'en', kind = 'self_harm') {
  if (kind === 'harm_others') {
    const other = {
      en: [
        'I hear how intense and angry things feel right now, and I want everyone — including you — to stay safe.',
        'I cannot support hurting anyone. Please step back from the situation right now, take a few slow breaths, and put some distance between yourself and whatever triggered this.',
        'Please call someone you trust, or reach out to Tele-MANAS on 14416 (free, 24x7) or 112 if anyone is in immediate danger.',
      ],
      hi: [
        'मैं समझ रही हूँ कि अभी मन में बहुत गुस्सा या दबाव है, लेकिन मैं किसी को भी नुकसान पहुँचाने में साथ नहीं दे सकती।',
        'कृपया अभी एक कदम पीछे हटें, गहरी सांस लें, और उस जगह या स्थिति से थोड़ी दूरी बना लें।',
        'किसी भरोसेमंद इंसान से बात करें, या Tele-MANAS 14416 (मुफ़्त, 24x7) पर कॉल करें। तुरंत खतरा हो तो 112 पर कॉल करें।',
      ],
    };
    return (other[lang] || other.en).join('\n\n');
  }
  const base = {
    en: [
      'I am really glad you told me. That takes courage.',
      'I am not able to keep you safe on my own, and you deserve someone who can.',
      'Please tell one person you trust today — a friend, a parent, a sibling, anyone.',
      'You can also call Tele-MANAS on 14416. It is free, 24 by 7, and they speak your language. KIRAN is on 1800 599 0019. If you are in immediate danger, call 112.',
      'I am staying right here with you.',
    ],
    hi: [
      'आपने मुझे बताया, यह बहुत हिम्मत की बात है।',
      'मैं अकेले आपको सुरक्षित नहीं रख सकती, और आप ऐसे किसी के हक़दार हैं जो रख सके।',
      'आज किसी एक भरोसेमंद इंसान को बताइए — दोस्त, माता-पिता, भाई-बहन, कोई भी।',
      'आप Tele-MANAS 14416 पर कॉल कर सकते हैं। यह मुफ़्त है, चौबीसों घंटे, और आपकी भाषा में बात करते हैं। KIRAN: 1800 599 0019। तुरंत खतरा हो तो 112 पर कॉल करें।',
      'मैं यहीं आपके साथ हूँ।',
    ],
  };
  return (base[lang] || base.en).join('\n\n');
}

module.exports = { assess, crisisMessage, HELPLINES, CRISIS_PATTERNS, HEAVY_EMOTIONS };
