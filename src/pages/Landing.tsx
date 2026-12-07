import { ArrowRight, Briefcase, Settings, UserCheck, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OrangeArc } from '../components/ui';
import { APP_NAME, APP_TAGLINE, LEGAL_LINE, LOGO_SRC } from '../config';
import { PERSONAS } from '../layout/nav';
import { ResetDemoLink } from '../layout/AppShell';
import type { Persona } from '../types';

const ICONS: Record<Persona, LucideIcon> = { analyst: UserCheck, manager: Briefcase, admin: Settings };

export function Landing() {
  return (
    <div className="relative flex h-full min-h-[810px] flex-col overflow-hidden bg-white px-16 py-10">
      <OrangeArc size={560} className="pointer-events-none absolute -bottom-10 -right-10" />
      <div className="flex items-center justify-between">
        <img src={LOGO_SRC} alt="Tiger Analytics" className="h-10" />
        <ResetDemoLink />
      </div>

      <div className="mt-20 max-w-[760px]">
        <h1 className="font-display text-display font-semibold tracking-[-0.02em] text-ta-orange">{APP_NAME}</h1>
        <p className="mt-3 max-w-[620px] text-md text-ta-grey-700">{APP_TAGLINE}</p>
      </div>

      <div className="mt-14 grid max-w-[1000px] grid-cols-3 gap-6">
        {(Object.keys(PERSONAS) as Persona[]).map((p) => {
          const Icon = ICONS[p];
          return (
            <Link key={p} to={PERSONAS[p].home}
              className="group flex flex-col rounded-card border border-ta-grey-150 bg-white p-6 shadow-card transition-all hover:-translate-y-0.5 hover:border-ta-orange hover:shadow-float">
              <span className="flex h-10 w-10 items-center justify-center rounded-bar bg-ta-tint-2">
                <Icon size={20} strokeWidth={1.5} className="text-ta-orange" />
              </span>
              <span className="mt-4 font-display text-md font-medium">{PERSONAS[p].label}</span>
              <span className="mt-1 flex-1 text-base text-ta-grey-700">{PERSONAS[p].blurb}</span>
              <span className="mt-5 inline-flex items-center gap-1.5 font-semibold text-ta-orange">
                Enter <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mt-auto text-caption text-ta-grey-600">{LEGAL_LINE}</div>
    </div>
  );
}
