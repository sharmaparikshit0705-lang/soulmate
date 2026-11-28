var EMO_MODEL = [
  { key:'crisis', label:'in crisis', weight:5, chart:{ stress:+9, happiness:-9, anxiety:+9 },
    words:['kill myself','killing myself','end it all','ending it all','end my life','suicide','suicidal',
           'self harm','self-harm','hurt myself','hurting myself','want to die','wish i was dead',
           "don't want to live",'dont want to live','better off dead','no reason to live','not worth living',
           'mar jana','mar jaun','जीना नहीं चाहता','मर जाऊं'] },

  { key:'depression', label:'low and heavy', weight:3, chart:{ happiness:-6, stress:+4 },
    words:['depressed','depression','hopeless','no hope','emptiness','empty','numb','worthless','pointless',
           'no motivation','unmotivated','dead inside','nothing matters','give up','giving up','useless',
           'cant get up',"can't get up",'no energy','hate myself','feel nothing','feeling nothing','nothing at all',
           'mood low','low mood','mood off','dil nahi lag','man nahi lag','nirash','निराश','खाली','उदास'] },

  { key:'panic', label:'panicking', weight:3, chart:{ anxiety:+7, stress:+5 },
    words:['panic','panicking','panicked','freaking out','cant breathe',"can't breathe",'heart racing',
           'shaking','terrified','terrifying','dread','losing control','going crazy','darr','डर लग'] },

  { key:'anxiety', label:'anxious', weight:2, chart:{ anxiety:+5, happiness:-2 },
    words:['anxious','anxiety','worried','worry','worrying','nervous','scared','afraid','fear','tense',
           'restless','overthinking','overthink','racing thoughts','what if','cant stop thinking',
           "can't stop thinking",'on edge','cant stop worrying',"can't stop worrying",'in my head','ghabra','ghabrana','chinta','चिंता','घबराहट','डर'] },

  { key:'overwhelm', label:'overwhelmed', weight:2, chart:{ stress:+6 },
    words:['overwhelmed','overwhelming','too much','cant handle it',"can't handle it",'drowning','swamped',
           'falling apart','breaking down','cant take it',"can't take it",'everything at once','burnt out','burnout'] },

  { key:'sadness', label:'sad', weight:2, chart:{ happiness:-5, stress:+2 },
    words:['sad','sadness','unhappy','crying','cried','tears','heartbroken','grief','grieving','miserable',
           'down','low','feeling low','feel low','upset','hurt','miss him','miss her','miss them',
           'going bad','going too bad','going wrong','worst day','bad day','everything sucks','life sucks',
           'not okay','not ok','bura lag','rona aa','homesick','udaas','dukhi','दुखी','उदास'] },

  { key:'loneliness', label:'lonely', weight:2, chart:{ happiness:-4, stress:+3 },
    words:['lonely','loneliness','alone','no one to talk','nobody to talk','no friends','isolated','isolating',
           'left out','unwanted','unloved','ignored','nobody cares','akela','tanha','अकेला','तन्हा'] },

  { key:'anger', label:'angry', weight:2, chart:{ stress:+5 },
    words:['angry','anger','furious','rage','raging','mad at','pissed','annoyed','irritated','fed up',
           'hate this','yelled at','yelled','shouted','scolded','blamed','insulted','disrespected','unfair',
           'gussa','गुस्सा'] },

  { key:'frustration', label:'frustrated', weight:1, chart:{ stress:+3 },
    words:['frustrated','frustrating','stuck','nothing works','not working','waste of time','trying my best',
           'keeps happening','again and again'] },

  { key:'hurt', label:'hurt', weight:2, chart:{ happiness:-4, stress:+3 },
    words:['betrayed','betrayal','cheated','lied to','lied','backstabbed','let me down','let down','used me',
           'took me for granted','broken trust','dhoka','धोखा'] },

  { key:'jealousy', label:'comparing yourself', weight:1, chart:{ happiness:-3, stress:+2 },
    words:['jealous','jealousy','envious','envy','everyone else','others are better','behind everyone',
           'why not me','comparing myself','comparison'] },

  { key:'selfdoubt', label:'doubting yourself', weight:2, chart:{ anxiety:+4, happiness:-3 },
    words:['not good enough','not smart','im stupid',"i'm stupid",'im useless',"i'm useless",'im a failure',
           "i'm a failure",'failure','cant do anything right',"can't do anything right",'imposter','fake',
           'dont deserve',"don't deserve",'not worthy','insecure','insecure about'] },

  { key:'guilt', label:'carrying guilt', weight:1, chart:{ stress:+3 },
    words:['guilty','guilt','ashamed','shame','embarrassed','my fault','blame myself','blaming myself',
           'regret','shouldnt have',"shouldn't have",'let them down','let myself down','feel like a burden','a burden','burden to everyone','burden to my',
           'being a burden','शर्म'] },

  { key:'helpless', label:'stuck', weight:2, chart:{ stress:+4, anxiety:+3 },
    words:['helpless','no way out','trapped','nothing helps','cant fix it',"can't fix it",'out of control',
           'no options','majboor'] },

  { key:'stress', label:'stressed', weight:1, chart:{ stress:+4, happiness:-1 },
    words:['stress','stressed','stressing','pressure','pressured','deadline','deadlines','workload','hectic',
           'juggle','no time','too busy','cant cope',"can't cope",'dabav','bojh','tension','दबाव','बोझ','तनाव'] },

  { key:'tired', label:'exhausted', weight:1, chart:{ stress:+2 },
    words:['tired','exhausted','exhausting','drained','no sleep','cant sleep',"can't sleep",'insomnia',
           'sleepless','fatigue','worn out','thak','thaka','thak gaya','thak gayi','neend nahi','not sleeping','awake all night',
           'sleeping at','sleep late','late night','late nights','stay up','staying up','wake up at',
           'barely slept','broken sleep'] },

  { key:'confused', label:'unsure', weight:1, chart:{ anxiety:+2 },
    words:['confused','confusing','dont know what',"don't know what",'no idea','lost','unclear','mixed feelings',
           'two minds','samajh nahi'] },

  { key:'positive', label:'good', weight:1, chart:{ happiness:+5, stress:-3 },
    words:['happy','glad','great','wonderful','amazing','excited','fantastic','awesome','good day','good news',
           'good','okay','alright','fine','doing well','feeling good','much better',
           'got the internship','got selected','selected','passed','cleared','got the job','placed',
           'promotion','won','topper','scholarship','offer letter','distinction','good news','proud of myself',
           'hopeful','hope','better','improving','lighter','calmer','proud','grateful','thankful','relieved',
           'relief','calm','peaceful','content','khush','खुश','accha laga','behtar',
           'finished','completed','achieved','managed to','got through','done with','sorted out',
           'finally finished','progress','worked out','made it'] },

  { key:'creativity', label:'creative', weight:1, chart:{ creativity:+6, stress:-2 },
    words:['idea','ideas','creative','creativity','inspired','inspiration','drawing','draw','sketch','writing',
           'wrote','wrote a','drew','draw','painted','made something','made a','created','creating','designed',
           'design','designing','making something','painting','composing','building something','diy',
           'wrote something','new idea','sketch','sketched'] },
];

var HIGH_WORDS = /\b(very|so|really|extremely|terribly|badly|constantly|always|completely|totally|unbearably|a lot|too much|deeply)\b/;
var LOW_WORDS  = /\b(a bit|bit|slightly|little|kinda|kind of|sometimes|occasionally|mildly|somewhat|sort of)\b/;
var NEGATORS   = /\b(not|no|never|dont|don't|isnt|isn't|aint|ain't|without|hardly|rarely)\b/;

function normText(t){
  return String(t||'').toLowerCase().replace(/[^\p{L}\p{N}\s']/gu, ' ').replace(/\s+/g,' ').trim();
}
function hasWord(text, w){
  if (w.indexOf(' ') >= 0) return text.indexOf(w) >= 0;
  return new RegExp('(^|\\s)' + w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + '(\\s|$)').test(text);
}
/** True when a negator sits within the three words before the keyword. */
function isNegated(text, w){
  var i = text.indexOf(w);
  if (i < 0) return false;
  var before = text.slice(0, i).split(/\s+/).slice(-3).join(' ');
  return NEGATORS.test(before);
}

/** The classifier. Returns the strongest emotion, its intensity and a score. */
function detectEmotion(raw){
  var text = normText(raw);
  var intensity = HIGH_WORDS.test(text) ? 'high' : (LOW_WORDS.test(text) ? 'low' : 'normal');
  var factor = intensity === 'high' ? 1.6 : intensity === 'low' ? 0.55 : 1;
  var personal = /\b(i|im|i'm|me|my|mine|myself|we|us|our)\b/.test(text);
  var question = /\?\s*$/.test(String(raw||'').trim());

  var best = null;
  var scored = [];
  for (var i = 0; i < EMO_MODEL.length; i++){
    var m = EMO_MODEL[i], hits = 0, found = [];
    for (var j = 0; j < m.words.length; j++){
      var w = m.words[j];
      if (hasWord(text, w)){
        if (isNegated(text, w)) continue;      // "not sad" is not sadness
        hits++; found.push(w);
      }
    }
    if (!hits) continue;
    var score = hits * m.weight * factor;
    // A general question ("is anxiety normal?") shouldn't be read as their state.
    if (question && !personal) score *= 0.35;
    scored.push({ key:m.key, label:m.label, chart:m.chart, score:score, hits:hits });
    if (!best || score > best.score) {
      best = { key:m.key, label:m.label, chart:m.chart, score:score, hits:hits, intensity:intensity,
               matched:found, personal:personal, question:question };
    }
  }
  if (!best) {
    return { key:'none', label:'neutral', score:0, hits:0, intensity:'normal', matched:[],
             blend:[], personal:personal, question:question };
  }
  // "stressed and anxious" is two feelings — keep both so tracking reflects it.
  best.blend = scored.filter(function(x){ return x.score >= best.score * 0.8; });
  return best;
}

/** Maps a detected emotion (and intensity) to a 1-5 mood score, or null if neutral. */
function emotionToMoodScore(emotion) {
  if (!emotion || !emotion.key || emotion.key === 'none') return null;
  const k = emotion.key;
  const intensity = emotion.intensity || 'normal';

  if (k === 'crisis' || k === 'depression' || k === 'panic') return 1;
  if (k === 'sadness' || k === 'overwhelm' || k === 'loneliness' || k === 'helpless' || k === 'anxiety') {
    return intensity === 'high' ? 1 : 2;
  }
  if (k === 'stress' || k === 'tired' || k === 'anger' || k === 'hurt' || k === 'selfdoubt' || k === 'guilt' || k === 'frustration') {
    return intensity === 'low' ? 3 : 2;
  }
  if (k === 'confused' || k === 'jealousy') {
    return intensity === 'high' ? 2 : 3;
  }
  if (k === 'creativity') return 4;
  if (k === 'positive') return intensity === 'high' ? 5 : 4;
  return null;
}

module.exports = { detectEmotion, emotionToMoodScore, EMO_MODEL, normText };
