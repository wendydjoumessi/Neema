import { tr } from '@/i18n';
import { ArrowRight, Baby, CalendarHeart, Users, Languages, WifiOff, Lock, BadgeCheck, Salad, Phone } from 'lucide-react';
import nutritionImage from '@/assets/about-health-nutrition.jpg';
import familyImage from '@/assets/family-planning-new.webp';
import { ScrollReveal } from './Reveal';

interface AboutSectionProps {
  onGetStarted: () => void;
}

const audiences = [
  { Icon: Baby, title: 'Mothers', text: 'During pregnancy and in the months after birth: weekly care, diet, routines, shopping and support.' },
  { Icon: CalendarHeart, title: 'Women planning a family', text: 'Trying to conceive or avoiding pregnancy: cycle tracking and every method explained.' },
  { Icon: Users, title: 'Partners & support persons', text: 'Husbands, mothers and sisters get guidance and alerts the mother chooses to share, even by SMS.' },
];

const reasons = [
  { Icon: Salad, title: 'Local, not imported', text: 'Advice built on Cameroonian foods, markets and facilities, not foreign products.' },
  { Icon: Languages, title: 'English and French', text: 'Content in both languages, with audio so you can listen instead of read.' },
  { Icon: WifiOff, title: 'Works offline', text: 'Built for entry-level phones and patchy data, with SMS backup for reminders and alerts.' },
  { Icon: Lock, title: 'Private and discreet', text: 'PIN lock and discreet mode for shared phones. Your data is never sold and there are no ads.' },
  { Icon: BadgeCheck, title: 'Medically reviewed', text: 'All health content, danger-sign rules and medicine data are approved by a qualified clinician.' },
  { Icon: Phone, title: 'Help when it matters', text: 'Danger signs lead to clear next steps, the nearest maternity facilities and a one-tap call to 119.' },
];

export function AboutSection({ onGetStarted }: AboutSectionProps) {
  return (
    <section id="about-section" className="scroll-mt-4 bg-neema-cream py-16 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-5 md:px-10">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <ScrollReveal>
            <span className="mb-4 inline-block rounded-full bg-neema-primary-soft px-4 py-1.5 text-sm font-semibold text-neema-dark">{tr("Who Neema is for")}</span>
            <h2 className="font-sans text-3xl font-bold tracking-normal text-neema-ink md:text-4xl">{tr("A companion for the whole family")}</h2>
            <div className="mt-8 flex flex-col gap-5">
              {audiences.map(({ Icon, title, text }, i) => (
                <ScrollReveal key={title} delay={i * 110} className="flex gap-4">
                  <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-white text-neema-dark shadow-neema-card"><Icon className="h-6 w-6" /></span>
                  <div>
                    <h3 className="font-sans text-lg font-semibold tracking-normal text-neema-ink">{tr(title)}</h3>
                    <p className="text-neema-muted-strong">{tr(text)}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </ScrollReveal>
          <div className="grid grid-cols-2 gap-4">
            <ScrollReveal><img src={nutritionImage} alt={tr("A pregnant woman preparing fresh fruit and vegetables at home")} className="aspect-[4/5] w-full rounded-3xl object-cover shadow-lg" /></ScrollReveal>
            <ScrollReveal delay={160} className="mt-10"><img src={familyImage} alt={tr("Cupped hands holding a paper cut-out of a family")} className="neema-float aspect-[4/5] w-full rounded-3xl object-cover shadow-lg" /></ScrollReveal>
          </div>
        </div>

        <div className="mt-16">
          <ScrollReveal as="h2" className="mb-8 text-center font-sans text-3xl font-bold tracking-normal text-neema-ink md:text-4xl">{tr("Why families choose Neema")}</ScrollReveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reasons.map(({ Icon, title, text }, i) => (
              <ScrollReveal key={title} delay={(i % 3) * 90} className="group rounded-3xl bg-white p-5 shadow-neema-card transition-transform duration-300 hover:-translate-y-1">
                <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-neema-primary-soft transition-transform duration-300 group-hover:scale-110"><Icon className="h-6 w-6 text-neema-dark" /></span>
                <h3 className="font-sans text-lg font-semibold tracking-normal text-neema-ink">{tr(title)}</h3>
                <p className="mt-1 text-neema-muted-strong">{tr(text)}</p>
              </ScrollReveal>
            ))}
          </div>
          <p className="mx-auto mt-8 max-w-3xl text-center text-[15px] leading-[22px] text-neema-muted-strong">
            {tr("Neema is an education and navigation tool, not a medical provider. It does not diagnose or prescribe, and it always tells you when to see a qualified health worker.")}</p>
          <div className="mt-8 flex justify-center">
            <button type="button" onClick={onGetStarted} className="neema-shine inline-flex min-h-[56px] items-center gap-2 rounded-xl bg-neema-dark px-7 text-lg font-semibold text-white shadow-neema-hero transition-transform duration-150 hover:shadow-neema-hero active:scale-[0.98]">
              {tr("Get started free ")}<ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
