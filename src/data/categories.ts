import { CategoryMeta, CategoryId } from '../types';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'verbal',
    name: 'Verbal Ability',
    shortName: 'Verbal',
    description: 'Grammar, vocabulary, paragraph organization, and reading comprehension.',
    levels: ['professional', 'subprofessional'],
    color: '#1f4f8a',
    bgClass: 'bg-[#dbe8f7]',
    borderClass: 'border-[#c1d8f1]',
    textClass: 'text-[#1f4f8a]',
  },
  {
    id: 'numerical',
    name: 'Numerical Ability',
    shortName: 'Numerical',
    description: 'Basic operations, fractions, percentages, ratios, and word problems.',
    levels: ['professional', 'subprofessional'],
    color: '#10a06d',
    bgClass: 'bg-[#d9f0e4]',
    borderClass: 'border-[#bfe4d1]',
    textClass: 'text-[#0b6b48]',
  },
  {
    id: 'analytical',
    name: 'Analytical Ability',
    shortName: 'Analytical',
    description: 'Word association, logic, assumptions, conclusions, and data interpretation.',
    levels: ['professional'],
    color: '#a16207',
    bgClass: 'bg-[#f6ead0]',
    borderClass: 'border-[#ead7ad]',
    textClass: 'text-[#7a5410]',
  },
  {
    id: 'clerical',
    name: 'Clerical Ability',
    shortName: 'Clerical',
    description: 'Alphabetizing, filing, spelling, proofreading, and office procedures.',
    levels: ['subprofessional'],
    color: '#9f1239',
    bgClass: 'bg-[#f6dede]',
    borderClass: 'border-[#ecc4c4]',
    textClass: 'text-[#8a2a2a]',
  },
  {
    id: 'general_info',
    name: 'General Information',
    shortName: 'Gen Info',
    description: '1987 PH Constitution, RA 6713, Peace & Human Rights, and Environment.',
    levels: ['professional', 'subprofessional'],
    color: '#1d6a5f',
    bgClass: 'bg-[#d6efeb]',
    borderClass: 'border-[#b9e2dc]',
    textClass: 'text-[#1d6a5f]',
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta>
);
