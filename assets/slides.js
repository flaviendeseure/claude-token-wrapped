/* ============================== slides ============================== */
// TK (injected): { lang, year, name, since, allYear, days, gapDays, input, output, cacheRead, cacheWrite, usd,
//                  byType: [input, output, cacheRead, cacheWrite] in USD, models: [{ name, tokens, output, usd }] }
const S = [];
const add = (o) => S.push(Object.assign({ dur: 7500, energy: 2 }, o));
const FR = TK.lang === 'fr', NB = ' ';
const num = (n, d = 0) => Number(n).toLocaleString(LOC, { minimumFractionDigits: d, maximumFractionDigits: d });
const big = n => n >= 1e9 ? num(n / 1e9, 2) + NB + (FR ? 'Md' : 'B') : n >= 1e8 ? num(n / 1e6) + NB + 'M' : n >= 1e6 ? num(n / 1e6, 1) + NB + 'M' : n >= 1e4 ? num(n / 1e3) + NB + 'K' : num(n);
const usd = (n, d = n < 10 ? 2 : 0) => FR ? num(n, d) + NB + '$' : '$' + num(n, d);
const WIDE = 'grid-template-columns:27cqw 1fr 17cqw';
const TOT = TK.input + TK.output + TK.cacheRead + TK.cacheWrite;
const ADAYS = Math.max(1, TK.days - TK.gapDays); // only days we have token data for
const PER_DAY = TK.usd / ADAYS;
const byTok = [...TK.models].sort((a, b) => b.tokens - a.tokens);
const byUsd = [...TK.models].sort((a, b) => b.usd - a.usd);
const words = TK.output * 0.75, novels = Math.round(words / 80000);
const phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
const topRaw = PER_DAY > 0 ? (1 - phi(Math.log(PER_DAY / 8.33))) * 100 : 100; // same log-normal as claude-wrapped: median $8.33/day, sigma 1
const firstName = TK.name || null;
const bn = n => n >= 1e9 ? num(n / 1e9, 2) : n >= 1e6 ? num(n / 1e6, 1) : num(n);
const bnUnit = n => n >= 1e9 ? (FR ? 'milliards de tokens.' : 'billion tokens.') : n >= 1e6 ? (FR ? 'millions de tokens.' : 'million tokens.') : 'tokens.';
const sinceDate = new Date(TK.since + 'T12:00:00').toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' });
const period = TK.allYear ? (FR ? `en ${TK.year}` : `in ${TK.year}`) : (FR ? `depuis le ${sinceDate}` : `since ${sinceDate}`);
// used Claude Code for less than ~10 months this year: name that span instead of "your year"
const spanDays = TK.allYear ? Math.round((Date.now() - new Date(TK.since + 'T12:00:00')) / 864e5) + 1 : 0;
const spanMonths = Math.round(spanDays / 30.44);
const span = !TK.allYear || spanMonths >= 10 ? null : spanDays < 45 ? (FR ? `${spanDays} jours` : `${spanDays} days`) : (FR ? `${spanMonths} mois` : `${spanMonths} months`);
const years = TOT / 31557600;
const today = new Date().toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' });

const t = FR ? {
  ring: `token wrapped ${TK.year} &#183; tes tokens &#183; token wrapped ${TK.year} &#183; tes tokens &#183;`,
  hi: n => n ? esc(n) + ', voici' : 'Voici',
  title: TK.allYear ? `Ton ${TK.year}<br>en<br>tokens` : `Tes<br>tokens<br>Claude`,
  coverBody: `Tout ce que Claude a lu, écrit et relu pour toi ${period}. Et ce que ça aurait coûté.`,
  go: "C'est parti",
  coverSmall: "Active le son pour l'expérience complète. Calculé depuis ton historique Claude Code, rien ne quitte ton ordinateur.",
  intro1: 'Derrière chaque prompt, il y a des tokens.', intro2: 'Beaucoup de tokens.<br>On a fait les comptes.',
  tease1: `${TK.allYear ? 'Cette année' : 'Au total'}, Claude a traité pour toi`, tease2: n => `un nombre à ${n} chiffres.`,
  counter: 'Le compteur', ran: 'Tu as fait tourner',
  noCache: n => `Dont <b>${n}</b> hors relecture du cache : chaque requête relit toute la conversation.`,
  statsNote: r => `Le /stats de Claude Code affiche ~${r}× plus : il compte chaque réponse une fois par bloc de contenu. Ici, chaque requête compte une fois.`,
  cacheNote: (p, est) => ` Cache écrit à 1,25× le prix d'entrée (5 min) ou 2× (1 h) ; ${p} % en 1 h${est ? ', proportion estimée pour les sessions supprimées' : ''}.`,
  perDay: n => `Environ ${n} par jour où tu as ouvert Claude Code.`,
  read: y => `À un token par seconde, il faudrait <b>${y}</b> pour tous les lire.`,
  yrs: y => y >= 1 ? `${num(y)} an${y >= 1.5 ? 's' : ''}` : `${num(y * 365)} jours`,
  hood: 'Sous le capot', cachePct: p => `${p} % de ces tokens, Claude les a relus depuis le cache.`,
  tRead: 'relus depuis le cache', tWrite: 'mis en cache', tOut: 'écrits par Claude', tIn: 'envoyés hors cache',
  cacheFoot: "Le cache évite de renvoyer tout le contexte à chaque message. C'est lui qui garde la note raisonnable.",
  wrote: 'Ce que Claude a écrit', wroteTok: n => `${n} tokens écrits.`, wroteWords: n => `Soit environ ${n} mots.`,
  novels: n => n >= 1 ? `Environ ${num(n)} roman${n > 1 ? 's' : ''}. ${n >= 30 ? 'De quoi remplir une bibliothèque.' : 'Pas mal du tout.'}` : `${num(words)} mots, écrits rien que pour toi.`,
  wroteFoot: "Code, réponses et appels d'outils compris. Un roman ≈ 80 000 mots.",
  hungry: 'Le modèle le plus gourmand', modelShare: (n, p) => `${n} tokens, ${p} % du total.`, rest: 'Le reste du classement',
  vt1: 'Et si tu avais dû payer tout ça', vt2: "au prix de l'API ?",
  bill: "La facture que tu n'as pas payée", worth: `Au prix de l'API, ${span ? `tes ${span} avec Claude valaient` : TK.allYear ? 'ton année valait' : 'tout ça valait'}`,
  billDay: (d, n) => `Environ ${d} par jour actif, sur ${num(n)} jours.`,
  gapNote: (v, n) => `Et sans doute ~${v} de plus pour ${n} jours dont les sessions ont été supprimées.`,
  billFoot: "Estimation : tes tokens multipliés par les prix catalogue d'Anthropic, modèle par modèle. Avec un abonnement, ce n'est pas ce que tu as payé.",
  money: "Où part l'argent", typeLabels: ['Cache lu', 'Cache écrit', 'Output', 'Input'],
  biggestType: l => `Le plus gros poste ? <span style="color:#C8F43A">${l}.</span>`,
  typeNames: ['Relire le cache', 'Mettre en cache', "L'output", "L'input"],
  outShare: p => `Les tokens écrits par Claude sont les plus chers à l'unité, mais ne pèsent que ${p} % de la note.`,
  costly: 'Qui a coûté le plus', lead: (m, v) => `<span style="color:#FFC53D">${m}</span> en tête, avec ${v}.`,
  skew: (m, a, b) => `${m} a fait <b>${a} %</b> de tes tokens et <b>${b} %</b> de la facture.`,
  vs: 'Comparé aux autres', avg: `Un dev moyen, c'est environ 13${NB}$ par jour. Toi :`,
  top: p => p <= 50 ? `Ça te place dans les ~${p} % qui en font le plus.` : `Ça te place devant ~${100 - p} % des utilisateurs.`,
  vsFoot: "Estimation d'après le repère publié par Anthropic pour Claude Code (environ 13 $ par jour en moyenne, moins de 30 $ pour 90 % des utilisateurs). Chaque point représente 1 utilisateur sur 1 000.",
  end: TK.allYear ? `C'est fini pour ${TK.year}` : "C'est tout", endLine: span ? `En ${span}.` : TK.allYear ? 'Une seule année.' : 'Et ce n\'est pas fini.',
  endBody: "Pour garder un historique complet l'an prochain, mets \"cleanupPeriodDays\": 400 dans ~/.claude/settings.json.",
  replay: 'Revoir',
  endFoot: g => `Claude Code uniquement, du ${sinceDate} au ${today}. Prix catalogue Anthropic par modèle, pas ce que tu as payé.${g ? ` ${g} jour${g > 1 ? 's' : ''} sans détail de tokens (sessions supprimées).` : ''}`,
  credit: 'Design inspiré de claude-wrapped par Nate Herk',
} : {
  ring: `token wrapped ${TK.year} &#183; your tokens &#183; token wrapped ${TK.year} &#183; your tokens &#183;`,
  hi: n => n ? esc(n) + ', this is' : 'This is',
  title: TK.allYear ? `Your ${TK.year}<br>in<br>tokens` : `Your<br>Claude<br>tokens`,
  coverBody: `Everything Claude read, wrote and re-read for you ${period}. And what it would have cost.`,
  go: "Let's go",
  coverSmall: 'Sound on for the full experience. Made from your Claude Code history on this computer. Nothing leaves it.',
  intro1: 'Behind every prompt, there are tokens.', intro2: "A lot of tokens.<br>We counted them.",
  tease1: `${TK.allYear ? 'This year' : 'All in all'}, Claude processed`, tease2: n => `a ${n}-digit number of tokens.`,
  counter: 'The counter', ran: 'You ran through',
  noCache: n => `<b>${n}</b> of them outside cache reads: every request re-reads the whole conversation.`,
  statsNote: r => `Claude Code's /stats shows ~${r}x more: it counts each response once per content block. Here each request counts once.`,
  cacheNote: (p, est) => ` Cache writes cost 1.25x input (5 min) or 2x (1 h); ${p}% were 1 h${est ? ', a share estimated for deleted sessions' : ''}.`,
  perDay: n => `About ${n} for every day you opened Claude Code.`,
  read: y => `At one token per second, reading them all would take <b>${y}</b>.`,
  yrs: y => y >= 1 ? `${num(y)} year${y >= 1.5 ? 's' : ''}` : `${num(y * 365)} days`,
  hood: 'Under the hood', cachePct: p => `${p}% of those tokens were re-read from the cache.`,
  tRead: 'read from cache', tWrite: 'written to cache', tOut: 'written by Claude', tIn: 'sent uncached',
  cacheFoot: 'The cache saves resending the whole context with every message. It is what keeps the bill sane.',
  wrote: 'What Claude wrote', wroteTok: n => `${n} output tokens.`, wroteWords: n => `That's about ${n} words.`,
  novels: n => n >= 1 ? `About ${num(n)} novel${n > 1 ? 's' : ''}. ${n >= 30 ? 'A whole library.' : 'Not bad at all.'}` : `${num(words)} words, written just for you.`,
  wroteFoot: 'Code, replies and tool calls included. One novel ≈ 80,000 words.',
  hungry: 'Your hungriest model', modelShare: (n, p) => `${n} tokens, ${p}% of the total.`, rest: 'The rest of the lineup',
  vt1: 'What if you had paid for all of it', vt2: 'at API prices?',
  bill: "The bill you didn't pay", worth: `At API prices, ${span ? `your ${span} with Claude were worth` : TK.allYear ? 'your year was worth' : 'all of it was worth'}`,
  billDay: (d, n) => `About ${d} for every active day, across ${num(n)} days.`,
  gapNote: (v, n) => `Plus roughly ${v} more for ${n} days whose sessions were deleted.`,
  billFoot: "Estimate: your token counts times Anthropic's list prices per model. If you're on a subscription, this is not what you paid.",
  money: 'Where the money went', typeLabels: ['Cache read', 'Cache write', 'Output', 'Input'],
  biggestType: l => `The biggest line? <span style="color:#C8F43A">${l}.</span>`,
  typeNames: ['Re-reading the cache', 'Writing the cache', 'Output', 'Input'],
  outShare: p => `Tokens written by Claude cost the most each, yet they are only ${p}% of the bill.`,
  costly: 'What cost the most', lead: (m, v) => `<span style="color:#FFC53D">${m}</span> leads with ${v}.`,
  skew: (m, a, b) => `${m} did <b>${a}%</b> of your tokens and <b>${b}%</b> of the bill.`,
  vs: 'How you stack up', avg: 'The average developer spends about $13 a day. You:',
  top: p => p <= 50 ? `That puts you in the top ~${p}% of users.` : `That puts you ahead of ~${100 - p}% of users.`,
  vsFoot: "Estimated against Anthropic's published Claude Code benchmark (about $13 a day on average, under $30 for 90% of users). Each dot is 1 in 1,000.",
  end: TK.allYear ? `That's a wrap on ${TK.year}` : "That's a wrap", endLine: span ? `In ${span}.` : TK.allYear ? 'One year.' : 'And counting.',
  endBody: 'To keep a full history next year, set "cleanupPeriodDays": 400 in ~/.claude/settings.json.',
  replay: 'Replay',
  endFoot: g => `Claude Code only, from ${sinceDate} to ${today}. Anthropic list prices per model, not what you paid.${g ? ` ${g} day${g > 1 ? 's' : ''} without token detail (deleted sessions).` : ''}`,
  credit: 'Design adapted from claude-wrapped by Nate Herk',
};
const pctOf = (a, b) => num(b ? a / b * 100 : 0);

// 1. Cover
add({ id: 'cover', theme: 'cream', dur: 0, energy: 0, html: () => `
  <svg class="ring" viewBox="0 0 200 200"><defs><path id="cp" d="M100,100 m-82,0 a82,82 0 1,1 164,0 a82,82 0 1,1 -164,0"/></defs>
  <text fill="${P.cream.ac}"><textPath href="#cp">${t.ring}</textPath></text></svg>
  ${shapes([{k:'flower',x:-18,y:68,w:56,c:P.cream.ac,t:18},{k:'circle',x:72,y:3,w:32,c:'#6C4BFF',t:12}])}
  <div class="content">
    <div class="kicker a" style="--d:.1s">${t.hi(firstName)}</div>
    <div class="h1 a mt1" style="--d:.2s;font-size:19cqw">${t.title}</div>
    <div class="body a mt2" style="--d:.45s;max-width:72cqw">${t.coverBody}</div>
    <div class="spacer"></div>
    <div class="a" style="--d:.7s"><button class="start" id="startBtn"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>${t.go}</button></div>
    <div class="small a mt2" style="--d:.9s">${t.coverSmall}</div>
  </div>` });

// 2. Intro
add({ id: 'intro', theme: 'orange', dur: 6000, energy: 1, html: () => `
  ${shapes([{k:'circle',x:58,y:-6,w:70,c:'#FF8E5E',t:16},{k:'star',x:-10,y:70,w:46,c:'#161412',t:20,r:60},{k:'stripes',x:68,y:74,w:34,c:'#FFF6EA',o:.5}])}
  <div class="content" style="justify-content:center">
    <div class="h1 a" style="--d:.15s">${t.intro1}</div>
    <div class="h3 a mt3" style="--d:1.4s">${t.intro2}</div>
  </div>` });

// 3. Tease
add({ id: 'tok-tease', theme: 'night', dur: 3800, energy: 2, cue: 'riser', html: () => `
  ${shapes([{k:'ring',x:10,y:30,w:80,c:'#FF7AB8',t:8,o:.6},{k:'ring',x:24,y:38,w:52,c:'#6C4BFF',t:10,o:.8}])}
  <div class="content" style="justify-content:center;text-align:center">
    <div class="h2 a" style="--d:.1s">${t.tease1}</div>
    <div class="h2 a mt2" style="--d:1.2s;color:#FF7AB8">${t.tease2(String(Math.round(TOT)).length)}</div>
  </div>` });

// 4. Total
add({ id: 'total', theme: 'pink', dur: 8500, energy: 3, cue: 'impact', html: () => `
  ${shapes([{k:'circle',x:30,y:26,w:100,c:'#FF9ECB',t:16},{k:'star',x:74,y:13,w:20,c:'#161412',r:90}])}
  <div class="content">
    <div class="kicker a" style="--d:.1s">${t.counter}</div>
    <div class="spacer"></div>
    <div class="h2 a" style="--d:.2s">${t.ran}</div>
    <div class="big pop" style="--d:.35s;font-size:${bigSize(bn(TOT))}cqw">${bn(TOT)}</div>
    <div class="h2 a" style="--d:.5s">${bnUnit(TOT)}</div>
    <div class="body a mt2" style="--d:1s">${t.noCache(big(TOT - TK.cacheRead))}</div>
    <div class="spacer"></div>
    <div class="h3 a" style="--d:1.6s">${t.perDay(big(TOT / ADAYS))}</div>
    <div class="body a mt2" style="--d:2.2s">${t.read(t.yrs(years))}</div>
    ${TK.dupRatio > 1.05 ? `<div class="foot a" style="--d:2.6s">${t.statsNote(num(TK.dupRatio, 1))}</div>` : ''}
  </div>` });

// 5. Breakdown by token type
add({ id: 'breakdown', theme: 'sky', dur: 9000, energy: 3, html: () => `
  ${shapes([{k:'circle',x:-14,y:42,w:30,c:'#FFF6EA',o:.55},{k:'grid',x:70,y:4,w:30,c:'#161412',o:.35}])}
  <div class="content">
    <div class="kicker a" style="--d:.1s">${t.hood}</div>
    <div class="h2 a mt1" style="--d:.2s">${t.cachePct(pctOf(TK.cacheRead, TOT))}</div>
    <div class="spacer"></div>
    <div class="tiles">
      <div class="tile a" style="--d:.8s;background:#161412;color:#F3EEE3"><b>${big(TK.cacheRead)}</b><span>${t.tRead}</span><em>cache read</em></div>
      <div class="tile a" style="--d:1s;background:#FFF6EA"><b>${big(TK.cacheWrite)}</b><span>${t.tWrite}</span><em>cache write</em></div>
      <div class="tile a" style="--d:1.2s;background:#E2653A;color:#FFF6EA"><b>${big(TK.output)}</b><span>${t.tOut}</span><em>output</em></div>
      <div class="tile a" style="--d:1.4s;background:rgba(22,20,18,.1)"><b>${big(TK.input)}</b><span>${t.tIn}</span><em>input</em></div>
    </div>
    <div class="foot a" style="--d:2s">${t.cacheFoot}</div>
  </div>` });

// 6. What Claude wrote
{
  const nBooks = Math.max(1, Math.min(36, novels));
  const bookColors = ['#161412','#E2653A','#6C4BFF','#FFF6EA','#FF7AB8','#0F3B2D','#55C6F5'];
  add({ id: 'books', theme: 'lime', dur: 8500, energy: 3, html: () => `
    ${shapes([{k:'half',x:62,y:-6,w:48,c:'#6C4BFF',t:15,o:.85}])}
    <div class="content">
      <div class="kicker a" style="--d:.1s">${t.wrote}</div>
      <div class="h1 a mt1" style="--d:.2s">${t.wroteTok(big(TK.output))}</div>
      <div class="h2 a mt2" style="--d:1.2s">${t.wroteWords(big(words))}</div>
      <div class="spacer"></div>
      <div class="books">${Array.from({ length: nBooks }, (_, i) => `<i style="height:${(nBooks > 18 ? 12 : 18) + (i*37)%(nBooks > 18 ? 8 : 14)}cqw;background:${bookColors[i % bookColors.length]};--d:${(1.8 + i*0.06).toFixed(2)}s"></i>`).join('')}</div>
      <div class="h3 a mt2" style="--d:2.4s">${t.novels(novels)}</div>
      <div class="foot a" style="--d:2.8s">${t.wroteFoot}</div>
    </div>` });
}

// 7. Hungriest model
{
  const top = byTok[0], others = byTok.slice(1, 5);
  const longest = top.name.split(' ').reduce((a, w) => w.length > a.length ? w : a, '');
  add({ id: 'model', theme: 'sun', dur: 9000, energy: 4, cue: 'impact', html: () => `
    ${shapes([{k:'star',x:46,y:4,w:66,c:'#FFFFFF',t:26,r:120,o:.55},{k:'circle',x:-16,y:44,w:34,c:'#6C4BFF'}])}
    <div class="content">
      <div class="kicker a" style="--d:.1s">${t.hungry}</div>
      <div class="big pop" style="--d:.25s;font-size:${bigSize(longest, 40)}cqw;margin-top:4cqw;line-height:.86">${top.name.split(' ').map(esc).join('<br>')}</div>
      <div class="h3 a mt2" style="--d:.8s">${t.modelShare(big(top.tokens), pctOf(top.tokens, TOT))}</div>
      <div class="spacer"></div>
      ${others.length ? `<div class="kicker a" style="--d:1.4s">${t.rest}</div>
      <div class="rank mt1">${others.map((m, i) => `<div class="barrow a" style="${WIDE};--d:${1.5 + i*.15}s"><span class="lab">${i+2}. ${esc(m.name)}</span><span class="track" style="background:rgba(22,20,18,.1)"><span class="fill" data-w="${Math.max(4, m.tokens / top.tokens * 100)}" style="background:#161412"></span></span><span class="val">${big(m.tokens)}</span></div>`).join('')}</div>` : ''}
    </div>` });
}

// 8. Value tease
add({ id: 'value-tease', theme: 'night', dur: 3800, energy: 2, cue: 'riser', html: () => `
  ${shapes([{k:'ring',x:10,y:30,w:80,c:'#FFC53D',t:8,o:.6},{k:'ring',x:24,y:38,w:52,c:'#FF7AB8',t:10,o:.8}])}
  <div class="content" style="justify-content:center;text-align:center">
    <div class="h2 a" style="--d:.1s">${t.vt1}</div>
    <div class="h2 a mt2" style="--d:1.2s;color:#FFC53D">${t.vt2}</div>
  </div>` });

// 9. Value
add({ id: 'value', theme: 'ink', dur: 9000, energy: 4, cue: 'impact', html: () => `
  ${shapes([{k:'star',x:58,y:54,w:46,c:'#FFC53D',t:30,r:180,o:.9},{k:'circle',x:-14,y:60,w:30,c:'#E2653A'}])}
  <div class="content">
    <div class="kicker a" style="--d:.1s">${t.bill}</div>
    <div class="h2 a mt1" style="--d:.2s">${t.worth}</div>
    <div class="big a" style="--d:.5s;color:#FFC53D;font-size:${TK.usd >= 100000 ? 19 : 23}cqw;margin-top:3cqw">${TK.usd < 10 ? usd(TK.usd) : `${FR ? '' : '$'}<span data-count="${Math.round(TK.usd)}">0</span>${FR ? NB + '$' : ''}`}</div>
    <div class="h3 a mt2" style="--d:1.3s">${t.billDay(usd(PER_DAY, 2), ADAYS)}</div>
    ${TK.gapDays && TK.estUsd >= 1 ? `<div class="body a mt2" style="--d:1.8s;color:#FFC53D">${t.gapNote(usd(TK.estUsd), TK.gapDays)}</div>` : ''}
    <div class="spacer"></div>
    <div class="foot a" style="--d:1.8s">${t.billFoot}${TK.cacheWrite ? t.cacheNote(num((TK.share1h || 0) * 100), TK.share1hEstimated && TK.cut) : ''}</div>
  </div>` });

// 10. Where the money went
{
  const types = [[0, TK.byType[2]], [1, TK.byType[3]], [2, TK.byType[1]], [3, TK.byType[0]]].sort((a, b) => b[1] - a[1]);
  const max = types[0][1] || 1;
  add({ id: 'types', theme: 'violet', dur: 9000, energy: 3, html: () => `
    ${shapes([{k:'flower',x:60,y:62,w:56,c:'#C8F43A',t:20,o:.9},{k:'pill',x:-10,y:8,w:30,c:'#FF7AB8',o:.8}])}
    <div class="content">
      <div class="kicker a" style="--d:.1s">${t.money}</div>
      <div class="h2 a mt1" style="--d:.2s">${t.biggestType(t.typeNames[types[0][0]])}</div>
      <div class="rank mt3">${types.map(([k, v], i) => `<div class="barrow a" style="${WIDE};--d:${.8 + i*.15}s"><span class="lab">${t.typeLabels[k]}</span><span class="track" style="background:rgba(255,255,255,.14)"><span class="fill" data-w="${Math.max(2, v / max * 100)}" style="background:${i ? '#FFF8EE' : '#C8F43A'}"></span></span><span class="val">${usd(v)}</span></div>`).join('')}</div>
      <div class="spacer"></div>
      <div class="h3 a" style="--d:1.8s">${t.outShare(pctOf(TK.byType[1], TK.usd))}</div>
    </div>` });
}

// 11. Cost per model
if (byUsd.length > 1) {
  const tl = byUsd.slice(0, 6), max = tl[0].usd || 1;
  add({ id: 'cost-models', theme: 'forest', dur: 9000, energy: 3, html: () => `
    ${shapes([{k:'half',x:66,y:-10,w:46,c:'#FFC53D',t:14,o:.8}])}
    <div class="content">
      <div class="kicker a" style="--d:.1s">${t.costly}</div>
      <div class="h2 a mt1" style="--d:.2s">${t.lead(esc(tl[0].name), usd(tl[0].usd))}</div>
      <div class="spacer"></div>
      <div class="rank">${tl.map((m, i) => `<div class="barrow a" style="${WIDE};--d:${.9 + i*.12}s"><span class="lab">${esc(m.name)}</span><span class="track" style="background:rgba(163,240,196,.12)"><span class="fill" data-w="${Math.max(3, m.usd / max * 100)}" style="background:${i ? '#A3F0C4' : '#FFC53D'}"></span></span><span class="val">${usd(m.usd)}</span></div>`).join('')}</div>
      ${Math.abs(tl[0].tokens / TOT - tl[0].usd / TK.usd) >= .05 ? `<div class="body a mt3" style="--d:1.9s">${t.skew(esc(tl[0].name), pctOf(tl[0].tokens, TOT), pctOf(tl[0].usd, TK.usd))}</div>` : ''}
    </div>` });
}

// 12. Benchmark
{
  const lit = Math.max(1, Math.min(1000, Math.round(topRaw * 10)));
  const ratio = PER_DAY / 13;
  const hero = ratio >= 1.05 ? '×' + num(ratio, 1) : usd(PER_DAY, 2);
  add({ id: 'bench', theme: 'orange', dur: 9000, energy: 4, html: () => `
    <div class="content">
      <div class="kicker a" style="--d:.1s">${t.vs}</div>
      <div class="h2 a mt1" style="--d:.2s">${t.avg}</div>
      <div class="big pop" style="--d:.4s;color:#161412;font-size:${bigSize(hero, 30)}cqw">${hero}</div>
      <div class="h3 a" style="--d:.7s">${t.top(Math.max(1, Math.ceil(topRaw)))}</div>
      <div class="dots mt3 a" style="--d:1s">${Array.from({ length: 1000 }, (_, i) => `<i class="${i < lit ? 'me' : ''}"></i>`).reverse().join('')}</div>
      <div class="spacer"></div>
      <div class="foot a" style="--d:1.6s">${t.vsFoot}</div>
    </div>` });
}

// 13. Outro
add({ id: 'outro', theme: 'cream', dur: 0, energy: 1, html: () => `
  ${shapes([{k:'flower',x:56,y:-8,w:60,c:P.cream.ac,t:18},{k:'circle',x:-12,y:76,w:36,c:'#6C4BFF',t:12}])}
  <div class="content">
    <div class="kicker a" style="--d:.1s">${t.end}</div>
    <div class="h1 a mt1" style="--d:.2s">${bn(TOT)} ${bnUnit(TOT).replace('.', '')}.<br><span style="color:${P.cream.ac}">${usd(TK.usd)}.</span><br>${t.endLine}</div>
    <div class="body a mt2" style="--d:.6s">${t.endBody}</div>
    <div class="spacer"></div>
    <div class="a" style="--d:.9s"><button class="start" id="replayBtn"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>${t.replay}</button></div>
    <div class="foot a" style="--d:1.1s">${t.endFoot(TK.gapDays)}</div>
    <div class="unofficial a" style="--d:1.3s;opacity:.55">${t.credit}</div>
  </div>`,
  enter: el => { el.querySelector('#replayBtn').onclick = e => { e.stopPropagation(); Player.go(1); }; } });

