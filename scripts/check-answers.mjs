/**
 * Proves that Quick answers finds the right reply. None of these questions is in its own list, so they show how it
 * copes with new ones. Run with: npm run check:answers (add a question in quotes to see what it would say).
 *
 * `right`: the answer it should give, or have among its suggestions. `none`: it should not pretend to know.
 */
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const CASES = {
  price: [
    'Magkano po ito?', 'hm po', 'how much is appserv per month', 'pricing pls', 'Hi! Good morning po, magkano po kaya ang system ninyo para sa maliit na tindahan?', 'magkanu', 'do you have a price list?', 'is it expensive', 'how much for 5 users?', 'may discount ba',
    'Magkano aabutin kung 3 branches', 'what would it cost us', 'san makikita price', 'mura lang ba yan',
    'tanong ko lang po magkano ang system na ito', 'ballpark cost for a 15 person company', 'monthly ba o one time ang bayad',
  ],
  start: [
    'paano po magsimula', 'how do i get started?', 'how long is the setup', 'gaano katagal bago magamit', 'when can we begin', 'ilang araw ang implementation',
    'anong gagawin para makapagsimula', 'how fast can you set it up for us', 'pano mag umpisa',
    'ready na kami, ano ang unang gagawin para mag start', 'how many weeks before we can go live',
  ],
  'in-use': [
    'who are your clients', 'may gumagamit na ba nito', 'can I see customer reviews', 'scam ba to',
    'ilan na clients nyo', 'any testimonials?',
    'sino na ang gumagamit ng AppServ', 'do real companies use this',
  ],
  bir: [
    'Can you make 2550Q?', 'nakakagawa ba ito ng 2307', 'vat return', 'does it compute withholding tax', 'BIR forms po', 'may alphalist ba kayo',
    'kaya ba nito 1702-RT', 'quarterly vat filing', 'gagawa ba ng SLSP',
    'nagge-generate ba ng BIR form 1601EQ', 'can you help with VAT', 'DAT file for alphalist',
  ],
  accredited: [
    'BIR accredited po ba?', 'may permit to use ba kayo', 'is this registered with BIR', 'accreditted by bir?',
    'accredited po ba to sa BIR', 'do you have a CAS permit?',
    'need ba ng PTU para dito', 'BIR approved ba ang invoices',
  ],
  spreadsheets: [
    'pwede mag-import from excel?', 'Can we upload our Excel files', 'excell files', 'we only use google sheets now',
    'nasa excel lahat ng records namin', 'import csv file of products',
    'may existing excel na kami ng items, ma-import ba', 'export to excel',
  ],
  server: [
    'cloud ba ito', 'Is it hosted online or on premise?', 'do we need to buy a server',
    'san naka-host ang system', 'is this cloud-based',
    'kailangan ba namin ng sariling server', 'pwede ba i-install sa office server namin',
  ],
  what: [
    'what is this po', 'ano po ba ang AppServ?', 'What does your company do? what do you do', 'ano to',
    'ano po ba to', 'so how does it work?',
    'ano po ba talaga itong AppServ', 'what is ERP',
  ],
  apps: [
    'ano po ang features', 'What modules are included?', 'list all modules pls',
    'anong features meron', 'does it include project management',
  ],
  small: [
    'pwede po ba sa maliit na business', 'is this good for startups?', 'I am a solo entrepreneur, ok ba ito',
    'maliit lang po business namin', 'is it only for big companies?',
    'tatlo lang kami sa negosyo, pwede ba', 'small business owner here, is this for me',
  ],
  wholesaler: [
    'may sari-sari store po ako', 'I own a grocery store', 'wholesale po kami ng bigas', 'pwede sa hardware?',
    'mini grocery sa probinsya', 'nagbebenta kami per sako at per kilo',
    'nagtitinda ako ng bigas at mantika', 'may ukay ukay ako', 'I sell on shopee',
  ],
  clinic: [
    'pwede ba sa clinic?', 'I have a small dental clinic', 'drugstore po business namin', 'does it keep patient records',
    'veterinary clinic po', 'track medicine expiration dates',
    'for my derma clinic', 'botika owner here',
  ],
  distributor: [
    'we are a distributor of beverages', 'may delivery trucks kami',
    'nagdedeliver kami sa mga tindahan', 'route and delivery planning for trucks',
    'LPG dealer po kami', 'nagha-hatid kami ng softdrinks',
  ],
  manufacturing: [
    'may pabrika kami ng tsinelas', 'can it do bill of materials?', 'we manufacture soap',
    'small factory in Laguna', 'costing ng produksyon',
    'gumagawa kami ng tinapay', 'we have a food processing plant',
  ],
  'other-business': [
    'pwede ba sa restaurant', 'Is this ok for a milk tea shop?', 'I have a construction company', 'for school po',
    'okay ba sa hotel?', 'car wash and laundry business',
    'may computer shop ako', 'pwede po ba sa carwash', 'para sa coop namin',
  ],
  pos: [
    'may POS po ba?', 'does it have point of sale', 'nagpiprint ba ng resibo', 'can cashiers use it',
    'cashier system', 'nag-iissue ba ng official receipt',
    'kailangan ko ng cash register', 'may resibo ba bawat benta',
  ],
  stock: [
    'inventory po', 'can you monitor stocks in the warehouse', 'invetory system', 'may bodega po kami, kaya ba i-monitor', 'pag-track ng serial numbers',
    'nawawala stocks ko lagi', 'can i do a stock count using phone', 'lot and batch numbers',
    'laging kulang ang stock namin', 'how do I know when to reorder', 'inventory lang ang kailangan ko',
  ],
  accounting: [
    'may accounting po ba', 'can it make a balance sheet', 'how about bookkeeping?', 'bank recon',
    'will my accountant be able to use this', 'income statement at balance sheet',
    'auto ba ang journal entries', 'profit and loss report',
  ],
  payroll: [
    'may payroll po ba', 'how about SSS and Philhealth', 'compute sweldo ng employees', 'does it support biometrics',
    '13th month pay computation', 'may DTR ba',
    'may payslip ba para sa staff', 'overtime and holiday pay',
  ],
  branches: [
    'We have 3 branches', 'pwede ba sa maraming branch', 'multi-branch po',
    'dalawa branches namin sa Cebu at Davao', 'can each store have its own stock',
    'main office at 2 branch kami', 'transfer items between branches',
  ],
  training: [
    'may training po ba', 'mahirap po ba gamitin?', 'who will teach my staff? do you train',
    'hindi marunong sa computer staff ko, may turo ba kayo', 'is it user friendly?',
    'how will my team learn this', 'may tutorial video ba',
  ],
  support: [
    'may after sales support ba', 'paano kung magka-problema', 'what if there is an error',
    'sino tatawagan pag may problema sa system', 'do you give technical support',
    'may tutulong ba kapag nag error', '24/7 support?',
  ],
  access: [
    'is my data secure?', 'safe ba data namin', 'pwede ba limitahan ang access ng staff', 'do you have backups',
    'makikita ba ng staff ang kita ko', 'data privacy po',
    'pwede bang hindi makita ng cashier ang cost', 'paano kung ma-hack',
  ],
  devices: [
    'works on phone? android', 'pwede po ba sa cellphone', 'do I need to install something', 'can i use my ipad',
    'compatible ba sa iphone', 'anong printer ang pwede',
    'does it run on a Mac', 'may app ba sa play store',
  ],
  internet: [
    'pwede ba offline', 'paano kung walang internet', 'does it need internet connection',
    'laging brownout samin', 'mabagal wifi namin',
    'mahina ang signal sa bodega', 'gagana ba kahit walang internet',
  ],
  switch: [
    'we are using quickbooks now', 'can I migrate from Xero?', 'odoo vs appserv',
    'lilipat kami galing sa lumang system', 'why choose you over SAP',
    'SAP Business One user kami ngayon', 'mano-mano pa ang listahan namin',
  ],
  custom: [
    'pwede ba i-customize', 'do you have an API', 'can you add a feature for us',
    'can this connect with shopify', 'pwede ba magdagdag ng custom field',
    'pwede bang dagdagan ng feature', 'integration with our online store',
  ],
  trial: [
    'may free trial po ba?', 'libre ba ito', 'pwede po ba ma-try',
    'can I test it for free', 'saan mag sign up',
    'pwede ba subukan bago bumili', 'demo account po',
  ],
  roadmap: [
    'what are your future plans', 'any upcoming updates?',
    'ano bago next year', 'whats next for appserv',
    'what will you add next year', 'kailan ang next update',
  ],
  demo: [
    'pa-demo po', 'I want to schedule a demo', 'interested po ako',
    'can you show me a demo', 'gusto ko makita paano gumagana, pa-schedule',
    'how can I book', 'gusto ko po magpa-schedule ng presentation',
  ],
  person: [
    'contact number po', 'can I talk to a real human please', 'may fb page ba kayo', 'pwede ba kayo tawagan',
    'ano email nyo', 'I need to speak with someone from sales',
    'may viber po ba kayo', 'I want to talk to someone',
  ],
  location: [
    'saan po office nyo', 'where are you located', 'taga manila ba kayo',
    'nasa pinas ba kayo', 'do you have an office in Quezon City',
    'nasa Cebu po ako, pwede ba kayo dito', 'where is your company from',
  ],
  assistant: [
    'may AI ba ito', 'can it understand bisaya', 'when is the AI coming',
    'nakakaintindi ba ng tagalog yung system', 'is there artificial intelligence',
    'meron bang AI', 'pwede bang kausapin sa Tagalog ang system',
  ],
  bot: [
    'are you a robot?', 'tao ka po ba?', 'is this AI?',
    'chatbot ba to', 'sino ka po',
    'are you human?', 'AI ba to',
  ],
  assets: [
    'track company laptops and equipment', 'depreciation of fixed assets',
    'pag-monitor ng mga sasakyan ng company', 'who is holding which tool',
  ],
  buying: [
    'purchase order po', 'can we manage suppliers',
    'ordering from vendors', 'supplier bills matching',
    'approval ng purchase order',
  ],
  selling: [
    'do you have CRM', 'quotation maker', 'utang ng mga customer ko',
    'send invoice to client', 'naniningil ng utang',
    'paano mag-invoice ng customer', 'listahan ng may utang',
  ],
  none: [
    'asdfgh', 'who won the basketball game last night', 'recipe for adobo please teach me to cook', 'hiring po ba kayo', 'weather tomorrow', 'I love you', 'kwento mo sa pagong', 'capital of france',
    'ano ulam', 'pautang naman ng 5k', 'tell me a joke', 'how to lose weight', 'sino presidente', 'lorem ipsum dolor',
    'may bakante po bang trabaho', 'kumain ka na ba', 'play a song', 'xoxo', 'best phone to buy 2026',
  ],
  greeting: [
    'hi', 'Hello po!', 'good morning',
    'hey', 'magandang hapon po',
    'hello po magandang umaga',
  ],
  thanks: [
    'thank you po', 'salamat!', 'ok thanks',
    'ty', 'maraming salamat po',
    'ok po salamat',
  ],
};

const root = fileURLToPath(new URL('..', import.meta.url));
const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { ANSWERS, STARTERS } = await vite.ssrLoadModule('/src/answers/answers.ts');
  const { SAME, SMALL } = await vite.ssrLoadModule('/src/answers/words.ts');
  const { find } = await vite.ssrLoadModule('/src/answers/match.ts');
  const { render } = await vite.ssrLoadModule('/src/entry-server.tsx');
  const say = (found) => (found.kind === 'answer' ? found.answer.id : found.kind === 'choose' ? `${found.answers.map((one) => one.id).join(' / ')}?` : found.kind) + (found.score ? ` (${found.score.toFixed(2)})` : '');

  const own = process.argv.slice(2);
  if (own.length) {
    for (const question of own) console.log(`${question} -> ${say(find(question))}`);
  } else {
    const problems = [];
    const ids = new Set(ANSWERS.map((one) => one.id));
    if (ids.size !== ANSWERS.length) problems.push('two answers share an id');
    const page = render();
    for (const one of ANSWERS) {
      for (const id of one.next ?? []) if (!ids.has(id) || id === one.id) problems.push(`${one.id}: next "${id}" is wrong`);
      if (one.link && !page.includes(`id="${one.link.href.slice(1)}"`)) problems.push(`${one.id}: nothing on the page is called ${one.link.href}`);
      for (const ask of [one.q, ...one.asks]) {
        const found = find(ask);
        const got = found.kind === 'answer' ? [found.answer.id] : found.kind === 'choose' ? found.answers.map((it) => it.id) : [];
        if (!got.includes(one.id)) problems.push(`${one.id}: its own "${ask}" gives ${say(found)}`);
      }
    }
    for (const id of STARTERS) if (!ids.has(id)) problems.push(`starter "${id}" is wrong`);
    const groups = new Map();
    for (const [name, words] of Object.entries(SAME)) {
      for (const word of [name, ...words]) {
        if (groups.has(word) && groups.get(word) !== name) problems.push(`"${word}" is in both ${groups.get(word)} and ${name}`);
        if (SMALL.has(word)) problems.push(`"${word}" is in ${name} and in SMALL`);
        groups.set(word, name);
      }
    }

    let [direct, offered, missed] = [0, 0, 0];
    for (const [right, questions] of Object.entries(CASES)) {
      for (const question of questions) {
        const found = find(question);
        const plain = !ids.has(right);
        if (plain ? found.kind === right : found.kind === 'answer' && found.answer.id === right) direct += 1;
        else if (!plain && found.kind === 'choose' && found.answers.some((one) => one.id === right)) offered += 1;
        else {
          missed += 1;
          console.log(`miss  ${right}: "${question}" gives ${say(found)}`);
        }
      }
    }
    const all = direct + offered + missed;
    console.log(`${all} questions. Answered at once ${direct}, among the suggestions ${offered}, missed ${missed}.`);
    if (missed / all > 0.05) problems.push('more than 1 question in 20 was missed');
    for (const problem of problems) console.log(`FAIL  ${problem}`);
    console.log(problems.length ? '' : `\nAll ${ANSWERS.length} answers can be found, and every link has a place to go`);
    if (problems.length) process.exitCode = 1;
  }
} finally {
  await vite.close();
}
