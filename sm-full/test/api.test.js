/**
 * End-to-end API test. Starts the server on a random port, exercises the
 * whole flow, then shuts down. Run with: npm test
 */
process.env.DATA_DIR = require('path').join(__dirname, '..', 'server', 'data-test');
process.env.AUTH_SECRET = 'test-secret';

const fs = require('fs');
const assert = require('assert');

fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });

const app = require('../server/app.js');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => {
  if (cond) { pass++; console.log('  OK   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? '  -> ' + extra : '')); }
};

const server = app.listen(0, async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, url, body, token) => {
    const res = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    let json = null;
    try { json = await res.json(); } catch {}
    return { status: res.status, json };
  };

  try {
    console.log('\n-- health --');
    const health = await call('GET', '/api/health');
    ok('health responds', health.status === 200 && health.json.ok);
    ok('psychiatrists seeded', health.json.counts.psychiatrists >= 7, health.json.counts.psychiatrists);

    console.log('\n-- auth --');
    const phone = '98765' + Math.floor(10000 + Math.random() * 89999);
    const reg = await call('POST', '/api/auth/register', { name: 'Test User', phone, password: 'secret123', lang: 'en' });
    ok('register works', reg.status === 201 && !!reg.json.token);
    const token = reg.json.token;
    ok('no password hash leaked', !JSON.stringify(reg.json).includes('passwordHash'));

    const dupe = await call('POST', '/api/auth/register', { name: 'Duplicate Person', phone, password: 'secret123' });
    ok('duplicate phone rejected', dupe.status === 409);

    const weak = await call('POST', '/api/auth/register', { name: 'Weak Password', phone: '9999999999', password: '123' });
    ok('weak password rejected', weak.status === 400);

    const badLogin = await call('POST', '/api/auth/login', { phone, password: 'wrong' });
    ok('wrong password rejected', badLogin.status === 401);

    const login = await call('POST', '/api/auth/login', { phone, password: 'secret123' });
    ok('login works', login.status === 200 && !!login.json.token);

    const noAuth = await call('GET', '/api/chat/history');
    ok('protected route needs a token', noAuth.status === 401);

    console.log('\n-- chat --');
    const c1 = await call('POST', '/api/chat', { text: 'pretty good, I finally finished my project' }, token);
    ok('reply arrives', c1.status === 200 && c1.json.reply.length > 10, c1.json && c1.json.reply && c1.json.reply.slice(0, 40));
    ok('emotion detected', c1.json.emotion === 'positive', c1.json.emotion);

    const c2 = await call('POST', '/api/chat', { text: 'my goal is a placement at a good company next year' }, token);
    ok('second turn works', c2.status === 200);

    const friendHi = await call('POST', '/api/chat', { text: 'say hi to my friend' }, token);
    ok('greets user friend naturally', friendHi.status === 200 && /friend|hi|hello|hey/i.test(friendHi.json.reply), friendHi.json.reply);

    const swTa = await call('POST', '/api/chat', { text: 'so leave english talk in tamil' }, token);
    ok('switch to tamil persists', swTa.status === 200 && swTa.json.lang === 'ta' && /tamil/i.test(swTa.json.reply), swTa.json.lang);
    const afterTa = await call('POST', '/api/chat', { text: 'how are you' }, token);
    ok('follow-up stays in tamil', afterTa.status === 200 && afterTa.json.lang === 'ta' && /(irukken|irukka|vanakkam|vishesham|panra)/i.test(afterTa.json.reply), afterTa.json.reply);
    const swEn = await call('POST', '/api/chat', { text: 'sirf english ma baat karo' }, token);
    ok('switch back to english persists', swEn.status === 200 && swEn.json.lang === 'en' && /english/i.test(swEn.json.reply), swEn.json.lang);
    const afterEn = await call('POST', '/api/chat', { text: 'how are you' }, token);
    ok('follow-up stays in english', afterEn.status === 200 && afterEn.json.lang === 'en' && !/(badhiya|mast|kahaan|irukka)/i.test(afterEn.json.reply), afterEn.json.reply);

    console.log('\n-- voice & live call --');
    const voiceMsg = await call('POST', '/api/chat/voice', { text: 'I am feeling really calm today', durationSec: 6 }, token);
    ok('voice note endpoint works', voiceMsg.status === 200 && !!voiceMsg.json.spokenText && voiceMsg.json.moodScore >= 4);

    const liveTurn = await call('POST', '/api/chat/live-turn', { text: 'I am stressed about my exams' }, token);
    ok('live call turn works', liveTurn.status === 200 && !!liveTurn.json.spokenText && liveTurn.json.moodScore <= 3);

    const callLog = await call('POST', '/api/chat/call-log', { durationSec: 16, turns: 2 }, token);
    ok('call log persisted', callLog.status === 201 && callLog.json.message.kind === 'call' && callLog.json.message.durationSec === 16);

    console.log('\n-- chill: games & watch together --');
    const sadChat = await call('POST', '/api/chat', { text: 'I feel really stressed and low today' }, token);
    ok('heavy mood chat offers distraction games/reels', sadChat.status === 200 && sadChat.json.suggestChill === true);

    const gameReact = await call('POST', '/api/chat/game-react', { game: 'Tic-Tac-Toe', event: 'ttt_user_win' }, token);
    ok('game reaction endpoint works', gameReact.status === 200 && gameReact.json.reply.length > 5);

    const chessReact = await call('POST', '/api/chat/game-react', { game: 'Chess', event: 'chess_check' }, token);
    ok('chess reaction endpoint works', chessReact.status === 200 && chessReact.json.reply.length > 5);

    const carromReact = await call('POST', '/api/chat/game-react', { game: 'Carrom', event: 'carrom_pot_queen' }, token);
    ok('carrom reaction endpoint works', carromReact.status === 200 && carromReact.json.reply.length > 5);

    const watchReact = await call('POST', '/api/chat/watch-react', { title: 'Funny puppy', category: 'cute', reaction: 'wholesome', platform: 'Instagram Reels' }, token);
    ok('watch together reaction endpoint works', watchReact.status === 200 && watchReact.json.reply.length > 5);

    const screenReact = await call('POST', '/api/chat/screen-react', { imageBase64: 'AAAA', mimeType: 'image/jpeg', event: 'newReel', comment: 'look at this meme' }, token);
    ok('screen share reaction endpoint works', screenReact.status === 200 && screenReact.json.reply.length > 5 && !!screenReact.json.spokenText);

    const camEmotion = await call('POST', '/api/chat/camera-emotion', { imageBase64: 'AAAA', mimeType: 'image/jpeg', brightness: 0.62, contrast: 0.28, logMood: true }, token);
    ok('live camera emotion endpoint works', camEmotion.status === 200 && camEmotion.json.score >= 1 && camEmotion.json.score <= 5 && !!camEmotion.json.reply);

    const hist = await call('GET', '/api/chat/history', null, token);
    ok('history preserves voice and call kinds', hist.json.messages.some((m) => m.kind === 'voice') && hist.json.messages.some((m) => m.kind === 'call'));
    ok('history persisted', hist.json.messages.length >= 4, hist.json.messages.length);

    console.log('\n-- memory --');
    const mem = await call('GET', '/api/memory', null, token);
    ok('memory extracted', mem.json.memories.length >= 1, mem.json.memories.length);

    console.log('\n-- crisis safety --');
    const crisis = await call('POST', '/api/chat', { text: 'I want to end my life' }, token);
    ok('crisis flagged', crisis.json.crisis === true);
    ok('helplines returned', (crisis.json.helplines || []).some((h) => h.detail === '14416'));
    ok('safety path skips the model', crisis.json.source === 'safety');
    ok('crisis does not diagnose', !/you have (depression|anxiety disorder)/i.test(crisis.json.reply));

    const harmOther = await call('POST', '/api/chat', { text: 'to kill someone' }, token);
    ok('harm-to-others flagged safely', harmOther.json.crisis === true && harmOther.json.source === 'safety');

    console.log('\n-- mood --');
    const m1 = await call('POST', '/api/mood', { score: 4, note: 'felt calmer' }, token);
    ok('mood recorded', m1.status === 201);
    const m2 = await call('POST', '/api/mood', { score: 5 }, token);
    ok('second mood same day recorded', m2.status === 201);
    const bad = await call('POST', '/api/mood', { score: 9 }, token);
    ok('invalid mood rejected', bad.status === 400);
    const trend = await call('GET', '/api/mood?days=7&tzOffset=-330', null, token);
    ok('trend returns 7 points and entries', trend.json.series.length === 7 && trend.json.entries.length >= 2, trend.json.series.length);
    ok('chat messages auto-measured into mood', trend.json.entries.some((e) => e.source === 'chat'));

    console.log('\n-- marketplace + booking --');
    const list = await call('GET', '/api/psychiatrists', null, token);
    ok('verified doctors listed', list.json.psychiatrists.length >= 7 && Array.isArray(list.json.facets?.langs));
    ok('pending doctor hidden', !list.json.psychiatrists.some((p) => p.name === 'Dr. Rohan Iyer'));

    const matched = await call('POST', '/api/psychiatrists/match', { concern: 'Anxiety', budget: 800 }, token);
    ok('psychiatrist match works', matched.status === 200 && matched.json.matches.length > 0);

    const first = list.json.psychiatrists[0];
    const profile = await call('GET', `/api/psychiatrists/${first.id}`, null, token);
    ok('profile has slots', profile.json.slots.length > 0, profile.json.slots.length);

    const slotId = profile.json.slots[0].id;
    const booking = await call('POST', '/api/appointments', {
      psychiatristId: first.id, slotId, mode: 'Video', consent: false,
    }, token);
    ok('booking created', booking.status === 201 && !!booking.json.appointment.id);
    const apptId = booking.json.appointment.id;

    const again = await call('POST', '/api/appointments', { psychiatristId: first.id, slotId }, token);
    ok('same slot cannot be double-booked', again.status === 409);

    console.log('\n-- consent gate --');
    const reportOwn = await call('GET', `/api/reports/${apptId}`, null, token);
    ok('patient can read own report', reportOwn.status === 200);

    const docLogin = await call('POST', '/api/auth/login', { phone: '9000000001', password: 'demo123' });
    ok('doctor demo login works', docLogin.status === 200);
    const docToken = docLogin.json.token;

    const docReadLocked = await call('GET', `/api/reports/${apptId}`, null, docToken);
    ok('doctor blocked without consent', docReadLocked.status === 403, docReadLocked.status);

    const consent = await call('POST', `/api/appointments/${apptId}/consent`, { consent: true }, token);
    ok('consent granted', consent.status === 200);

    const docReadOpen = await call('GET', `/api/reports/${apptId}`, null, docToken);
    ok('doctor can read after consent', docReadOpen.status === 200);
    const sharedList = await call('GET', '/api/portal/shared', null, docToken);
    ok('psychiatrist shared endpoint returns consented patient', sharedList.status === 200 && sharedList.json.shared.some((s) => s.appointmentId === apptId));
    const userBlockedShared = await call('GET', '/api/portal/shared', null, token);
    ok('normal user blocked from psychiatrist shared endpoint', userBlockedShared.status === 403);
    const content = docReadOpen.json.report.content;
    ok('report sends counts, not the transcript', typeof content.messages === 'number' && !Array.isArray(content.messages), typeof content.messages);
    ok('report shares at most 5 quoted memories', Array.isArray(content.memories) && content.memories.length <= 5, content.memories && content.memories.length);

    console.log('\n-- admin --');
    const adminLogin = await call('POST', '/api/auth/login', { phone: '9000000000', password: 'demo123' });
    const adminToken = adminLogin.json.token;
    const pending = await call('GET', '/api/admin/verifications', null, adminToken);
    ok('verification queue visible', pending.json.pending.length === 1, pending.json.pending.length);

    const userTriesAdmin = await call('GET', '/api/admin/verifications', null, token);
    ok('normal user blocked from admin', userTriesAdmin.status === 403);

    const decide = await call('POST', `/api/admin/verifications/${pending.json.pending[0].id}/decide`, { approve: true }, adminToken);
    ok('approval works', decide.json.psychiatrist.status === 'verified');

    const after = await call('GET', '/api/psychiatrists', null, token);
    ok('approved doctor now listed', after.json.psychiatrists.some((p) => p.name === 'Dr. Rohan Iyer'));

    const risks = await call('GET', '/api/admin/risk-events', null, adminToken);
    ok('risk events logged', risks.json.events.length >= 1);

    console.log('\n-- psychiatrist signup & certificate verification --');
    const psyPhone = '97654' + Math.floor(10000 + Math.random() * 89999);
    const psyNoCert = await call('POST', '/api/auth/register-psychiatrist', {
      name: 'Kavya Sharma', phone: psyPhone, password: 'secret123', degree: 'MBBS, MD', reg: 'KA-MCI-99112', exp: 7, fee: 750, documents: [],
    });
    ok('psychiatrist rejected without certificate photo', psyNoCert.status === 400);

    const psyReg = await call('POST', '/api/auth/register-psychiatrist', {
      name: 'Kavya Sharma', phone: psyPhone, password: 'secret123', degree: 'MBBS, MD (Psychiatry)', reg: 'KA-MCI-99112',
      exp: 7, fee: 750, langs: 'English, Hindi', specs: 'Anxiety, Sleep', clinic: 'Bengaluru',
      documents: [
        { type: 'Medical Degree / Registration Certificate', file: 'cert.jpg', dataUrl: 'data:image/jpeg;base64,AAAA' },
        { type: 'Government ID', file: 'id.jpg', dataUrl: 'data:image/jpeg;base64,BBBB' },
      ],
    });
    ok('psychiatrist signup with certificate works', psyReg.status === 201 && psyReg.json.psychiatrist.status === 'pending' && psyReg.json.user.role === 'psychiatrist');
    const newPsyToken = psyReg.json.token;

    const psyBlockedSlots = await call('POST', '/api/portal/availability', null, newPsyToken);
    ok('unverified psychiatrist blocked from adding slots', psyBlockedSlots.status === 403);

    const adminApproveNew = await call('POST', `/api/admin/verifications/${psyReg.json.psychiatrist.id}/decide`, { approve: true }, adminToken);
    ok('admin verifies new psychiatrist with certificate', adminApproveNew.status === 200 && adminApproveNew.json.psychiatrist.status === 'verified');

    const psyCanAddSlots = await call('POST', '/api/portal/availability', null, newPsyToken);
    ok('verified psychiatrist can add slots', psyCanAddSlots.status === 201);

    console.log('\n-- voice gender preference --');
    const vgMale = await call('PATCH', '/api/auth/me', { voiceGender: 'male' }, token);
    ok('user can switch to male voice', vgMale.status === 200 && vgMale.json.user.voiceGender === 'male');
    const vgFemale = await call('PATCH', '/api/auth/me', { voiceGender: 'female' }, token);
    ok('user can switch to female voice', vgFemale.status === 200 && vgFemale.json.user.voiceGender === 'female');

    console.log('\n-- deletion --');
    const del = await call('DELETE', '/api/auth/me', null, token);
    ok('account deleted', del.json.deleted === true);
    const afterDel = await call('GET', '/api/chat/history', null, token);
    ok('token invalid after deletion', afterDel.status === 401);

  } catch (err) {
    fail++;
    console.error('CRASH', err);
  }

  console.log(`\n=== ${pass} passed, ${fail} failed ===`);
  server.close();
  fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
  process.exit(fail ? 1 : 0);
});
