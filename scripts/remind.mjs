import admin from 'firebase-admin';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = admin.firestore(), PEOPLE = ['saloni', 'kriday'];
const [owner, name = ''] = (process.env.GITHUB_REPOSITORY || '/').split('/');
const SITE = name.toLowerCase() === owner.toLowerCase() + '.github.io' ? `https://${name}/` : `https://${owner}.github.io/${name}/`;
const now = new Date(), TZ = 'Asia/Kolkata';
const today = now.toLocaleDateString('en-CA', { timeZone: TZ });
const hour = +now.toLocaleString('en-GB', { timeZone: TZ, hour: '2-digit', hour12: false });
const cap = s => s[0].toUpperCase() + s.slice(1);
const done = async w => (await db.doc(`checkins/${today}_${w}`).get()).exists;
async function push(who, title, body) {
  const t = await db.doc('tokens/' + who).get();
  if (!t.exists) { console.log(who, 'has no push token yet'); return false; }
  try {
    await admin.messaging().send({ token: t.data().token, data: { title, body, url: SITE }, webpush: { headers: { Urgency: 'high' } } });
    return true;
  } catch (e) {
    console.log(who, e.code);
    if (/not-registered|invalid-argument/.test(e.code || '')) await t.ref.delete();
    return false;
  }
}
for (const to of PEOPLE) {                       // 1) instant "remind" nudges
  const n = await db.doc(`nudges/${today}_${to}`).get();
  if (!n.exists || n.data().sent) continue;
  if (await done(to) || await push(to, `💌 ${cap(n.data().from)} is waiting for you`, 'Water our tree today 🌱')) await n.ref.update({ sent: true });
}
if (hour >= 20) {                                 // 2) 8 PM IST auto reminder, once a day each
  for (const w of PEOPLE) {
    const o = PEOPLE.find(x => x !== w), r = db.doc(`reminders/${today}_${w}`);
    if (await done(w) || (await r.get()).exists) continue;
    const body = (await done(o)) ? `${cap(o)} already checked in 💗` : 'Don’t let the tree wait 🌱';
    if (await push(w, '🌳 Time to water our tree', body)) await r.set({ at: Date.now() });
  }
}
