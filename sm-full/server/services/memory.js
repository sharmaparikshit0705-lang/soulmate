/**
 * Memory.
 *
 * Two kinds are stored:
 *   - "fact": a sentence the user actually wrote, kept verbatim so recall
 *     works in any language without a translation step.
 *   - "episode": a short summary written every N turns.
 *
 * Recall is recency-weighted, and a callback is only ever surfaced once per
 * session, because repetition is what makes an AI feel fake.
 */

const MAX_FACTS = 40;

const INTEREST = /\b(my|i am|i'm|i have|i want|i love|i hate|i work|i study|i live|i feel|mera|meri|mere|mujhe|main|mein|goal|dream|exam|interview|job|mother|father|sister|brother|friend|dog|cat|sleep|place|moving|college)\b/i;
const TRIVIAL = /^(hi|hii|hello|hey|ok|okay|yes|no|hmm|thanks|thank you|good|fine|acha|accha|theek|thik)\b/i;

function looksMemorable(text) {
  const t = String(text || '').trim();
  if (t.length < 16 || t.length > 220) return false;
  if (TRIVIAL.test(t)) return false;
  return INTEREST.test(t);
}

/** Returns the fact to store, or null. */
function extractFact(text) {
  if (!looksMemorable(text)) return null;
  return String(text).trim().replace(/\s+/g, ' ');
}

function dedupe(facts) {
  const seen = new Set();
  return facts.filter((f) => {
    const key = f.text.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Facts to give the model / use for a callback, newest first. */
function recall(memories, { limit = 5, olderThanDay = null } = {}) {
  let facts = memories.filter((m) => m.type === 'fact' && !m.deleted);
  if (olderThanDay) {
    facts = facts.filter((m) => m.createdAt.slice(0, 10) !== olderThanDay);
  }
  return dedupe(facts.reverse()).slice(0, limit);
}

function capFacts(db, userId) {
  const mine = db.find('memories', (m) => m.userId === userId && m.type === 'fact' && !m.deleted);
  if (mine.length <= MAX_FACTS) return;
  const oldest = mine.slice(0, mine.length - MAX_FACTS);
  oldest.forEach((m) => db.update('memories', m.id, { deleted: true }));
}

module.exports = { extractFact, recall, capFacts, looksMemorable };
