import { useEffect, useState } from 'react';
import { profile } from '../lib/portfolioData';

const NAV_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Projects', href: '#projects' },
  { label: 'Services', href: '#services' },
  { label: 'Skills', href: '#skills' },
  { label: 'Achievements', href: '#achievements' },
  { label: 'Journey', href: '#journey' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`hero-ui-enter fixed top-0 left-0 right-0 z-50 transition-colors duration-200 ${
        scrolled
          ? 'border-b border-[#111111]/10 bg-[#F1F0EC]/92 backdrop-blur-md'
          : 'bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-[74px] w-full max-w-[1500px] items-center justify-between gap-6 px-[4vw]">
        <a
          href="#top"
          className="flex items-center gap-1.5 whitespace-nowrap shrink-0 text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
        >
          <span className="font-wide text-sm font-black tracking-tight md:text-[15px]">
            NADHIL
          </span>
          <span className="text-sm font-normal text-[#111111]/70 md:text-[15px]">
            / PORTFOLIO
          </span>
        </a>

        <div className="flex items-center gap-7">
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-[13.5px] font-medium text-[#111111]/85"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap shrink-0 py-1 underline-offset-4 transition-colors duration-150 hover:text-[#111111] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <a
            href={`mailto:${profile.email}`}
            style={{ boxShadow: '4px 4px 0 var(--accent)' }}
            className="btn-press inline-flex h-[42px] items-center justify-center bg-[#111111] px-4 font-wide text-[11px] font-extrabold tracking-wider text-white uppercase whitespace-nowrap shrink-0 transition-all duration-150 hover:translate-x-[2px] hover:translate-y-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] md:px-5 md:text-[11.5px]"
          >
            Say hello
          </a>
        </div>
      </div>
    </header>
  );
}
