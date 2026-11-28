/**
 * Seed data. Demo profiles only — replace with verified practitioners
 * before this is used by anyone real.
 */
const { randomUUID } = require('crypto');

const PSYCHIATRISTS = [
  {
    name: 'Dr. Meera Krishnan', degree: 'MBBS, MD (Psychiatry)', reg: 'TN-MCI-45231', exp: 12,
    langs: ['English', 'Tamil', 'Hindi'], specs: ['Depression', 'Anxiety', 'Sleep'], fee: 800,
    mode: 'Video / In-person', clinic: 'MindCare Clinic, Anna Salai, Coimbatore',
    rating: 4.8, reviews: 126, urgent: false,
    about: 'Works with adults on mood and anxiety. Usually has a same-week slot.',
  },
  {
    name: 'Dr. Arjun Rao', degree: 'MSc, MPhil (Clinical Psychology)', reg: 'RCI-A-12874', exp: 9,
    langs: ['English', 'Tamil'], specs: ['Work stress', 'Burnout', 'Relationships'], fee: 700,
    mode: 'Video / In-person', clinic: 'Serenity Wellness, RS Puram, Coimbatore',
    rating: 4.7, reviews: 89, urgent: false,
    about: 'Runs a structured six-session plan for stress and burnout.',
  },
  {
    name: 'Dr. Shalini Nair', degree: 'MA (Counselling Psychology), RCI registered', reg: 'RCI-A-20451', exp: 7,
    langs: ['English', 'Malayalam', 'Hindi'], specs: ['Loneliness', 'Grief', 'Students'], fee: 600,
    mode: 'Video / Phone', clinic: 'Aashray Counselling, Gandhipuram, Coimbatore',
    rating: 4.6, reviews: 64, urgent: false,
    about: 'Works mostly online — good if leaving home is difficult.',
  },
  {
    name: 'Dr. Vikram Shetty', degree: 'MBBS, DPM', reg: 'TN-MCI-38992', exp: 15,
    langs: ['English', 'Kannada', 'Hindi'], specs: ['Crisis', 'Mood disorders', 'Addiction'], fee: 900,
    mode: 'Video / In-person', clinic: 'Hope Psychiatric Hospital, Saibaba Colony',
    rating: 4.9, reviews: 203, urgent: true,
    about: 'Accepts urgent same-day consultations and works with families.',
  },
  {
    name: 'Dr. Priya Menon', degree: 'MBBS, MD (Psychiatry), Fellowship in Child Psychiatry', reg: 'TN-MCI-41567', exp: 10,
    langs: ['English', 'Malayalam', 'Tamil'], specs: ['Teenagers', 'Exam stress', 'School anxiety'], fee: 850,
    mode: 'Video / In-person', clinic: 'Little Minds Clinic, Race Course',
    rating: 4.8, reviews: 141, urgent: false,
    about: 'Works with students and parents together when that helps.',
  },
  {
    name: 'Dr. Farhan Qureshi', degree: 'MBBS, MD (Psychiatry)', reg: 'KA-MCI-52110', exp: 11,
    langs: ['English', 'Hindi', 'Urdu'], specs: ['Anxiety', 'OCD', 'Sleep'], fee: 750,
    mode: 'Video', clinic: 'Online consultations only',
    rating: 4.5, reviews: 58, urgent: false,
    about: 'Online-only practice with evening slots, which suits working people.',
  },
  {
    name: 'Dr. Ananya Bose', degree: 'MBBS, DPM', reg: 'WB-MCI-31002', exp: 8,
    langs: ['English', 'Bengali', 'Hindi'], specs: ['Depression', 'Grief', "Women's mental health"], fee: 650,
    mode: 'Video / Phone', clinic: 'Online consultations only',
    rating: 4.6, reviews: 47, urgent: false,
    about: 'Bengali and Hindi sessions, mostly evenings.',
  },
];

function makeSlots(psyId, days = 7) {
  const out = [];
  const hours = [10, 12, 16, 18, 20];
  for (let d = 0; d < days; d++) {
    hours.forEach((h, i) => {
      if ((d + i) % 3 === 0) return; // vary availability
      const at = new Date();
      at.setDate(at.getDate() + d);
      at.setHours(h, 0, 0, 0);
      if (at.getTime() < Date.now()) return;
      out.push({
        id: randomUUID(),
        psyId,
        at: at.toISOString(),
        booked: false,
      });
    });
  }
  return out;
}

function seed(db) {
  if (db.all('psychiatrists').length) return;

  const { hashPassword } = require('./auth');

  PSYCHIATRISTS.forEach((p) => {
    const id = randomUUID();
    db.insert('psychiatrists', {
      id,
      ...p,
      status: 'verified',
      verifiedAt: new Date().toISOString(),
      documents: [],
    });
    makeSlots(id).forEach((slot) => db.insert('slots', slot));
  });

  // one pending application so the admin queue is not empty
  const pendingId = randomUUID();
  db.insert('psychiatrists', {
    id: pendingId,
    name: 'Dr. Rohan Iyer',
    degree: 'MBBS, MD (Psychiatry)',
    reg: 'MH-MCI-77213',
    exp: 6,
    langs: ['English', 'Marathi', 'Hindi'],
    specs: ['Adolescents', 'Anxiety'],
    fee: 700,
    mode: 'Video',
    clinic: 'Pune',
    rating: 0,
    reviews: 0,
    urgent: false,
    about: 'Recently applied; documents under review.',
    status: 'pending',
    verifiedAt: null,
    documents: [
      { type: 'Medical licence', file: 'licence.pdf' },
      { type: 'Government ID', file: 'id.pdf' },
      { type: 'Degree certificate', file: 'degree.pdf' },
    ],
  });

  // demo logins so the portal and admin console are reachable immediately
  const firstPsy = db.all('psychiatrists').find((p) => p.status === 'verified');
  if (firstPsy && !db.findOne('users', (u) => u.role === 'psychiatrist')) {
    db.insert('users', {
      id: randomUUID(), name: firstPsy.name, phone: '9000000001',
      passwordHash: hashPassword('demo123'), lang: 'en', gender: 'female',
      role: 'psychiatrist', psychiatristId: firstPsy.id, plan: 'pro', mode: 'friend',
      voice: false, createdAt: new Date().toISOString(),
    });
  }
  if (!db.findOne('users', (u) => u.phone === '9000000002')) {
    db.insert('users', {
      id: randomUUID(), name: 'Parikshit', phone: '9000000002',
      passwordHash: hashPassword('demo123'), lang: 'en', gender: 'male',
      role: 'user', plan: 'plus', mode: 'friend', voice: true,
      createdAt: new Date().toISOString(),
    });
  }
  if (!db.findOne('users', (u) => u.role === 'admin')) {
    db.insert('users', {
      id: randomUUID(), name: 'Admin', phone: '9000000000',
      passwordHash: hashPassword('demo123'), lang: 'en', gender: 'skip',
      role: 'admin', plan: 'pro', mode: 'friend', voice: false,
      createdAt: new Date().toISOString(),
    });
  }
}

module.exports = { seed, makeSlots, PSYCHIATRISTS };
