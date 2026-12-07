import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { SITE } from '@/lib/constants';
import { buttonStyles } from '@/components/ui/Button';
import { Card } from '@/components/ui/Primitives';

interface InfoContent {
  eyebrow: string;
  title: string;
  intro: string;
  sections: { heading: string; body: string[] }[];
}

const CONTENT: Record<string, InfoContent> = {
  '/about': {
    eyebrow: 'About',
    title: 'A shared record between citizens and the city',
    intro:
      'CivicPulse is a civic-technology project built to make public infrastructure complaints visible, traceable and answerable.',
    sections: [
      {
        heading: 'The problem we are solving',
        body: [
          'Most civic complaints disappear into phone calls and paper registers. Residents cannot tell whether anything happened, and departments cannot easily show what they fixed.',
          'CivicPulse gives every report a permanent reference number, a public timeline and a named department. That small amount of structure is usually the difference between a complaint being lost and being resolved.',
        ],
      },
      {
        heading: 'Who it is for',
        body: [
          'Citizens report problems, support their neighbours and follow progress. Municipal administrators verify reports, assign departments and manage the lifecycle. Department staff receive work orders, post progress notes and upload completion evidence.',
        ],
      },
      {
        heading: 'How the workflow is enforced',
        body: [
          'The platform uses six stages: Reported, Under Review, Verified, Assigned, In Progress and Resolved. Status changes are written to an audit table by database functions that verify the caller is an administrator, or a staff member of the assigned department.',
          'Citizens can edit their own report while it is still under review, but they can never change an official status, department or resolution note.',
        ],
      },
      {
        heading: 'What this project is not',
        body: [
          'CivicPulse is an academic demonstration. It is not affiliated with any municipal corporation, it does not integrate with government systems, and the sample reports shipped with the seed file are clearly labelled as demonstration data.',
        ],
      },
    ],
  },
  '/contact': {
    eyebrow: 'Contact',
    title: 'Talk to the CivicPulse team',
    intro:
      'This project is maintained as a demonstration platform. For questions about the workflow, data model or a demo, use the details below.',
    sections: [
      {
        heading: 'Project team',
        body: [
          'CivicPulse was designed and built as a full-stack civic engagement MVP. For a walkthrough of the citizen and administrator journeys, request a demo using the email address below.',
        ],
      },
      {
        heading: 'Reporting a real emergency',
        body: [
          'CivicPulse is not an emergency service. For immediate danger, gas leaks, live electrical hazards or medical emergencies, contact your local emergency number or the municipal control room directly.',
        ],
      },
    ],
  },
  '/privacy': {
    eyebrow: 'Legal',
    title: 'Privacy Policy',
    intro:
      'CivicPulse collects the minimum information required to process a civic complaint and to prove what was fixed.',
    sections: [
      {
        heading: 'What we store',
        body: [
          'Account records: your name, email address and role. Reports: the title, description, category, location, optional coordinates and photo you submit. Engagement: comments and support votes you add.',
          'Passwords are handled entirely by Supabase Authentication and are never visible to the application.',
        ],
      },
      {
        heading: 'What other people can see',
        body: [
          'Reports are public. Your display name is shortened to a first name and last initial before it is stored against a report or comment, and your email address is never shown on any public page.',
          'Administrators can see your account record so they can contact you about a report if needed.',
        ],
      },
      {
        heading: 'Your control',
        body: [
          'You can change your display name from your profile at any time. You can remove a support vote by clicking the support button again. Deletion requests for an entire account are handled by a project administrator.',
        ],
      },
      {
        heading: 'Data location',
        body: [
          'All records are stored in the Supabase project you connect. CivicPulse itself does not run an additional server or analytics tracker, and no third-party advertising scripts are included.',
        ],
      },
    ],
  },
  '/terms': {
    eyebrow: 'Legal',
    title: 'Terms of Use',
    intro:
      'By creating an account you agree to report civic issues honestly and to treat other users and municipal staff respectfully.',
    sections: [
      {
        heading: 'Acceptable use',
        body: [
          'Report real problems at real locations. Do not upload private information about other people, offensive material, or photographs of identifiable individuals without their consent.',
          'Do not submit duplicate reports to inflate support, and do not attempt to access administrative functions you have not been granted.',
        ],
      },
      {
        heading: 'Accuracy and availability',
        body: [
          'CivicPulse is a demonstration platform provided as-is. Response times, resolutions and department assignments depend on the connected municipal process and are not guaranteed by this software.',
        ],
      },
      {
        heading: 'Moderation',
        body: [
          'Administrators may remove content that is abusive, unrelated to a civic issue or contains personal data. Repeated misuse can lead to account suspension.',
        ],
      },
      {
        heading: 'Intellectual property',
        body: [
          'You keep ownership of the photographs and text you submit, and grant CivicPulse permission to display them on the platform so departments can act on the report.',
        ],
      },
    ],
  },
};

export function InfoPage() {
  const { pathname } = useLocation();
  const content = CONTENT[pathname] ?? CONTENT['/about'];

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">{content.eyebrow}</span>
        <h1 className="mt-2 text-3xl font-extrabold text-heading sm:text-4xl">{content.title}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{content.intro}</p>

        <div className="mt-8 space-y-5">
          {content.sections.map((section) => (
            <Card key={section.heading} className="p-6">
              <h2 className="text-[16px] font-bold text-heading">{section.heading}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="mt-2 text-[14px] leading-relaxed text-ink-soft">
                  {paragraph}
                </p>
              ))}
            </Card>
          ))}
        </div>

        {pathname === '/contact' ? (
          <Card className="mt-5 p-6">
            <h2 className="text-[16px] font-bold text-heading">Reach us</h2>
            <div className="mt-3 space-y-2.5 text-[14px]">
              <a href={`mailto:${SITE.email}`} className="flex items-center gap-2 text-brand-700 hover:underline">
                <Mail className="h-4 w-4" /> {SITE.email}
              </a>
              <p className="flex items-center gap-2 text-ink-soft">
                <MapPin className="h-4 w-4 text-slate-400" /> {SITE.city}
              </p>
              <p className="flex items-center gap-2 text-ink-soft">
                <ShieldCheck className="h-4 w-4 text-slate-400" /> Response within two working days
              </p>
            </div>
            <Link to="/community" className={buttonStyles({ className: 'mt-5', size: 'sm' })}>
              Browse community issues <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Card>
        ) : null}

        <div className="mt-8 flex flex-wrap gap-3 border-t border-slate-200 pt-6">
          <Link to="/report" className={buttonStyles({ size: 'sm' })}>
            Report an issue
          </Link>
          <Link to="/community" className={buttonStyles({ variant: 'outline', size: 'sm' })}>
            Community feed
          </Link>
          <Link to="/privacy" className={buttonStyles({ variant: 'ghost', size: 'sm' })}>
            Privacy
          </Link>
          <Link to="/terms" className={buttonStyles({ variant: 'ghost', size: 'sm' })}>
            Terms
          </Link>
        </div>
      </div>
    </div>
  );
}
