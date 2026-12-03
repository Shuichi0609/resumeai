import { Type } from '@google/genai';

// Gemini structured-output schemas. Every field is required so the model always
// returns the full shape; unknown values come back as "" or [].
const str = { type: Type.STRING };
const strArr = { type: Type.ARRAY, items: str };
const obj = (properties) => ({
  type: Type.OBJECT,
  properties,
  required: Object.keys(properties),
  propertyOrdering: Object.keys(properties),
});
const list = (properties) => ({ type: Type.ARRAY, items: obj(properties) });

export const resumeSchema = obj({
  personal: obj({
    fullName: str, headline: str, email: str, phone: str,
    location: str, linkedin: str, github: str, portfolio: str,
  }),
  summary: str,
  education: list({ institution: str, degree: str, field: str, location: str, startYear: str, endYear: str, grade: str }),
  skills: list({ category: str, items: strArr }),
  projects: list({ name: str, role: str, techStack: strArr, link: str, startDate: str, endDate: str, bullets: strArr }),
  experience: list({ title: str, organization: str, location: str, type: str, startDate: str, endDate: str, bullets: strArr }),
  certifications: list({ name: str, issuer: str, date: str, link: str }),
  achievements: strArr,
  languages: list({ name: str, proficiency: str }),
  extracurriculars: list({ role: str, organization: str, description: str }),
});

export const STAGES = ['collecting', 'confirming', 'generated'];

export const chatResponseSchema = obj({
  reply: { ...str, description: 'Message shown to the student. Short, friendly, uses **bold** for the question.' },
  resume: resumeSchema,
  stage: { type: Type.STRING, enum: STAGES },
  action: { type: Type.STRING, enum: ['none', 'generate'] },
  quickReplies: { ...strArr, description: '0-3 short tap-to-send suggestions' },
});

export const generateResponseSchema = obj({
  resume: resumeSchema,
  message: { ...str, description: 'One or two sentences telling the student what was improved.' },
});
