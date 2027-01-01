import profileData from '../../data/profile.json';
import heroData from '../../data/hero.json';
import projectsData from '../../data/projects.json';
import journeyData from '../../data/journey.json';
import servicesData from '../../data/services.json';
import skillsData from '../../data/skills.json';
import achievementsData from '../../data/achievements.json';
import contactData from '../../data/contact.json';
import partnersData from '../../data/partners.json';
import productsData from '../../data/products.json';
import testimonialData from '../../data/testimonial.json';

export interface EducationItem {
  degree: string;
  school: string;
  period: string;
  note: string;
}

export interface ExperienceItem {
  period: string;
  position: string;
  organization: string;
  summary: string;
  url: string;
}

export interface Profile {
  full_name: string;
  nickname: string;
  greeting: string;
  intro_1: string;
  intro_2: string;
  city: string;
  email: string;
  photo: string;
  education: EducationItem[];
  experience: ExperienceItem[];
  community: string[];
  certified: string[];
  languages: string[];
}

export interface HeroRole {
  title: string;
  meta: string;
  desc: string;
  color: string;
  cutout: string;
  size: number;
}

export interface ProjectPoint {
  bold: string;
  text: string;
}

export interface ProjectCase {
  live_url: string;
  problem: string;
  my_role: string;
  steps: Array<{ title: string; text: string }>;
  result: string;
  result_note: string;
  tech: string[];
  /** Photo that proves the result, or an empty string */
  evidence: string;
}

export interface ProjectItem {
  title: string;
  period: string;
  role: string;
  tagline: string;
  points: ProjectPoint[];
  link_label: string;
  link_url: string;
  show_products: boolean;
  image: string;
  image_alt: string;
  image_focus: string;
  image_ratio: string;
  background: string;
  text_color: string;
  highlight: string;
  tilt: number;
  /** Short silent loop made from the real app with sample data */
  film: string;
  poster: string;
  case: ProjectCase;
}

export interface JourneyPhoto {
  image: string;
  caption: string;
  pair_with_next: boolean;
}

export interface JourneyYear {
  year: number;
  color: string;
  cover: string;
  photos: JourneyPhoto[];
}

export interface ServiceItem {
  title: string;
  who: string;
  where: string;
  icon: string;
  image: string;
  image_focus: string;
  role: string;
  stat: string;
  stat_label: string;
  button_label: string;
  button_url: string;
  tags: string[];
  color: string;
  cutout: string;
}

export interface HardSkill {
  title: string;
  detail: string;
}

export interface CertificationGroup {
  name: string;
  items: string[];
}

export interface SkillRole {
  role: string;
  wide?: boolean;
  toolkit?: string[];
  hard_skills?: HardSkill[];
  soft_skills?: string[];
  groups?: CertificationGroup[];
}

export interface AchievementItem {
  title: string;
  detail: string;
  /** The first three cards get an ink stamp with these two lines */
  stamp?: { word: string; date: string };
}

export interface ContactLink {
  label: string;
  url: string;
}

export interface Partners {
  row_1: string[];
  row_2: string[];
}

export interface ProductItem {
  name: string;
  kind: string;
  price: string;
  color: string;
}

export interface Testimonial {
  label: string;
  quote: string;
  name: string;
  role: string;
}

export const profile: Profile = profileData;
export const heroRoles: HeroRole[] = heroData;
export const projects: ProjectItem[] = projectsData;
export const journeyYears: JourneyYear[] = journeyData;
export const services: ServiceItem[] = servicesData;
export const skillSections: SkillRole[] = skillsData;
export const achievements: AchievementItem[] = achievementsData;
export const contactLinks: ContactLink[] = contactData;
export const CV_URL = '/CV-Muhammad-Nadhil-Arsy-Al-Wafi.pdf';
export const partners: Partners = partnersData;
export const products: ProductItem[] = productsData as ProductItem[];
export const testimonial: Testimonial = testimonialData;

export const toolLogos: Record<string, string> = {
  React: '/logos/react.svg',
  TypeScript: '/logos/typescript.svg',
  JavaScript: '/logos/javascript.svg',
  'Next.js': '/logos/nextdotjs.svg',
  Laravel: '/logos/laravel.svg',
  'Node.js': '/logos/nodedotjs.svg',
  PHP: '/logos/php.svg',
  'C++': '/logos/cplusplus.svg',
  pandas: '/logos/pandas.svg',
  'scikit-learn': '/logos/scikitlearn.svg',
  'Tailwind CSS': '/logos/tailwindcss.svg',
  Firebase: '/logos/firebase.svg',
  GitHub: '/logos/github.svg',
  Python: '/logos/python.svg',
  R: '/logos/r.svg',
  Jupyter: '/logos/jupyter.svg',
  'Google Colab': '/logos/googlecolab.svg',
  'Google Cloud': '/logos/googlecloud.svg',
  Git: '/logos/git.svg',
  Figma: '/logos/figma.svg',
};

export const toolColors: Record<string, string> = {
  React: '#087EA4',
  TypeScript: '#3178C6',
  JavaScript: '#A88600',
  'Next.js': '#111111',
  Laravel: '#FF2D20',
  'Node.js': '#3F7E2E',
  PHP: '#5D62A0',
  SQL: '#0F6B9A',
  'C++': '#00599C',
  'C#': '#6A2C91',
  pandas: '#150458',
  'scikit-learn': '#C2610C',
  'Tailwind CSS': '#0B8FB0',
  Firebase: '#DD2C00',
  GitHub: '#181717',
  Git: '#F05032',
  Python: '#3776AB',
  R: '#276DC3',
  Jupyter: '#F37626',
  'Google Colab': '#E37400',
  'Google Cloud': '#4285F4',
  Figma: '#1E1E1E',
  'VS Code': '#0078D4',
  Excel: '#217346',
  Canva: '#00A5AD',
};

export const toolLetters: Record<string, string> = {
  'VS Code': 'VS',
  Excel: 'X',
  SQL: 'SQL',
  'C#': 'C#',
  Canva: 'Ca',
};

export function getUniqueTools(): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const section of skillSections) {
    if (!section.toolkit) continue;
    for (const tool of section.toolkit) {
      if (!seen.has(tool)) {
        seen.add(tool);
        result.push(tool);
      }
    }
  }
  return result;
}
