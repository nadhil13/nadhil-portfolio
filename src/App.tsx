import { useEffect, useState, type CSSProperties } from 'react';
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
import { PhotoLightbox } from './components/PhotoLightbox';
import { heroRoles, type ProjectItem } from './lib/portfolioData';
import { initMotionRoot } from './lib/motionLoop';
import { liteMode } from './lib/liteMode';

export default function App() {
  const [activeRoleIndex, setActiveRoleIndex] = useState(0);
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    photos: FlatJourneyPhoto[];
    index: number | null;
  }>({ photos: [], index: null });

  useEffect(() => {
    liteMode();
    return initMotionRoot();
  }, []);

  const handleOpenPhoto = (photos: FlatJourneyPhoto[], index: number) => {
    setLightboxState({ photos, index });
  };

  const handleCloseLightbox = () => {
    setLightboxState((prev) => ({ ...prev, index: null }));
  };

  const handleChangeLightboxIndex = (index: number) => {
    setLightboxState((prev) => ({ ...prev, index }));
  };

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
      <Navbar />
      <main>
        <HeroSection activeRoleIndex={activeRoleIndex} onSelectRole={setActiveRoleIndex} />
        <MarqueeBand />
        <HelloSection />
        <PartnersMarquee />
        <ProjectsSection onOpenProject={setActiveProject} />
        <ServicesSection />
        <TestimonialSection />
        <SkillsSection />
        <MidCtaSection />
        <AchievementsSection />
        <JourneySection
          onOpenPhoto={handleOpenPhoto}
          isLightboxOpen={lightboxState.index !== null}
        />
      </main>
      <FooterSection />

      <ProjectModal project={activeProject} onClose={() => setActiveProject(null)} />
      <PhotoLightbox
        photos={lightboxState.photos}
        currentIndex={lightboxState.index}
        onChangeIndex={handleChangeLightboxIndex}
        onClose={handleCloseLightbox}
      />
    </div>
  );
}
