/** The demo request, written on the bare half of the wall in the banner render. */
import clsx from 'clsx';
import { type ComponentProps, type FormEvent, useId, useState } from 'react';

import { Button } from '@/components/Button';
import { Render } from '@/components/Render';
import { Headline, Rise } from '@/components/type';
import { site } from '@/config/site';

const KINDS = ['Wholesale or retail', 'Clinic or services', 'Distribution', 'Manufacturing', 'Something else'];
const FIELD =
  'peer w-full border-0 border-b border-ink/30 bg-transparent pb-2 pt-1 text-[1.0625rem] outline-none transition-colors duration-200 hover:border-ink/60 focus:border-red focus-visible:rounded-none focus-visible:outline-none aria-[invalid=true]:border-red';

type Name = 'name' | 'company' | 'email' | 'kind' | 'note';
type State = 'idle' | 'sending' | 'sent' | 'mail' | 'failed';

function Field({ label, problem, children }: { label: string; problem?: string; children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => React.ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-[0.875rem] text-ink-2">{label}</label>
      {children({ id, 'aria-invalid': Boolean(problem), 'aria-describedby': problem ? `${id}-problem` : undefined })}
      <p id={`${id}-problem`} className={clsx('text-[0.8125rem] text-red transition-[height,opacity]', problem ? 'h-6 pt-1 opacity-100' : 'h-0 opacity-0')}>{problem}</p>
    </div>
  );
}

const Text = (props: ComponentProps<'input'>) => <input className={FIELD} {...props} />;

export function Contact() {
  const [state, setState] = useState<State>('idle');
  const [problems, setProblems] = useState<Partial<Record<Name, string>>>({});

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<Name | 'website', string>;
    const found: Partial<Record<Name, string>> = {};
    if (!values.name.trim()) found.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) found.email = 'Enter an email address we can reply to.';
    setProblems(found);
    const first = Object.keys(found)[0];
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    if (values.website) return setState('sent'); // a field people never see: only a script fills it in

    if (!site.contactEndpoint) {
      const body = [`Name: ${values.name}`, `Company: ${values.company}`, `Email: ${values.email}`, `Business: ${values.kind}`, '', values.note].join('\n');
      window.location.href = `mailto:${site.email}?subject=${encodeURIComponent('AppServ demo request')}&body=${encodeURIComponent(body)}`;
      return setState('mail');
    }
    setState('sending');
    try {
      const { website: _, ...body } = values;
      const answer = await fetch(site.contactEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
      setState(answer.ok ? 'sent' : 'failed');
      if (answer.ok) form.reset();
    } catch {
      setState('failed');
    }
  }

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative isolate overflow-hidden bg-[#edebe9] [--color-ink-3:#66666d]">
      <Render name="banner" sizes="(min-width: 1024px) 100vw, 200vw" alt="" className="absolute inset-0 -z-10 size-full object-cover object-[86%_50%] max-lg:top-auto max-lg:h-[26rem] max-lg:object-[97%_60%] banner-fade" />
      <div className="wrap pb-[23rem] pt-[clamp(5rem,9vw,8.5rem)] lg:pb-[clamp(5rem,9vw,8.5rem)]">
        <div className="max-w-[33rem]">
          <Headline id="contact-title" lines={['See it run', 'on your numbers.']} />
          <Rise as="p" delay={160} className="lede mt-6 text-ink-2">
            Tell us about your business and we will set up a call. Bring the hard questions.
          </Rise>
          <Rise delay={240}>
            <form noValidate onSubmit={send} className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              <Field label="Your name" problem={problems.name}>{(field) => <Text {...field} name="name" autoComplete="name" />}</Field>
              <Field label="Company">{(field) => <Text {...field} name="company" autoComplete="organization" />}</Field>
              <Field label="Work email" problem={problems.email}>{(field) => <Text {...field} name="email" type="email" inputMode="email" autoComplete="email" />}</Field>
              <Field label="What do you run?">
                {(field) => (
                  <select {...field} name="kind" className={clsx(FIELD, 'appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%2712%27%20height=%278%27%20fill=%27none%27%20stroke=%27%235c5c63%27%20stroke-width=%271.5%27%3E%3Cpath%20d=%27m1%201.5%205%205%205-5%27/%3E%3C/svg%3E")] bg-[position:right_2px_center] bg-no-repeat pr-6')}>
                    {KINDS.map((kind) => <option key={kind}>{kind}</option>)}
                  </select>
                )}
              </Field>
              <div className="sm:col-span-2">
                <Field label="Anything we should prepare? (optional)">{(field) => <textarea {...field} name="note" rows={2} className={clsx(FIELD, 'block resize-none')} />}</Field>
              </div>
              <div aria-hidden className="absolute -left-[999rem]">
                <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3 sm:col-span-2">
                <Button type="submit" arrow disabled={state === 'sending'}>{state === 'sending' ? 'Sending' : 'Send request'}</Button>
                <p role="status" className="max-w-[19rem] text-[0.9375rem] leading-snug text-ink-2">
                  {state === 'sent' ? 'Thank you. Your request is in, and we will email you to set up the call.' : null}
                  {state === 'mail' ? 'Your email app has the message ready. Press send there to reach us.' : null}
                  {state === 'failed' ? <>That did not go through. Email us at <a className="arrow-link text-ink" href={`mailto:${site.email}`}>{site.email}</a>.</> : null}
                </p>
              </div>
            </form>
          </Rise>
        </div>
      </div>
    </section>
  );
}
