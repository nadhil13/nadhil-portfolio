import { ArrowUpRight } from 'lucide-react';
import { contactLinks, profile } from '../lib/portfolioData';

export function FooterSection() {
  return (
    <footer id="contact" className="relative overflow-hidden bg-[#111111] text-[#F1F0EC]">
      <div className="mx-auto max-w-6xl px-6 pt-16 pb-10 md:pt-24">
        <div className="grid items-end gap-10 md:grid-cols-12">
          <div className="md:col-span-8">
            <p className="text-xs font-semibold text-[#F1F0EC]/60">Get in touch</p>
            <h2 className="mt-3 max-w-2xl font-display text-3xl font-extrabold tracking-tight text-[#F1F0EC] text-balance md:text-5xl">
              Let&apos;s build something useful together.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#F1F0EC]/72">
              Based in {profile.city} and open to remote or on-site internships in software
              engineering, data / AI, QA, and product analysis.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {contactLinks.map((link, idx) => {
                const isPrimary = idx === 0;
                const isExternal = link.url.startsWith('http');
                return (
                  <a
                    key={link.label}
                    href={link.url}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD54A] ${
                      isPrimary
                        ? 'bg-[#E8392B] text-white hover:bg-[#d33124]'
                        : 'border border-[#F1F0EC]/25 text-[#F1F0EC] hover:border-[#F1F0EC]/60'
                    }`}
                  >
                    <span>{link.label.replace(/^✉\s*/, '')}</span>
                    {isExternal && <ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
                  </a>
                );
              })}
            </div>
          </div>

          <div className="flex justify-start md:col-span-4 md:justify-end">
            <img
              src="/mascot.svg"
              alt="Paper note character waving hello"
              className="mascot-float h-32 w-auto select-none md:h-40"
            />
          </div>
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <img
          src="/footer-scene.svg"
          alt="Ink drawing of hills, power lines, and traditional Minangkabau houses by the sea"
          className="block w-full h-auto min-h-[160px] object-cover object-bottom"
        />
      </div>

      <div className="border-t border-[#F1F0EC]/12 bg-[#111111]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-6 py-5 text-xs text-[#F1F0EC]/58 sm:flex-row sm:items-center">
          <span>
            © {new Date().getFullYear()} {profile.full_name}
          </span>
          <span>Padang &amp; Jakarta, Indonesia</span>
        </div>
      </div>
    </footer>
  );
}
