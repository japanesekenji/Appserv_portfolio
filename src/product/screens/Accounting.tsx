import { peso } from '@/lib/money';

import { COMPANY, MONTHS, TODAY } from '../data';
import { FlowChart } from '../FlowChart';
import { Card, FakeButton, Linkish, PageHeader, ProportionBar, Stat, StatStrip } from '../kit';

const now = MONTHS.at(-1)!;
const AGES = [
  { label: 'Not yet due', pesos: 301_480, tone: 'success' },
  { label: '1 to 30 days late', pesos: 118_240, tone: 'neutral' },
  { label: '31 to 60 days late', pesos: 46_600, tone: 'warning' },
  { label: 'More than 60 days late', pesos: 20_000, tone: 'danger' },
] as const;
const RECEIVABLE = AGES.reduce((sum, age) => sum + age.pesos, 0);

export function Accounting() {
  return (
    <div className="flex flex-col gap-4 @2xl/window:gap-6">
      <PageHeader title="Accounting" description={`${COMPANY} · figures as of ${TODAY}`}>
        <FakeButton>General ledger</FakeButton>
        <FakeButton primary>New journal entry</FakeButton>
      </PageHeader>
      <StatStrip>
        <Stat tight label="Receivable" value={peso(RECEIVABLE * 100)} />
        <Stat tight label="Payable" value={peso(31_276_000)} />
        <Stat tight label="Cash and bank" value={peso(74_290_550)} />
        <Stat tight label="Sales this month" value={peso(now.sales)} />
        <Stat tight label="Purchases this month" value={peso(now.purchases)} />
      </StatStrip>
      <div className="grid gap-4 @2xl/window:gap-6 @4xl/window:grid-cols-[1.75fr_1fr]">
        <Card title="Sales and purchases" description="Before VAT, by posting date">
          <FlowChart
            first="sales"
            second="purchases"
            labels={{ first: 'Sales', second: 'Purchases', net: 'Sales less purchases', short: ['sales', 'purchases'], caption: 'Sales and purchases by month' }}
            tall="h-40 @2xl/window:h-56"
          />
        </Card>
        <Card title="Receivables by age" action={<span className="text-sm"><Linkish>View all</Linkish></span>}>
          <ProportionBar
            label="Receivables by age"
            segments={AGES.map((age) => ({ label: age.label, share: (age.pesos / RECEIVABLE) * 100, value: peso(age.pesos * 100), tone: age.tone }))}
          />
        </Card>
      </div>
    </div>
  );
}
