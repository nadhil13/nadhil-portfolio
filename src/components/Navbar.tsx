import { useEffect, useState, type CSSProperties } from 'react';
import { contactLinks, CV_URL, profile } from '../lib/portfolioData';
import { useDialog } from '../lib/useDialog';

const NAV_LINKS = [
  { label: 'About', id: 'hello', href: '#about' },
  { label: 'Projects', id: 'projects', href: '#projects' },
  { label: 'Services', id: 'services', href: '#services' },
  { label: 'Skills', id: 'skills', href: '#skills' },
  { label: 'Achievements', id: 'achievements', href: '#achievements' },
  { label: 'Journey', id: 'journey', href: '#journey' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('');
  const [open, setOpen] = useState(false);
  const menuRef = useDialog<HTMLDivElement>(open, () => setOpen(false));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Mark the section that crosses the middle of the screen
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
          else setActive((prev) => (prev === entry.target.id ? '' : prev));
        }
      },
      { rootMargin: '-45% 0px -54% 0px' }
    );
    for (const { id } of NAV_LINKS) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  // The menu exists on small screens only
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const close = () => mq.matches && setOpen(false);
    mq.addEventListener('change', close);
    return () => mq.removeEventListener('change', close);
  }, []);

  return (
    <>
      <header
        className={`site-header hero-ui-enter fixed top-0 left-0 right-0 z-50 transition-colors duration-200 ${
          scrolled ? 'border-b border-[#111111]/10 bg-[#F1F0EC]/96' : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-[74px] w-full max-w-[1500px] items-center justify-between gap-4 px-[4vw]">
          <a
            href="#top"
            className="flex h-11 items-center gap-1.5 whitespace-nowrap shrink-0 text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
          >
            <span className="font-wide text-sm font-black tracking-tight md:text-[15px]">NADHIL</span>
            <span className="text-sm font-normal text-[#111111]/70 max-[374px]:hidden md:text-[15px]">
              / PORTFOLIO
            </span>
          </a>

          <div className="flex items-center gap-3 lg:gap-4 xl:gap-6">
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-5 text-[14px] xl:gap-6 font-medium text-[#111111]/85 lg:flex"
            >
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active === item.id ? 'true' : undefined}
                  className="nav-link whitespace-nowrap shrink-0 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <a
              href={CV_URL}
              download
              className="btn-press hidden h-[44px] items-center justify-center border-2 border-[#111111] bg-white px-4 font-wide text-[11px] font-extrabold tracking-wider text-[#111111] uppercase whitespace-nowrap shrink-0 transition-transform duration-150 hover:translate-x-[1px] hover:translate-y-[1px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] sm:inline-flex"
            >
              CV ↓
            </a>
            <a
              href={`mailto:${profile.email}`}
              style={{ boxShadow: '4px 4px 0 var(--accent)' }}
              className="btn-press inline-flex h-[44px] items-center justify-center bg-[#111111] px-4 font-wide text-[11px] font-extrabold tracking-wider text-white uppercase whitespace-nowrap shrink-0 transition-transform duration-150 hover:translate-x-[1px] hover:translate-y-[1px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
            >
              Say hello
            </a>

            <button
              type="button"
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className="btn-press inline-flex h-[44px] w-[44px] shrink-0 cursor-pointer flex-col items-center justify-center gap-[6px] border-2 border-[#111111] bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] lg:hidden"
            >
              <span aria-hidden="true" className="h-[2.5px] w-[18px] bg-[#111111]" />
              <span aria-hidden="true" className="h-[2.5px] w-[18px] bg-[#111111]" />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div
          ref={menuRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="mobile-menu paper-grid fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-[#F1F0EC] px-[6vw] pb-8 lg:hidden"
        >
          <div className="flex h-[74px] shrink-0 items-center justify-between">
            <span className="font-hand text-[26px] font-bold leading-none" style={{ color: 'var(--accent)' }}>
              where to? ✦
            </span>
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="btn-press inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center border-2 border-[#111111] bg-[#111111] text-[18px] leading-none text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
            >
              ✕
            </button>
          </div>

          <nav aria-label="Menu" className="my-auto py-4">
            {NAV_LINKS.map((item, i) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                style={{ '--i': i } as CSSProperties}
                className="mobile-menu-link flex items-baseline gap-4 border-b-2 border-[#111111] py-[clamp(10px,2vh,18px)] font-wide text-[clamp(24px,7.4vw,44px)] font-black uppercase leading-none tracking-[-0.03em] text-[#111111]"
              >
                <span className="font-mono text-[12px] font-bold tracking-normal" style={{ color: 'var(--accent)' }}>
                  0{i + 1}
                </span>
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 flex-wrap gap-x-6 gap-y-1 text-[15px] font-semibold text-[#111111]">
            {contactLinks.map((link) => (
              <a
                key={link.url}
                href={link.url}
                download={link.url === CV_URL ? true : undefined}
                target={link.url.startsWith('http') ? '_blank' : undefined}
                rel={link.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                className="inline-flex min-h-[44px] items-center underline underline-offset-4"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
