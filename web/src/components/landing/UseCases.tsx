import React from 'react';

interface UseCase {
  title: string;
  promise: string;
  policies: Array<[string, string]>;
}

const USE_CASES: UseCase[] = [
  {
    title: 'Exchanges and custodians',
    promise: 'Move cold storage to hot wallets without trusting the screen.',
    policies: [
      ['Quorum', '3 of 5'],
      ['Epoch cap', 'One day of withdrawals'],
      ['Whitelist', 'Your hot wallets only'],
      ['Freeze', 'Any single signer'],
    ],
  },
  {
    title: 'DAO treasuries',
    promise: 'Let the multisig pay contributors, not drain the treasury.',
    policies: [
      ['Quorum', '3 of 5'],
      ['Epoch cap', 'The monthly budget'],
      ['Whitelist', 'Payroll and grant recipients'],
      ['Coordination', 'Private proposals over TapeSend'],
    ],
  },
  {
    title: 'Funds and OTC desks',
    promise: 'Settle with known counterparties at desk speed.',
    policies: [
      ['Quorum', '2 of 5 under the cap'],
      ['Whitelist', 'Approved venues and counterparties'],
      ['Epoch cap', 'The daily desk limit'],
      ['Freeze', 'Any single signer'],
    ],
  },
  {
    title: 'Protocol teams',
    promise: 'Keep the funds multisig apart from upgrade authority.',
    policies: [
      ['DELEGATECALL', 'Blocked in the circuit'],
      ['Quorum', '3 of 5'],
      ['Whitelist', 'Audited contracts'],
      ['Epoch cap', 'The quarterly budget'],
    ],
  },
];

export function UseCases() {
  return (
    <section
      id="use-cases"
      className="scroll-mt-20 sheet py-24 md:py-36 bg-[var(--bg)] text-[var(--ink)]"
    >
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
        <div className="max-w-[54rem]">
          <h2 className="font-display font-bold text-[clamp(2.4rem,5.2vw,4.75rem)] tracking-[-0.04em] leading-[0.98] [text-wrap:balance]">
            Built for teams that can&apos;t afford one wrong signature.
          </h2>
        </div>

        <div className="mt-14 border-t border-[var(--border-strong)] divide-y divide-[var(--border-subtle)]">
          {USE_CASES.map((item, idx) => (
            <div
              key={item.title}
              className="py-10 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
            >
              <div className="lg:col-span-5">
                <h3 className="font-display font-bold text-[clamp(1.5rem,2.4vw,2.1rem)] tracking-[-0.03em] leading-[1.1] text-[var(--ink)]">
                  {item.title}
                </h3>
                <p className="mt-3 text-[18px] leading-[1.55] text-[var(--ink-secondary)] max-w-[44ch]">
                  {item.promise}
                </p>
              </div>

              <div className="lg:col-span-7">
                {idx === 0 && (
                  <p className="mb-3 text-[13px] leading-[1.4] text-[var(--ink-muted)]">
                    Example starting policies. Every value is editable at deploy.
                  </p>
                )}
                <dl className="border-t border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
                  {item.policies.map(([term, def]) => (
                    <div
                      key={term}
                      className="py-3 grid grid-cols-1 sm:grid-cols-[11rem_1fr] gap-1 sm:gap-6 text-[15px] leading-[1.5]"
                    >
                      <dt className="text-[var(--ink-muted)]">{term}</dt>
                      <dd className="text-[var(--ink)] font-medium">{def}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
