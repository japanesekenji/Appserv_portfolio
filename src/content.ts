/** The words on the page that come as lists. Headlines and paragraphs live with their sections. */
import {
  BanknoteIcon,
  BookOpenIcon,
  BoxesIcon,
  FactoryIcon,
  HandCoinsIcon,
  KanbanIcon,
  type LucideIcon,
  PackageIcon,
  ShoppingBasketIcon,
  StoreIcon,
} from 'lucide-react';

export type AppId = 'selling' | 'pos' | 'projects' | 'buying' | 'stock' | 'manufacturing' | 'accounting' | 'assets' | 'payroll';

/** The nine apps, in the order the Mission and Vision lists their work. */
export const APPS: { id: AppId; name: string; icon: LucideIcon; line: string; short: string }[] = [
  { id: 'selling', name: 'Selling and CRM', icon: HandCoinsIcon, short: 'Leads to paid invoices', line: 'Leads, quotations, orders, deliveries and invoices follow one customer from hello to paid.' },
  { id: 'pos', name: 'Point of sale', icon: StoreIcon, short: 'Shifts, cash counts, receipts', line: 'Open a shift, scan, take payment. Every sale issues its own numbered invoice.' },
  { id: 'projects', name: 'Projects', icon: KanbanIcon, short: 'Tasks, time and job cost', line: 'Tasks and timesheets on one plan, with the real cost of each job beside it.' },
  { id: 'buying', name: 'Buying', icon: ShoppingBasketIcon, short: 'Orders, receipts and bills', line: 'Order, receipt and bill are matched line by line, so you pay for what arrived.' },
  { id: 'stock', name: 'Stock and warehouse', icon: BoxesIcon, short: 'Every bin, batch and serial', line: 'Every warehouse, batch and serial number, counted from a phone and valued to the centavo.' },
  { id: 'manufacturing', name: 'Manufacturing', icon: FactoryIcon, short: 'Recipes and a live floor', line: 'Bills of materials, work orders and a plant floor that shows each machine as it runs.' },
  { id: 'accounting', name: 'Accounting', icon: BookOpenIcon, short: 'Books, banking, BIR forms', line: 'Receivables, payables, banking and BIR forms, all from the same balanced ledger.' },
  { id: 'assets', name: 'Assets', icon: PackageIcon, short: 'Custody, care, depreciation', line: 'Who holds it, when it is due for care, and what it is worth today.' },
  { id: 'payroll', name: 'HR and payroll', icon: BanknoteIcon, short: 'Payslips with SSS and tax', line: 'Payslips with SSS, PhilHealth, Pag-IBIG and withholding tax already worked out.' },
];

export type SolutionId = 'wholesaler' | 'clinic' | 'distributor';

export const SOLUTIONS: { id: SolutionId; name: string; short: string; line: string; points: string[]; alt: string }[] = [
  {
    id: 'wholesaler',
    name: 'Sari-sari wholesaler',
    short: 'Sacks in, kilos out',
    line: 'Buy by the sack, sell by the kilo, and know the margin on both.',
    points: ['Repack sacks into retail bags and keep the cost right', 'Counter sales and bulk orders draw on the same stock', 'Customer credit with a running statement of account'],
    alt: 'A rice sack with a price card, a sweets jar with a red lid and a crate of bottles in white, in window light',
  },
  {
    id: 'clinic',
    name: 'Clinic',
    short: 'Batches, expiry, calibration',
    line: 'Nothing expired on the shelf. Nothing overdue on the wall.',
    points: ['Batches and expiry dates on every medicine', 'Calibration and maintenance dates for each device', 'Who holds which equipment, with a history'],
    alt: 'A pill bottle, a red and white capsule, a stethoscope and a clipboard in white, in window light',
  },
  {
    id: 'distributor',
    name: 'Growing distributor',
    short: 'Pick, load, deliver',
    line: 'More trucks and more branches, with the same small office.',
    points: ['Pick lists and delivery trips from the day’s orders', 'Reorder levels for each warehouse, not one for all', 'Stock and sales by branch, in one company’s books'],
    alt: 'A white delivery truck with a red star beside a pallet of cartons, one of them red, in window light',
  },
];

export const SERVICES: { name: string; line: string }[] = [
  { name: 'Walk through your process', line: 'We sit with the people who do the work and follow one order from quotation to deposit.' },
  { name: 'Set up your company', line: 'Chart of accounts, warehouses, tax settings, invoice series and who may approve what.' },
  { name: 'Bring your data', line: 'Items, customers, suppliers and opening balances move over from spreadsheets or your old system.' },
  { name: 'Train your team', line: 'Hands-on sessions for each role: counter, warehouse, buying and accounting.' },
  { name: 'Go live and stay close', line: 'We are there for the first cutoff and the first tax filing, and support continues after.' },
];

/** The plan for 2027. Dates follow the Mission and Vision. `months` sets the length on the timeline. */
export const ROADMAP: { when: string; quarter: string; months: number; name: string; line: string }[] = [
  { when: 'January to March', quarter: 'Q1', months: 3, name: 'Another big patch', line: 'Improvements across all nine apps, for the teams already working in them.' },
  { when: 'April to September', quarter: 'Q2 and Q3', months: 6, name: 'AI in Filipino languages', line: 'Ask questions and record transactions in Tagalog, Taglish and other Philippine languages.' },
  { when: 'October to December', quarter: 'Q4', months: 3, name: 'Hosted service', line: 'Sign up and start working. No servers to buy and no IT team to hire.' },
];

/** Word for word from the Mission and Vision. */
export const VALUES: { name: string; line: string }[] = [
  { name: 'Fair price', line: 'Standard features are priced so a small business can say yes.' },
  { name: 'Correct numbers', line: 'Accounting, payroll and POS follow Philippine rules and are reviewed before release.' },
  { name: 'Local first', line: 'We design for Philippine businesses, then grow outside the country.' },
  { name: 'Results over promises', line: 'We judge our work by what is deployed and working for clients.' },
];

/** The questions section. Quick answers (src/answers) uses the same words, found by `id`. */
export const FAQ: { id: string; q: string; a: string }[] = [
  { id: 'start', q: 'When can we start using AppServ?', a: 'Have a call with us and we will set the date together. We look at how your business runs today, agree on what to set up first, and plan the move around your busy days.' },
  { id: 'call', q: 'What happens on the call?', a: 'You take us through one order, from the quotation to the deposit. We follow the same order in AppServ, screen by screen, and answer your questions along the way.' },
  { id: 'in-use', q: 'Is AppServ already in use?', a: 'Yes. Organizations run their daily work on it, and we keep improving it: another big patch is planned for January to March 2027. On the call you see the same system they use.' },
  { id: 'price', q: 'How much does it cost?', a: 'It depends on the size of your team and the apps you need, so we work out the price with you on a call. The commitment behind it is fixed: a standard ERP at a price small and growing businesses can afford.' },
  { id: 'bir', q: 'Does it handle BIR forms?', a: 'Yes. AppServ prepares thirteen BIR forms, including 2307, 2550Q and 1702-RT, plus DAT files such as SLS, SLP and SAWT. You review them and file them yourself, and any figure opens the documents behind it.' },
  { id: 'spreadsheets', q: 'Can we keep using our spreadsheets?', a: 'You can bring them in. Items, customers, suppliers and opening balances import from spreadsheets, and reports export back out. Have your files with you on the call and we will plan the move together.' },
  { id: 'assistant', q: 'Will the assistant really understand Taglish?', a: 'That is the plan for April to September 2027. We are building it to answer questions and take instructions in Tagalog, Taglish and other Philippine languages. The assistant section on this page shows the kind of requests it is being made for.' },
  { id: 'server', q: 'Do we need our own server?', a: 'Tell us on the call what you already have, and we will help you set up the right one. A hosted service, where you sign up and start working, is planned for October to December 2027.' },
];
