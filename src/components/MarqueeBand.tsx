import { heroRoles } from '../lib/portfolioData';
import { TORN_BOTH_CLIP } from '../lib/tornEdges';

export function MarqueeBand() {
  const repeated = [...heroRoles, ...heroRoles];

  return (
    <div
      aria-hidden="true"
      className="relative z-[30] -mt-6 mb-10 overflow-hidden py-10 md:-mt-10 md:mb-14 md:py-14"
    >
      <div
        data-torn="both"
        style={{
          clipPath: TORN_BOTH_CLIP,
          transform: 'rotate(-3deg)',
        }}
        className="band -mx-[4vw] w-[108vw] bg-[#111111] py-6 md:py-9"
      >
        <div className="band-track items-center">
          {repeated.map((role, idx) => {
            const isOutlined = idx % 2 === 1;
            return (
              <span
                key={`b1-${idx}`}
                className={`whitespace-nowrap pr-10 font-wide font-black uppercase leading-none tracking-[-0.02em] ${
                  isOutlined ? 'band-outlined' : 'text-[#F1F0EC]'
                }`}
                style={{ fontSize: 'clamp(56px, 9vw, 150px)' }}
              >
                {role.title}
                <span className="ml-8 text-[#F1F0EC] opacity-90">✦</span>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
