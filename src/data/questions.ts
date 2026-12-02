import { Question } from '../types';
import { VERBAL_QUESTIONS } from './banks/verbal';
import { NUMERICAL_QUESTIONS } from './banks/numerical';
import { ANALYTICAL_QUESTIONS } from './banks/analytical';
import { CLERICAL_QUESTIONS } from './banks/clerical';
import { GENERAL_INFO_QUESTIONS } from './banks/generalInfo';

export const QUESTION_BANK: Question[] = [
  ...VERBAL_QUESTIONS,
  ...NUMERICAL_QUESTIONS,
  ...ANALYTICAL_QUESTIONS,
  ...CLERICAL_QUESTIONS,
  ...GENERAL_INFO_QUESTIONS,
];
