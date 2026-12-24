// components/recruitment/public/types.ts
// Tipos das respostas públicas do portal de carreiras (src/recruitment/careers-portal).

import type { ContractType, Paginated, WorkMode } from '../types';

export interface PortalInfo {
  name: string;
  logoUrl: string | null;
  primaryColor: string | null;
  bannerUrl: string | null;
  aboutText: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface PublicVacancyItem {
  id: string;
  slug: string;
  title: string;
  location: string | null;
  workMode: WorkMode | null;
  contractType: ContractType | null;
  closingDate: string | null;
  publishedAt: string | null;
  salaryMin: string | null;
  salaryMax: string | null;
  currency: string;
}

export interface PublicVacancyDetail extends PublicVacancyItem {
  code: string;
  description: string | null;
  mission: string | null;
  responsibilities: string | null;
  mandatoryRequirements: string[] | null;
  desirableRequirements: string[] | null;
  technicalSkills: string[] | null;
  behavioralSkills: string[] | null;
  languages: string[] | null;
  education: string | null;
  experience: string | null;
  benefits: string | null;
  professionalArea: string | null;
  professionalCategory: string | null;
  educationField: string | null;
  summary: string | null;
  dailyActivities: string | null;
  expectedResults: string | null;
  challenges: string | null;
  teamInfo: string | null;
  companyOffer: string | null;
  careerProgression: string | null;
  minExperienceYears: number | null;
  desiredExperienceYears: number | null;
  preferredTechnicalSkills: string[] | null;
  preferredBehavioralSkills: string[] | null;
  preferredLanguages: string[] | null;
  certifications: string[] | null;
  preferredCertifications: string[] | null;
  subsidies: string[] | null;
  additionalBenefits: string[] | null;
  specificKnowledge: string[] | null;
  country: string | null;
  province: string | null;
  municipality: string | null;
  workAddress: string | null;
  workSchedule: string | null;
  workRegime: string | null;
  travelAvailability: boolean | null;
  commuteAvailability: boolean | null;
  relocationAvailability: boolean | null;
  salaryPeriod: string | null;
  salaryNegotiable: boolean;
  compensationRegime: string | null;
  questions: { question: string; type: 'YES_NO' | 'NUMBER' | 'TEXT' }[];
}

export type PublicVacancyList = Paginated<PublicVacancyItem>;

export interface ApplyResult {
  applicationId: string;
  trackingToken: string;
}

export interface TrackStatus {
  /** Aviso de transparência quando há apoio de IA na triagem (null = sem IA). */
  aiNotice?: { text: string; canRequestReview: boolean } | null;
  vacancy: { title: string } | null;
  candidateFirstName: string;
  status: 'ACTIVE' | 'HIRED' | 'REJECTED' | 'WITHDRAWN' | 'TALENT_POOL';
  stage: string | null;
  appliedAt: string;
  timeline: { stage: string; at: string }[];
}
