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
        <h1 className="font-display text-[52px] font-medium leading-tight text-ta-orange">{APP_NAME}</h1>
        <p className="mt-3 font-display text-[20px] font-normal text-black">{APP_TAGLINE}</p>
      </div>

      <div className="mt-14 grid max-w-[1000px] grid-cols-3 gap-6">
        {(Object.keys(PERSONAS) as Persona[]).map((p) => {
          const Icon = ICONS[p];
          return (
            <Link key={p} to={PERSONAS[p].home}
              className="group flex flex-col rounded-card border border-ta-grey-200 bg-white p-6 transition-colors hover:border-ta-orange hover:bg-ta-tint-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-bar bg-ta-grey-100">
                <Icon size={20} strokeWidth={1.5} className="text-ta-orange" />
              </span>
              <span className="mt-4 font-display text-[20px] font-medium">{PERSONAS[p].label}</span>
              <span className="mt-1 flex-1 text-[15px] text-ta-grey-700">{PERSONAS[p].blurb}</span>
              <span className="mt-5 inline-flex items-center gap-1.5 font-bold text-ta-orange">
                Enter <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mt-auto text-[10px] text-black">{LEGAL_LINE}</div>
    </div>
  );
}
