import React from 'react';

type StatusKind = 'full-primary' | 'full' | 'partial' | 'none' | 'na' | 'text';

interface Cell {
  kind: StatusKind;
  sr?: string;
  text: string;
}

interface MatrixRow {
  capability: string;
  siliconsafe: Cell;
  safe: Cell;
  mpc: Cell;
}

const ROWS: MatrixRow[] = [
  {
    capability: 'Signing page integrity',
    siliconsafe: { kind: 'full-primary', sr: 'Yes', text: 'Pinned by SHA-256 on-chain' },
    safe: { kind: 'none', sr: 'No', text: 'Hosted web app' },
    mpc: { kind: 'none', sr: 'No', text: 'Vendor console' },
  },
  {
    capability: 'delegatecall to arbitrary code',
    siliconsafe: { kind: 'full-primary', sr: 'Yes', text: 'Blocked by the circuit' },
    safe: { kind: 'partial', sr: 'Partly', text: 'Allowed unless a guard is added' },
    mpc: { kind: 'na', sr: 'Not applicable', text: 'Off-chain signing' },
  },
  {
    capability: 'Spending ceiling per epoch',
    siliconsafe: { kind: 'full-primary', sr: 'Yes', text: 'Stateful register in the circuit' },
    safe: { kind: 'partial', sr: 'Partly', text: 'Allowance module (upgradeable software)' },
    mpc: { kind: 'partial', sr: 'Partly', text: 'Vendor-managed rules' },
  },
  {
    capability: 'Private signer coordination',
    siliconsafe: { kind: 'full-primary', sr: 'Yes', text: 'End-to-end encrypted, on-chain' },
    safe: { kind: 'partial', sr: 'Partly', text: 'Hosted transaction service by default' },
    mpc: { kind: 'none', sr: 'No', text: 'Vendor server queue' },
  },
  {
    capability: 'Who can change the rules later',
    siliconsafe: { kind: 'full-primary', sr: 'Yes', text: 'Nobody, the policy is a pinned circuit' },
    safe: { kind: 'partial', sr: 'Partly', text: 'Owners, through modules and guards' },
    mpc: { kind: 'none', sr: 'No', text: 'The vendor' },
  },
  {
    capability: 'Custody',
    siliconsafe: { kind: 'full-primary', sr: 'Yes', text: 'Self-custody on X Layer' },
    safe: { kind: 'full', sr: 'Yes', text: 'Self-custody' },
    mpc: { kind: 'partial', sr: 'Partly', text: 'Shared with the vendor' },
  },
  {
    capability: 'Price',
    siliconsafe: { kind: 'text', text: 'From $19 a month' },
    safe: { kind: 'text', text: 'Free app, you assemble the security' },
    mpc: { kind: 'text', text: 'Contract pricing' },
  },
];

export function StatusSquare({ kind }: { kind: StatusKind }) {
  if (kind === 'text') return null;

  if (kind === 'full-primary') {
    return (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="shrink-0 mt-[2px]">
        <rect x="2" y="2" width="14" height="14" fill="var(--ink)" />
        <path
          d="M5.5 9.2L7.8 11.5L12.5 6.5"
          stroke="var(--bg)"
          strokeWidth="1.8"
          strokeLinecap="square"
        />
      </svg>
    );
  }

  if (kind === 'full') {
    return (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="shrink-0 mt-[2px]">
        <rect x="2.75" y="2.75" width="12.5" height="12.5" stroke="var(--ink)" strokeWidth="1.5" />
        <path
          d="M5.5 9.2L7.8 11.5L12.5 6.5"
          stroke="var(--ink)"
          strokeWidth="1.6"
          strokeLinecap="square"
        />
      </svg>
    );
  }

  if (kind === 'partial') {
    return (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="shrink-0 mt-[2px]">
        <rect x="2.75" y="2.75" width="12.5" height="12.5" stroke="var(--ink-muted)" strokeWidth="1.5" />
        <rect x="2.75" y="2.75" width="6.25" height="12.5" fill="var(--ink-muted)" />
      </svg>
    );
  }

  if (kind === 'na') {
    return (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="shrink-0 mt-[2px]">
        <rect x="2.75" y="2.75" width="12.5" height="12.5" stroke="var(--border-strong)" strokeWidth="1.5" />
        <path d="M5.5 9H12.5" stroke="var(--ink-muted)" strokeWidth="1.5" />
      </svg>
    );
  }

  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="shrink-0 mt-[2px]">
      <rect x="2.75" y="2.75" width="12.5" height="12.5" stroke="var(--border-strong)" strokeWidth="1.5" />
      <path d="M3.5 14.5L14.5 3.5" stroke="var(--ink-muted)" strokeWidth="1.4" />
    </svg>
  );
}

function MatrixCell({ cell, emphasis = false }: { cell: Cell; emphasis?: boolean }) {
  return (
    <div className="flex items-start gap-2.5 text-[15px] leading-[1.5]">
      <StatusSquare kind={cell.kind} />
      {cell.sr && <span className="sr-only">{cell.sr}: </span>}
      <span className={emphasis ? 'text-[var(--ink)] font-medium' : 'text-[var(--ink-secondary)]'}>
        {cell.text}
      </span>
    </div>
  );
}

export function Matrix() {
  return (
    <section className="pt-0 pb-24 md:pb-36 bg-[var(--bg)] text-[var(--ink)]">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
        <div className="max-w-[50rem]">
          <h2 className="font-display font-bold text-[clamp(2.4rem,5.2vw,4.75rem)] tracking-[-0.04em] leading-[0.98] [text-wrap:balance]">
            What changes when the rules can&apos;t be edited.
          </h2>
        </div>

        <div className="relative mt-12 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--border-strong)]">
                <th
                  scope="col"
                  className="py-4 pr-6 text-[13px] font-medium text-[var(--ink-muted)] w-[24%]"
                >
                  Capability
                </th>
                <th
                  scope="col"
                  className="py-4 px-5 text-[15px] font-display font-bold tracking-[-0.02em] text-[var(--ink)] w-[26%]"
                >
                  <span className="hl">SiliconSafe</span>
                </th>
                <th
                  scope="col"
                  className="py-4 px-5 text-[15px] font-display font-bold tracking-[-0.02em] text-[var(--ink)] w-[25%]"
                >
                  Safe&#123;Wallet&#125;
                </th>
                <th
                  scope="col"
                  className="py-4 pl-5 text-[15px] font-display font-bold tracking-[-0.02em] text-[var(--ink)] w-[25%]"
                >
                  Centralized MPC
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] border-b border-[var(--border-strong)]">
              {ROWS.map((row) => (
                <tr key={row.capability}>
                  <th
                    scope="row"
                    className="py-5 pr-6 text-[15px] font-medium text-[var(--ink)] align-top"
                  >
                    {row.capability === 'delegatecall to arbitrary code' ? (
                      <>
                        <code className="font-mono text-[14px]">delegatecall</code> to arbitrary code
                      </>
                    ) : (
                      row.capability
                    )}
                  </th>
                  <td className="py-5 px-5 align-top">
                    <MatrixCell cell={row.siliconsafe} emphasis />
                  </td>
                  <td className="py-5 px-5 align-top">
                    <MatrixCell cell={row.safe} />
                  </td>
                  <td className="py-5 pl-5 align-top">
                    <MatrixCell cell={row.mpc} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
