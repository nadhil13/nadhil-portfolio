import { memo, useCallback, useEffect, useState, type CSSProperties } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { MarqueeBand } from './components/MarqueeBand';
import { HelloSection } from './components/HelloSection';
import { PartnersMarquee } from './components/PartnersMarquee';
import { ProjectsSection } from './components/ProjectsSection';
import { ServicesSection } from './components/ServicesSection';
import { TestimonialSection } from './components/TestimonialSection';
import { SkillsSection } from './components/SkillsSection';
import { MidCtaSection } from './components/MidCtaSection';
import { AchievementsSection } from './components/AchievementsSection';
import { JourneySection, type FlatJourneyPhoto } from './components/JourneySection';
import { FooterSection } from './components/FooterSection';
import { ProjectModal } from './components/ProjectModal';
import { ShowreelDialog } from './components/Showreel';
import { PhotoLightbox } from './components/PhotoLightbox';
import { heroRoles, type ProjectItem } from './lib/portfolioData';
import { initMotionRoot } from './lib/motionLoop';
import { liteMode } from './lib/liteMode';
import { initReveal } from './lib/reveal';

// The hero changes role every 5 seconds. Everything below it must not re-render each time.
const Nav = memo(Navbar);
const Band = memo(MarqueeBand);
const Hello = memo(HelloSection);
const Partners = memo(PartnersMarquee);
const Projects = memo(ProjectsSection);
const Services = memo(ServicesSection);
const Testimonial = memo(TestimonialSection);
const Skills = memo(SkillsSection);
const MidCta = memo(MidCtaSection);
const Achievements = memo(AchievementsSection);
const Journey = memo(JourneySection);
const Footer = memo(FooterSection);

export default function App() {
  const [activeRoleIndex, setActiveRoleIndex] = useState(0);
  const [activeProject, setActiveProject] = useState<{
    project: ProjectItem;
    photo: HTMLElement | null;
  } | null>(null);
  const [reelOpen, setReelOpen] = useState(false);
  const [lightboxState, setLightboxState] = useState<{
    photos: FlatJourneyPhoto[];
    index: number | null;
  }>({ photos: [], index: null });

  useEffect(() => {
    const stopMotion = initMotionRoot();
    const stopLite = liteMode();
    const stopReveal = initReveal();
    return () => {
      stopReveal();
      stopLite();
      stopMotion();
    };
  }, []);

  const handleOpenPhoto = useCallback((photos: FlatJourneyPhoto[], index: number) => {
    setLightboxState({ photos, index });
  }, []);

  const handleCloseLightbox = useCallback(() => {
    setLightboxState((prev) => ({ ...prev, index: null }));
  }, []);

  const handleChangeLightboxIndex = useCallback((index: number) => {
    setLightboxState((prev) => ({ ...prev, index }));
  }, []);

  const handleOpenProject = useCallback(
    (project: ProjectItem, photo: HTMLElement | null) => setActiveProject({ project, photo }),
    []
  );
  const handleCloseProject = useCallback(() => setActiveProject(null), []);
  const handleOpenReel = useCallback(() => setReelOpen(true), []);
  const handleCloseReel = useCallback(() => setReelOpen(false), []);

  const activeAccent = heroRoles[activeRoleIndex]?.color ?? '#E8392B';

  return (
    <div
      style={{ '--accent': activeAccent } as CSSProperties}
      className="min-h-screen bg-[#F1F0EC] text-[#111111]"
    >
      <div
        id="scroll-progress-bar"
        aria-hidden="true"
        className="scroll-progress-bar"
      />
      <Nav />
      <main>
        <HeroSection activeRoleIndex={activeRoleIndex} onSelectRole={setActiveRoleIndex} />
        <Band />
        <Hello />
        <Partners />
        <Projects onOpenProject={handleOpenProject} onOpenReel={handleOpenReel} />
        <Services />
        <Testimonial />
        <Skills />
        <MidCta />
        <Achievements />
        <Journey
          onOpenPhoto={handleOpenPhoto}
          isLightboxOpen={lightboxState.index !== null}
        />
      </main>
      <Footer />

      <ProjectModal
        project={activeProject?.project ?? null}
        origin={activeProject?.photo ?? null}
        onClose={handleCloseProject}
      />
      <ShowreelDialog open={reelOpen} onClose={handleCloseReel} />
      <PhotoLightbox
        photos={lightboxState.photos}
        currentIndex={lightboxState.index}
        onChangeIndex={handleChangeLightboxIndex}
        onClose={handleCloseLightbox}
      />
    </div>
  );
}
