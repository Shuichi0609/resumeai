import { GraduationCap, Briefcase, Laptop } from 'lucide-react';

// Resume goals the student can pick on the home page.
export const GOALS = {
  internship: {
    id: 'internship',
    label: 'Internship',
    title: 'Internship Resume',
    icon: GraduationCap,
    description: 'Highlight your education, coursework projects and skills to land your first internship.',
    focus: ['Education first', 'Academic projects', 'Skills & certifications'],
  },
  job: {
    id: 'job',
    label: 'Job',
    title: 'Full-time Job Resume',
    icon: Briefcase,
    description: 'Showcase internships, experience and impact for entry-level and graduate roles.',
    focus: ['Experience & internships', 'Quantified impact', 'ATS keywords'],
  },
  freelance: {
    id: 'freelance',
    label: 'Freelance',
    title: 'Freelance Profile Resume',
    icon: Laptop,
    description: 'Present your services, portfolio and client work to win freelance gigs.',
    focus: ['Services & skills', 'Portfolio projects', 'Client results'],
  },
};

export const GOAL_LIST = Object.values(GOALS);

export function greetingFor(goalId) {
  const goal = GOALS[goalId];
  return (
    `Hi! 👋 I'm ResumeAI, your career assistant. Let's build your **${goal.title.toLowerCase()}** together.\n\n` +
    `I'll ask one or two questions at a time. Answer in your own words (a paragraph is fine), ` +
    `or say "skip" for anything that doesn't apply. I'll only use facts you give me — nothing made up.\n\n` +
    `To start: **what's your full name, and which city are you based in?**`
  );
}
