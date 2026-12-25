/**
 * What Quick answers knows. It shows these words exactly as they are written here and never makes up its own.
 *
 * To teach it a new way of asking, add the question to `asks`, the way people type it, in English or Taglish. Spelling
 * and small words do not matter. To add an answer, add an entry. Then run `npm run check:answers`.
 */
import { site } from '@/config/site';
import { APPS, FAQ, ROADMAP } from '@/content';

export interface Answer {
  id: string;
  /** The question as it is shown in lists. */
  q: string;
  a: string;
  /** Other ways to ask it. */
  asks: string[];
  /** The part of the page that says more. */
  link?: { label: string; href: string };
  /** What people tend to ask next. */
  next?: string[];
}

const faq = (id: string) => {
  const { q, a } = FAQ.find((one) => one.id === id)!;
  return { id, q, a };
};
const list = new Intl.ListFormat('en');

export const ANSWERS: Answer[] = [
  /* ---- the same words as the questions section ---- */
  {
    ...faq('price'),
    asks: ['how much', 'magkano po', 'price list', 'magkano ang monthly', 'magkano per user', 'is there a one time payment or subscription', 'pwede ba installment', 'do you have packages or plans', 'mahal ba', 'can you send a price', 'magkano ang setup fee', 'what does it cost for ten users'],
    link: { label: 'Ask for a price', href: '#contact' },
    next: ['small', 'trial', 'start'],
  },
  {
    ...faq('start'),
    asks: ['how do we start', 'paano magsimula', 'gaano katagal ang setup', 'how long does it take to set up', 'kailan pwede magsimula', 'how soon can we go live', 'gusto ko na magsimula', 'what are the steps to start', 'how long is the implementation'],
    link: { label: 'Book a call', href: '#contact' },
    next: ['call', 'price', 'spreadsheets'],
  },
  {
    ...faq('call'),
    asks: ['what will we talk about on the call', 'ano ang mangyayari sa call', 'how long is the call', 'what should I prepare for the demo', 'ano ang kailangan ihanda sa demo'],
    link: { label: 'Book a call', href: '#contact' },
    next: ['start', 'price'],
  },
  {
    ...faq('in-use'),
    asks: ['who uses appserv', 'sino ang gumagamit nito', 'may clients na ba kayo', 'how many customers do you have', 'is this live', 'gumagana na ba ito', 'do you have reviews or references', 'legit ba ito', 'tapos na ba ang system'],
    link: { label: 'See the plan for 2027', href: '#roadmap' },
    next: ['what', 'roadmap'],
  },
  {
    ...faq('bir'),
    asks: ['can it generate bir forms', 'may bir forms ba', 'does it do vat returns', '2550q', '2307', 'withholding tax', 'alphalist and dat files', 'sls slp', 'pwede ba sa tax filing', 'can it file our taxes', 'income tax return 1702'],
    link: { label: 'Open a sample 2550Q', href: '#bir' },
    next: ['accredited', 'accounting'],
  },
  {
    ...faq('spreadsheets'),
    asks: ['can I import from excel', 'pwede ba mag import ng excel', 'google sheets', 'upload csv', 'naka excel lang kami ngayon', 'can I export reports to excel'],
    link: { label: 'How we move your data', href: '#services' },
    next: ['switch', 'start'],
  },
  {
    ...faq('assistant'),
    q: 'Is there an AI assistant?',
    asks: ['does it have ai', 'may ai ba', 'will it understand taglish', 'pwede ba magtanong sa tagalog', 'chatgpt', 'can I talk to the system in filipino', 'artificial intelligence', 'when is the ai assistant coming'],
    link: { label: 'See what it is being built for', href: '#assistant' },
    next: ['roadmap', 'bot'],
  },
  {
    ...faq('server'),
    asks: ['is it cloud based', 'cloud ba ito', 'where is it hosted', 'pwede ba on premise', 'do you offer hosting', 'can we install it in our office', 'saan naka host', 'what are the server requirements', 'is it saas'],
    link: { label: 'See the plan for 2027', href: '#roadmap' },
    next: ['devices', 'internet'],
  },

  /* ---- what it is ---- */
  {
    id: 'what',
    q: 'What is AppServ?',
    a: 'AppServ is an ERP for Philippine businesses: one system for your accounting, stock, selling, point of sale and more. You record something once, and every part of the business works from that same record.',
    asks: ['what is appserv', 'ano ang appserv', 'what do you do', 'ano ito', 'what is an erp', 'ano ang erp', 'explain your product', 'para saan ito', 'how does it work', 'paano ito gumagana'],
    link: { label: 'Follow one sale through it', href: '#one-sale' },
    next: ['apps', 'small', 'price'],
  },
  {
    id: 'apps',
    q: 'What does it include?',
    a: `Nine apps that share one set of records: ${list.format(APPS.map((app) => app.name))}. On a call we agree which ones to set up first.`,
    asks: ['what are the features', 'ano ang mga features', 'list of modules', 'ano ang kasama', 'what can it do', 'ano ang kaya nitong gawin', 'which apps are there', 'does it have project management', 'ilan ang modules'],
    link: { label: 'See the nine apps', href: '#apps' },
    next: ['stock', 'accounting', 'pos'],
  },
  {
    id: 'small',
    q: 'Is it for a small business like mine?',
    a: 'Yes. AppServ is made for small and growing businesses in the Philippines, with standard features at a price they can afford. Tell us how many people you have and how you work today, and we will see together whether it fits.',
    asks: ['is it good for small business', 'pwede ba sa maliit na negosyo', 'maliit lang ang negosyo ko', 'we are only three people', 'for startups', 'bagong negosyo pa lang ako', 'msme', 'is it only for big companies', 'okay ba ito sa negosyo ko', 'pang malaking company lang ba'],
    link: { label: 'See who it is for', href: '#solutions' },
    next: ['price', 'wholesaler', 'start'],
  },

  /* ---- kinds of business ---- */
  {
    id: 'wholesaler',
    q: 'Does it work for a store or wholesaler?',
    a: 'Yes. You can buy by the sack and sell by the kilo, and see the margin on both. Counter sales and bulk orders draw on the same stock, and each customer on credit has a running statement of account.',
    asks: ['sari sari store', 'may tindahan ako', 'grocery', 'retail shop', 'wholesale business', 'pwede ba sa mini mart', 'pakyawan', 'bigasan', 'hardware store', 'can I sell per kilo and per sack', 'tingi', 'pautang sa customer', 'online seller shopee lazada'],
    link: { label: 'See the wholesaler', href: '#solution-wholesaler' },
    next: ['pos', 'stock', 'price'],
  },
  {
    id: 'clinic',
    q: 'Can a clinic or pharmacy use it?',
    a: 'Yes, for stock, equipment and the books: batches and expiry dates on every medicine, calibration and maintenance dates for each device, and who holds which equipment. Patient records are not one of the nine apps.',
    asks: ['clinic', 'may clinic ako', 'pwede ba sa clinic', 'hospital', 'botika', 'pharmacy', 'drugstore', 'dental clinic', 'medical supplies', 'expiry of medicines', 'expired na gamot', 'patient records', 'laboratory equipment calibration'],
    link: { label: 'See the clinic', href: '#solution-clinic' },
    next: ['stock', 'assets', 'price'],
  },
  {
    id: 'distributor',
    q: 'Does it work for a distributor?',
    a: 'Yes. Pick lists and delivery trips come from the day’s orders, each warehouse has its own reorder levels, and stock and sales are kept by branch in one company’s books.',
    asks: ['distributor', 'distribution business', 'we deliver to stores', 'may mga truck kami', 'delivery trips', 'logistics', 'trucking', 'pick list and packing', 'nagde deliver kami', 'delivery tracking'],
    link: { label: 'See the distributor', href: '#solution-distributor' },
    next: ['branches', 'stock', 'price'],
  },
  {
    id: 'manufacturing',
    q: 'Can it run our production?',
    a: 'Yes. Bills of materials hold your recipes, work orders move them through the floor, and a live plant screen shows each machine as it runs. The cost of what you make goes into the same books.',
    asks: ['manufacturing', 'factory', 'pabrika', 'production planning', 'bill of materials', 'gumagawa kami ng produkto', 'recipe costing', 'work orders', 'bakery', 'food manufacturing', 'pagawaan'],
    link: { label: 'See Manufacturing', href: '#app-manufacturing' },
    next: ['stock', 'accounting'],
  },
  {
    id: 'other-business',
    q: 'What if my kind of business is not listed?',
    a: 'Tell us how one order moves through your business, from the first request to the payment. On a call we follow that order in AppServ with you, and you will see where it fits and where it does not.',
    asks: ['restaurant', 'kainan', 'coffee shop', 'milk tea', 'carinderia', 'salon', 'spa', 'hotel', 'resort', 'school', 'construction company', 'contractor', 'real estate', 'farm', 'piggery', 'gym', 'printing shop', 'laundry shop', 'car repair shop', 'cooperative', 'church', 'lending', 'travel agency', 'my industry is different', 'iba ang negosyo ko', 'service business'],
    link: { label: 'Tell us about it', href: '#contact' },
    next: ['apps', 'small', 'custom'],
  },

  /* ---- the work ---- */
  {
    id: 'pos',
    q: 'Is there a point of sale?',
    a: 'Yes. Open a shift, scan, take the payment, and count the cash at the end. Every sale issues its own numbered invoice and updates the stock and the books at the same moment. You can ring up a sample sale on this page.',
    asks: ['pos', 'may pos ba', 'cash register', 'cashier', 'kahera', 'does it print receipts', 'resibo', 'official receipt', 'sales invoice printing', 'barcode scanning at the counter', 'gcash payment sa counter', 'end of day cash count'],
    link: { label: 'Ring up a sale', href: '#one-sale' },
    next: ['devices', 'stock', 'bir'],
  },
  {
    id: 'stock',
    q: 'Can it track our stock?',
    a: 'Yes. Every warehouse, batch and serial number is tracked and valued to the centavo. You can count from a phone, and reorder levels show what to buy before it runs out.',
    asks: ['inventory', 'inventory management', 'may inventory ba', 'monitoring ng stocks', 'warehouse management', 'bodega', 'imbentaryo', 'stock count', 'low stock alert', 'nauubusan kami ng stock', 'serial numbers', 'batch tracking', 'fifo', 'nawawalang stock'],
    link: { label: 'See Stock and warehouse', href: '#app-stock' },
    next: ['branches', 'buying', 'pos'],
  },
  {
    id: 'accounting',
    q: 'Does it do the accounting?',
    a: 'Yes. Receivables, payables and banking all sit on one balanced ledger, and sales, purchases and stock post to it as they happen. BIR forms are built from that same ledger, so your accountant works from the same figures.',
    asks: ['accounting', 'bookkeeping', 'may accounting ba', 'financial statements', 'balance sheet and income statement', 'general ledger', 'accounts receivable', 'accounts payable', 'bank reconciliation', 'journal entries', 'can my accountant use it', 'para sa accountant', 'profit and loss', 'kita at gastos'],
    link: { label: 'See Accounting', href: '#app-accounting' },
    next: ['bir', 'spreadsheets'],
  },
  {
    id: 'selling',
    q: 'Can it handle orders and customer credit?',
    a: 'Yes. Orders, deliveries and invoices follow one customer through to payment, with a running statement of account. If you work with leads or quotations, tell us how, and we will go through that part with you on the call.',
    asks: ['sales orders', 'invoicing', 'send invoices to customers', 'crm', 'leads', 'quotation', 'customer credit limit', 'utang ng customer', 'overdue customers', 'collections', 'statement of account', 'sales tracking', 'pagsingil'],
    link: { label: 'See Selling', href: '#app-selling' },
    next: ['pos', 'accounting'],
  },
  {
    id: 'buying',
    q: 'Can it handle our purchases?',
    a: 'Yes. The order, the receipt and the supplier’s bill are matched line by line, so you pay for what arrived.',
    asks: ['purchase orders', 'purchasing', 'supplier management', 'pagbili sa supplier', 'procurement', 'supplier bills', 'po approval', 'vendor'],
    link: { label: 'See Buying', href: '#app-buying' },
    next: ['stock', 'accounting'],
  },
  {
    id: 'assets',
    q: 'Can it track equipment and assets?',
    a: 'Yes. For each asset you see who holds it, when it is due for care, and what it is worth today.',
    asks: ['asset management', 'fixed assets', 'depreciation', 'equipment tracking', 'maintenance schedule', 'mga gamit ng company', 'sino ang may hawak ng laptop', 'vehicles', 'tools'],
    link: { label: 'See Assets', href: '#app-assets' },
    next: ['accounting', 'stock'],
  },
  {
    id: 'payroll',
    q: 'Is there payroll?',
    a: 'HR and payroll is one of the nine apps. Pay rules differ from company to company, so tell us how many people you have and how often you pay them, and we will go through what it covers with you on the call.',
    asks: ['payroll', 'may payroll ba', 'sweldo', 'payslip', 'sss philhealth pagibig', '13th month', 'attendance', 'biometrics', 'time keeping', 'hr system', 'employees', 'empleyado', 'leave and overtime'],
    link: { label: 'Ask about payroll', href: '#contact' },
    next: ['apps', 'call'],
  },
  {
    id: 'branches',
    q: 'Can we use it in more than one branch?',
    a: 'Yes. Stock and sales are kept by branch in one company’s books, and each warehouse has its own reorder levels.',
    asks: ['multiple branches', 'may tatlong branch kami', 'several stores', 'marami kaming branch', 'multi branch', 'different locations', 'dalawang tindahan', 'transfer stock between branches', 'multiple companies', 'franchise'],
    link: { label: 'See the distributor', href: '#solution-distributor' },
    next: ['stock', 'access', 'price'],
  },

  /* ---- living with it ---- */
  {
    id: 'accredited',
    q: 'Is AppServ accredited by the BIR?',
    a: 'AppServ is not affiliated with the BIR. It prepares your forms and numbered invoices, and you review and file them yourself. If your business has to register its system with the BIR, bring that to the call and we will go through what you need.',
    asks: ['bir accredited', 'accredited ba kayo ng bir', 'bir registered', 'permit to use', 'cas registration', 'is it approved by bir', 'eopt compliant', 'may ptu ba', 'bir accreditation number'],
    link: { label: 'Ask us about it', href: '#contact' },
    next: ['bir', 'pos'],
  },
  {
    id: 'training',
    q: 'Will you train our team?',
    a: 'Yes. We run hands-on sessions for each role: counter, warehouse, buying and accounting.',
    asks: ['do you offer training', 'may training ba', 'tuturuan nyo ba kami', 'is it easy to use', 'mahirap ba gamitin', 'hindi kami techie', 'user manual', 'paano matutunan', 'my staff are not good with computers'],
    link: { label: 'See how we work with you', href: '#services' },
    next: ['support', 'start'],
  },
  {
    id: 'support',
    q: 'What help do we get after we go live?',
    a: 'We are there for your first cutoff and your first tax filing, and support continues after that.',
    asks: ['support', 'may support ba', 'customer service', 'after sales', 'what if there is a problem', 'paano pag nagka problema', 'sino ang tutulong', 'technical support', 'pag nasira ang system', 'maintenance and updates', 'bug'],
    link: { label: 'See how we work with you', href: '#services' },
    next: ['training', 'person'],
  },
  {
    id: 'access',
    q: 'Who can see our data?',
    a: 'You decide. Each person gets a role with its own permissions, access can be limited to certain warehouses, and AppServ keeps a history of changes. We agree on backups with you when we set up your system.',
    asks: ['is our data safe', 'secure ba', 'security', 'ligtas ba ang data namin', 'user permissions', 'can I limit what my staff can see', 'user roles', 'data privacy', 'backup', 'audit trail', 'sino ang nag edit', 'baka ma hack', 'who owns the data'],
    link: { label: 'Ask us about it', href: '#contact' },
    next: ['server', 'branches'],
  },
  {
    id: 'devices',
    q: 'What devices does it run on?',
    a: 'AppServ opens in a web browser, so there is nothing to install on each computer, and stock can be counted from a phone. Before you buy a printer or scanner, tell us the model on the call.',
    asks: ['does it work on mobile', 'pwede ba sa cellphone', 'android app', 'iphone', 'ipad or tablet', 'may mobile app ba', 'mac or windows', 'what computer do we need', 'receipt printer', 'barcode scanner', 'do we need to install or download anything', 'laptop'],
    link: { label: 'See Stock on a phone', href: '#app-stock' },
    next: ['server', 'internet', 'pos'],
  },
  {
    id: 'internet',
    q: 'Does it need the internet?',
    a: 'AppServ opens in a web browser that has to reach your server. If your connection is slow or often down, tell us on the call so we can plan the setup around it.',
    asks: ['does it work offline', 'pwede ba offline', 'walang internet', 'mahina ang internet namin', 'what if internet is down', 'brownout', 'kailangan ba ng wifi', 'slow connection'],
    link: { label: 'Tell us about your setup', href: '#contact' },
    next: ['server', 'devices'],
  },
  {
    id: 'switch',
    q: 'Can we move from the system we use now?',
    a: 'Yes. Items, customers, suppliers and opening balances move over from spreadsheets or your old system. Tell us which one you use, and we will plan the move around your busy days.',
    asks: ['we use quickbooks', 'galing kami sa quickbooks', 'migrate from xero', 'compared to odoo', 'difference with sap', 'lipat ng system', 'migrate our data', 'data migration', 'may existing system na kami', 'switch from another software', 'better than zoho', 'peachtree', 'manual pa kami', 'notebook lang gamit namin'],
    link: { label: 'How we move your data', href: '#services' },
    next: ['spreadsheets', 'start', 'training'],
  },
  {
    id: 'custom',
    q: 'Can you change it to fit how we work?',
    a: 'AppServ is a standard system, which is how the price stays fair. We set up your accounts, warehouses, tax settings, invoice series and approvals for your company. If you need something beyond that, bring it to the call.',
    asks: ['can you customize', 'customization', 'pwede ba ipa customize', 'custom features', 'can you add a feature', 'pwede ba magpagawa ng app', 'api integration', 'connect to our website', 'custom reports', 'pwede ba baguhin'],
    link: { label: 'Tell us what you need', href: '#contact' },
    next: ['apps', 'price'],
  },
  {
    id: 'trial',
    q: 'Is there a free trial?',
    a: 'There is no trial to sign up for yet. You can try the working previews on this page, and on a call we follow one of your own orders through AppServ.',
    asks: ['free trial', 'pwede ba i try muna', 'may free version ba', 'libre ba', 'test account', 'can I try it first', 'sample login', 'pa try', 'how do I sign up', 'create an account'],
    link: { label: 'Ring up a sample sale', href: '#one-sale' },
    next: ['demo', 'price'],
  },
  {
    id: 'roadmap',
    q: 'What is coming in 2027?',
    a: `${ROADMAP.map((step) => `${step.when}: ${step.name}.`).join(' ')} The dates are our plan for the year.`,
    asks: ['roadmap', 'what is next', 'future plans', 'upcoming features', 'ano ang bago sa 2027', 'when is the next update', 'kailan ang susunod na update', 'new features'],
    link: { label: 'See the plan', href: '#roadmap' },
    next: ['assistant', 'server'],
  },

  /* ---- reaching a person ---- */
  {
    id: 'demo',
    q: 'How do I book a demo?',
    a: 'Fill in the form at the end of this page. Your email app opens with the message ready, you press send, and we reply to set up the call.',
    asks: ['book a demo', 'pa demo', 'schedule a demo', 'gusto ko ng demo', 'pwede ba magpa demo', 'show me how it works', 'set an appointment', 'book a call', 'paano mag book', 'I want to see it', 'interested ako'],
    link: { label: 'Book a demo', href: '#contact' },
    next: ['call', 'price'],
  },
  {
    id: 'person',
    q: 'How do I reach a person?',
    a: `Email us at ${site.email}, or fill in the form at the end of this page, and someone from AppServ will reply.`,
    asks: ['contact number', 'talk to a human', 'may makausap ba na tao', 'phone number', 'email address', 'paano kayo makontak', 'facebook page', 'messenger', 'viber', 'pwede tumawag', 'talk to sales', 'customer representative', 'can someone call me'],
    link: { label: 'Go to the form', href: '#contact' },
    next: ['demo', 'location'],
  },
  {
    id: 'location',
    q: 'Where are you based?',
    a: 'AppServ is made in the Philippines, for businesses here. Tell us where yours is when you write to us, and we will arrange the call from there.',
    asks: ['where is your office', 'saan ang office nyo', 'taga saan kayo', 'location', 'address', 'are you in manila', 'may office ba kayo sa cebu', 'do you serve davao', 'nationwide ba', 'can we visit you', 'filipino company ba kayo', 'who made this'],
    link: { label: 'About the company', href: '#company' },
    next: ['person', 'demo'],
  },
  {
    id: 'bot',
    q: 'Am I talking to a person or an AI?',
    a: 'Neither. Quick answers finds the closest reply in a list our team keeps, so it only knows what is on that list. What you type stays in your browser.',
    asks: ['are you a bot', 'are you ai', 'robot ka ba', 'tao ka ba', 'are you a real person', 'who are you', 'sino ka', 'is this chatgpt', 'ai ka ba', 'do you save my messages'],
    next: ['person', 'assistant'],
  },
];

/** Offered before anything is asked. */
export const STARTERS = ['price', 'small', 'bir', 'spreadsheets', 'start'];

export const answerOf = (id: string) => ANSWERS.find((one) => one.id === id)!;
