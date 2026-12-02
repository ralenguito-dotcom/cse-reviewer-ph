import { LectureLesson } from '../types';

export const LECTURE_LESSONS: LectureLesson[] = [
  // ---- VERBAL ABILITY (3) ----
  {
    id: 'lec-v1',
    category: 'verbal',
    levels: ['professional', 'subprofessional'],
    title: 'Subject-Verb Agreement & Confused Words',
    readMinutes: 4,
    summary: 'Master the highest-frequency English grammar traps tested in every Philippine CSE.',
    keyPoints: [
      'Neither...nor / Either...or: The verb always agrees with the subject CLOSER to the verb.',
      '"The number of..." takes a SINGULAR verb (is/was); "A number of..." takes a PLURAL verb (are/were).',
      'Intervening phrases ("along with", "as well as", "together with") do NOT make a singular subject plural.',
      'Indefinite pronouns like Each, Every, Everyone, Nobody, and Either are always SINGULAR.',
      'Money, time, and distance treated as a single lump sum take a SINGULAR verb ("Ten thousand pesos WAS allocated").',
    ],
    cheatSheet: [
      'Affect (Verb = influence) vs Effect (Noun = result)',
      'Fewer (countable: fewer complaints) vs Less (uncountable: less water)',
      'Stationery (writing paper — E for Envelope) vs Stationary (not moving)',
      'Comply WITH • Proficient IN • Between you and ME',
    ],
    example: {
      prompt: 'Neither the mayor nor the councilors (was / were) informed of the delay.',
      solution: 'Nearest subject to the verb is "councilors" (plural) → Answer: WERE.',
    },
  },
  {
    id: 'lec-v2',
    category: 'verbal',
    levels: ['professional', 'subprofessional'],
    title: 'Paragraph Organization & Reading Hacks',
    readMinutes: 3,
    summary: 'Fast elimination techniques to solve paragraph ordering and reading passages without running out of time.',
    keyPoints: [
      'In Paragraph Organization, find the OPENING sentence first: it introduces the topic without starting with pronouns ("It", "They", "This") or transitions ("However", "Finally").',
      'Look for chronological glue words: First → Next → Then → Finally, or Problem → Solution → Result.',
      'In Reading Comprehension, read the QUESTION first so you know what to scan for in the passage.',
      'Avoid extreme answer choices containing "always", "never", "only", or "all" unless the passage explicitly states them.',
    ],
    cheatSheet: [
      'Step 1: Spot the topic sentence (no hanging pronouns)',
      'Step 2: Pair cause/effect or transition links (e.g., "As a result" comes after an action)',
      'Step 3: Check the choices—often knowing just the first and last sentence gives the exact answer!',
    ],
    example: {
      prompt: 'Sentences: (1) Finally, submit the form. (2) First, check the requirements. (3) Next, fill out every blank.',
      solution: 'Time markers give 2 → 3 → 1 immediately.',
    },
  },
  {
    id: 'lec-v3',
    category: 'verbal',
    levels: ['professional', 'subprofessional'],
    title: 'Filipino Verbal Mastery (Wastong Gamit)',
    readMinutes: 4,
    summary: 'Essential Filipino grammar distinctions and idioms (Sawikain) frequently tested in CSE.',
    keyPoints: [
      'NANG vs NG: Use "nang" before adverbs ("tumakbo nang mabilis"), repeated verbs ("lakad nang lakad"), or as "when/so that". Use "ng" before nouns ("bumili ng aklat").',
      'RIN/RAW vs DIN/DAW: Use R (rin/raw) after vowels and W/Y ("sasama rin"). Use D (din/daw) after consonants ("aalis din").',
      'PAHIRIN vs PAHIRAN: "Pahirin" = wipe off/remove (pawis); "Pahiran" = apply onto (langis).',
      'MAY vs MAYROON: Use "may" directly before nouns/verbs/adjectives; use "mayroon" before pronouns ("mayroon kaming") or the particle "ba".',
      'SUBUKIN vs SUBUKAN: "Subukin" = test/try something’s quality; "Subukan" = spy on someone secretly.',
    ],
    cheatSheet: [
      'Bukas ang palad = Matulungin / mapagbigay',
      'Ningas-kugon = Masigasig lang sa simula',
      'Balat-sibuyas = Maramdamin / sensitibo',
      'Maralita = Mahirap • Batugan = Tamad',
    ],
    example: {
      prompt: 'Tumakbo (ng / nang) mabilis ang mensahero.',
      solution: '"Mabilis" is an adverb describing how he ran → Answer: NANG.',
    },
  },

  // ---- NUMERICAL ABILITY (3) ----
  {
    id: 'lec-n1',
    category: 'numerical',
    levels: ['professional', 'subprofessional'],
    title: 'PEMDAS, Fractions & Percentage Shortcuts',
    readMinutes: 4,
    summary: 'Compute percentages, discounts, and order of operations in seconds without a calculator.',
    keyPoints: [
      'PEMDAS Left-to-Right Rule: Multiplication & Division have EQUAL priority (solve left-to-right!). Same for Addition & Subtraction.',
      '10% Mental Math Trick: Move the decimal 1 place left for 10%, halve it for 5%, move 2 places left for 1%. Combine them for any percent!',
      'Original Price After Discount: Divide the sale price by (1 - discount%). Never just add the discount % back!',
      'Successive Discounts Trap: 10% off followed by 10% off is NOT 20% off — multiply 0.90 × 0.90 = 0.81 (19% total discount).',
    ],
    cheatSheet: [
      '15% of 28,000 = 10% (2,800) + 5% (1,400) = 4,200',
      '% Change = (New - Old) ÷ Old × 100%',
      'Dividing Fractions: Keep, Change, Flip → (a/b) ÷ (c/d) = (a/b) × (d/c)',
    ],
    example: {
      prompt: 'After a 20% discount, a laptop costs ₱24,000. Find the original price.',
      solution: '₱24,000 is 80% (0.80) of original → 24,000 ÷ 0.80 = ₱30,000.',
    },
  },
  {
    id: 'lec-n2',
    category: 'numerical',
    levels: ['professional', 'subprofessional'],
    title: 'Classic CSE Word Problem Formulas',
    readMinutes: 5,
    summary: 'One-glance formulas for Work, Age, Distance, Ratio, Averages, and Simple Interest.',
    keyPoints: [
      'Work Together: Add individual hourly rates (1/A + 1/B = 1/T), or use shortcut T = (A × B) ÷ (A + B).',
      'Distance / Rate / Time: D = R × T. Moving in opposite directions → ADD speeds. Same direction → SUBTRACT speeds.',
      'Ratio Division: Add the ratio parts first, divide the total by the sum of parts, then multiply by the target part.',
      'Averages: Total Sum = Average × Count. To find a missing score, subtract current sum from target sum.',
      'Simple Interest: I = P × r × t (always convert r to decimal and t to years).',
    ],
    cheatSheet: [
      'Work Shortcut (2 workers): Time = (A × B) / (A + B)',
      'Distance: D = R × T   |   Simple Interest: I = P × r × t',
      'Age Problems: Let the younger person = x, write future ages as (x + years)',
    ],
    example: {
      prompt: 'Ana encodes a report in 6 hrs; Ben in 3 hrs. How long working together?',
      solution: 'Using shortcut: (6 × 3) ÷ (6 + 3) = 18 ÷ 9 = 2 hours.',
    },
  },
  {
    id: 'lec-n3',
    category: 'numerical',
    levels: ['professional', 'subprofessional'],
    title: 'Number Series, Algebra & Geometry Basics',
    readMinutes: 4,
    summary: 'Spot hidden patterns in number sequences and recall must-know geometry formulas.',
    keyPoints: [
      'Number Series Strategy: First subtract consecutive terms. If the differences grow steadily (+3, +5, +7, +9), add the next difference!',
      'If numbers jump rapidly, check multiplication patterns like (×2 + 1) or squares/cubes (1, 4, 9, 16, 25).',
      'If numbers bounce up and down, check alternating operations (e.g., ×2, -2, ×2, -2) or two interleaved series.',
      'Algebra: Whatever you do to one side of the equation, do to the other; isolate x cleanly.',
    ],
    cheatSheet: [
      'Rectangle: Area = L × W   |   Perimeter = 2(L + W)',
      'Triangle: Area = ½ × base × height   |   Angles sum = 180°',
      'Quadrilateral interior angles sum = 360°',
      'Pythagorean Theorem: a² + b² = c² (watch for 3-4-5 and 6-8-10 triangles!)',
    ],
    example: {
      prompt: 'Next number in 3, 6, 11, 18, 27, ___?',
      solution: 'Differences are +3, +5, +7, +9 → next difference is +11 → 27 + 11 = 38.',
    },
  },

  // ---- ANALYTICAL ABILITY (3 - Pro) ----
  {
    id: 'lec-a1',
    category: 'analytical',
    levels: ['professional'],
    title: 'Word Analogies: The Bridge Sentence Method',
    readMinutes: 3,
    summary: 'Never guess word analogies—build a precise 1-sentence bridge between the first pair.',
    keyPoints: [
      'Turn A : B into a specific sentence ("A THERMOMETER measures TEMPERATURE"), then plug C and each choice into the exact same sentence.',
      'Check direction! If A is the tool and B is the user (SCALPEL : SURGEON), then C must be the tool and D the user (GAVEL : JUDGE).',
      'Common CSE relationship types: Synonym/Antonym, Degree (Frugal : Stingy), Cause/Effect, Part-to-Whole, Tool-to-User, Worker-to-Creation.',
    ],
    cheatSheet: [
      'Worker : Creation → Architect : Blueprint :: Composer : Score',
      'Degree → Frugal : Stingy :: Confident : Arrogant',
      'Lack of → Drought : Rain :: Famine : Food',
    ],
    example: {
      prompt: 'ARCHIVE : DOCUMENTS :: MUSEUM : _____',
      solution: 'Bridge: "An ARCHIVE preserves DOCUMENTS" → "A MUSEUM preserves ARTIFACTS."',
    },
  },
  {
    id: 'lec-a2',
    category: 'analytical',
    levels: ['professional'],
    title: 'Syllogisms, Assumptions & Logical Deduction',
    readMinutes: 4,
    summary: 'Solve logic and critical reasoning items strictly from the premises—never bring outside assumptions.',
    keyPoints: [
      'Modus Ponens: If P → Q, and P is true, then Q MUST be true.',
      'Modus Tollens: If P → Q, and Q is FALSE, then P MUST be FALSE ("If it rains, ceremony moves indoors. It did NOT move indoors → It did not rain").',
      'Beware of "Some": "All roses are flowers; some flowers fade" does NOT prove that any rose fades!',
      'Identifying Assumptions: An assumption is the UNSTATED bridge required for the author’s conclusion to make sense.',
    ],
    cheatSheet: [
      '"All A are B" does NOT mean "All B are A"',
      '"Only X are Y" means "All Y are X"',
      'Ad Hominem fallacy = attacking the person instead of the argument',
    ],
    example: {
      prompt: 'Only passers are interviewed. Pia was interviewed. What follows?',
      solution: '"Only X are Y" → All interviewed people are passers → Pia passed.',
    },
  },
  {
    id: 'lec-a3',
    category: 'analytical',
    levels: ['professional'],
    title: 'Data Interpretation & Logical Ordering',
    readMinutes: 3,
    summary: 'Quick sketching methods for ranking puzzles, letter series, and chart/budget questions.',
    keyPoints: [
      'For Ranking/Ordering questions, immediately write symbols on scratch paper: "A > B" or draw vertical floor slots 1–4.',
      'For Letter Series, write A=1 to Z=26 (anchor points: E=5, J=10, O=15, T=20, Y=25 — "EJOTY") to spot +3 or -2 jumps instantly.',
      'For Pie Chart / Budget questions, subtract percentages FIRST before multiplying by the total (saves two multiplications!).',
    ],
    cheatSheet: [
      'EJOTY Anchor: E(5), J(10), O(15), T(20), Y(25)',
      'Budget Difference Trick: (45% - 15%) × ₱10M = 30% × ₱10M = ₱3M',
    ],
    example: {
      prompt: 'Letter series: B, E, H, K, N, ___',
      solution: 'Positions: 2, 5, 8, 11, 14 (+3 each) → 17th letter is Q.',
    },
  },

  // ---- CLERICAL ABILITY (3 - Sub-Pro) ----
  {
    id: 'lec-c1',
    category: 'clerical',
    levels: ['subprofessional'],
    title: 'ARMA Alphabetizing & Filing Rules',
    readMinutes: 4,
    summary: 'Follow standard filing rules used in the Sub-Professional Clerical Ability exam.',
    keyPoints: [
      'Personal Names: Index by Surname first, then First Name, then Middle Initial (e.g., Santos, Marco B.).',
      'Prefixes like San, Santa, De, Del, Dela are treated as part of the surname (ignore spaces when alphabetizing letter-by-letter).',
      'Ignore initial articles ("The", "A", "An") at the start of business names ("The Manila Trading" → filed under Manila).',
      'Titles (Dr., Atty., Engr., Sr.) are placed at the end in parentheses and only used to break identical ties.',
      'Nothing comes before something ("San" comes before "Santos"), and digits (24-Hour) come before letters (A–Z).',
    ],
    cheatSheet: [
      'Order: Numbers (0-9) → Letters (A-Z)',
      'Ignore "The" at the start of company names',
      'De Guzman → Dela Cruz → Del Rosario (D-E-G, D-E-L-A, D-E-L-R)',
    ],
    example: {
      prompt: 'Which comes first: "The Manila Corp." or "Makati Supplies"?',
      solution: 'Ignore "The" → Compare "Manila" vs "Makati" → Makati Supplies comes first.',
    },
  },
  {
    id: 'lec-c2',
    category: 'clerical',
    levels: ['subprofessional'],
    title: 'High-Frequency CSE Spelling & Proofreading',
    readMinutes: 3,
    summary: 'Spot transposed digits in Data Checking and memorize the most commonly misspelled government words.',
    keyPoints: [
      'Data Checking Technique: Compare codes in 3-to-4 character CHUNKS from left to right (e.g., 249 | 817 | 603). Watch for transposed digits (817 vs 871) and lookalikes (B vs 8, O vs 0, m vs n).',
      'Double-Letter Traps: Accommodation (cc, mm), Occurrence (cc, rr), Embarrass (rr, ss), Committee (mm, tt, ee), Personnel (nn).',
      'I-before-E Rule: "Receive", "Deceive", "Perceive" (after C, use E before I).',
    ],
    cheatSheet: [
      'Bureaucracy • Superintendent • Questionnaire • Liaison',
      'Government (don’t drop the first N!) • Definitely (no A!)',
      'Conscientious • Maintenance • Privilege • Separate',
    ],
    example: {
      prompt: 'Spot the error: PH-CSC-2026-08491-B vs PH-CSC-2026-08419-B',
      solution: 'Last chunk has transposed digits: 91 vs 19.',
    },
  },
  {
    id: 'lec-c3',
    category: 'clerical',
    levels: ['subprofessional'],
    title: 'Office Procedures & Correspondence',
    readMinutes: 3,
    summary: 'Know essential administrative terms, filing methods, and professional office etiquette.',
    keyPoints: [
      'Confidential Mail: NEVER open it—log its receipt in the incoming logbook and deliver it sealed straight to the addressee.',
      'Tickler File: A chronological follow-up file organized by date to track deadlines.',
      'OUT Guide: Placed inside a filing cabinet whenever a folder is borrowed so everyone knows who has it.',
      'Cross-Referencing: Placing a pointer sheet under an alternate name/subject when a file could be searched two ways.',
      'Memoranda are for internal agency directives; cc: = carbon copy; bcc: = blind carbon copy (hidden recipients); Encl. = attached documents.',
    ],
    cheatSheet: [
      'Chronological = by Date   |   Geographical = by Location',
      'Routing Slip = lists officials who must read/act on a document in order',
      'Unambiguous Date Format: "March 4, 2026" (avoids 03/04 confusion)',
    ],
    example: {
      prompt: 'What do you place in a cabinet when a folder is temporarily borrowed?',
      solution: 'An OUT guide (or charge-out card) showing borrower and date.',
    },
  },

  // ---- GENERAL INFORMATION (3) ----
  {
    id: 'lec-g1',
    category: 'general_info',
    levels: ['professional', 'subprofessional'],
    title: '1987 Philippine Constitution Essentials',
    readMinutes: 5,
    summary: 'High-yield constitutional facts, numbers, and branches of government tested in General Information.',
    keyPoints: [
      'Article II, Sec. 1: The Philippines is a democratic and republican State. Sovereignty resides in the people.',
      'Executive (Art. VII): President must be at least 40 yrs old; serves ONE 6-year term (no re-election). Martial Law max initial period = 60 days.',
      'Legislative (Art. VI): 24 Senators (6-yr term, max 2 consecutive); House of Representatives (3-yr term, max 3 consecutive). Congress declares state of war (2/3 vote, voting separately).',
      'Judicial (Art. VIII): Supreme Court = 1 Chief Justice + 14 Associate Justices (15 total); mandatory retirement age = 70.',
      '3 Constitutional Commissions (Art. IX): CSC, COMELEC, and COA. (Note: CHR is under Art. XIII, NOT Art. IX!)',
      'Impeachment (Art. XI): House INITIATES; Senate TRIES and decides. Highest budget priority (Art. XIV) = Education.',
    ],
    cheatSheet: [
      'Voting Age: 18   |   President Min Age: 40   |   SC Retirement: 70',
      'Bill of Rights (Art. III): Due process, equal protection, no double jeopardy',
      'Ombudsman (Art. XI) = "Protector of the People"   |   National Language = Filipino',
    ],
    example: {
      prompt: 'Which is NOT one of the three Constitutional Commissions under Article IX?',
      solution: 'Commission on Human Rights (CHR) — the three under Art. IX are CSC, COMELEC, and COA.',
    },
  },
  {
    id: 'lec-g2',
    category: 'general_info',
    levels: ['professional', 'subprofessional'],
    title: 'R.A. 6713 Code of Conduct & SALN Rules',
    readMinutes: 4,
    summary: 'Memorize the 8 Norms of Conduct, response deadlines, and SALN filing dates under RA 6713.',
    keyPoints: [
      'RA 6713 = Code of Conduct and Ethical Standards for Public Officials and Employees (enforced by CSC).',
      'Prompt Action Rule (Sec. 5a): Respond to public letters and requests within 15 working days from receipt.',
      'Annual Performance Report (Sec. 5b): Submit within 45 working days from the end of the year.',
      'SALN Deadlines (Sec. 8): Within 30 days after assumption of office, on or before APRIL 30 every year, and within 30 days after separation.',
      'Conflict of Interest (Sec. 9): Resign from private business within 30 days; divest shareholdings within 60 days.',
      'Prohibited Acts (Sec. 7d): No soliciting or accepting gifts, favors, or loans in connection with official duties.',
    ],
    cheatSheet: [
      '8 NORMS OF CONDUCT (Mnemonic: C-P-J-P-R-N-C-S):',
      '1. Commitment to Public Interest  2. Professionalism  3. Justness & Sincerity  4. Political Neutrality',
      '5. Responsiveness to the Public  6. Nationalism & Patriotism  7. Commitment to Democracy  8. Simple Living',
    ],
    example: {
      prompt: 'What is the annual deadline for filing the SALN under RA 6713?',
      solution: 'On or before April 30 of every year.',
    },
  },
  {
    id: 'lec-g3',
    category: 'general_info',
    levels: ['professional', 'subprofessional'],
    title: 'Peace, Human Rights & Environmental Laws',
    readMinutes: 4,
    summary: 'Distinguish Philippine constitutional writs, human rights milestones, and key environmental R.A. numbers.',
    keyPoints: [
      'UDHR: Adopted by the UN General Assembly on December 10, 1948 (celebrated annually as International Human Rights Day).',
      '4 Key Writs: Habeas Corpus (unlawful detention), Amparo (right to life, liberty & security), Habeas Data (informational privacy), Kalikasan (large-scale environmental damage across 2+ cities/provinces).',
      'Major Human Rights Laws: R.A. 9710 (Magna Carta of Women), R.A. 8371 (IPRA — Indigenous Peoples’ Rights Act).',
      'Positive Peace = presence of social justice & equality (not just absence of war).',
      'Key Environmental Laws: R.A. 9003 (Ecological Solid Waste Management — segregate at source!), R.A. 8749 (Clean Air Act), R.A. 9275 (Clean Water Act).',
    ],
    cheatSheet: [
      'RA 9003 = Solid Waste   |   RA 8749 = Clean Air   |   RA 9275 = Clean Water',
      'CO₂ = main greenhouse gas   |   Ozone layer (stratosphere) blocks UV',
      'DENR = lead agency for Philippine environment & natural resources',
    ],
    example: {
      prompt: 'Which writ protects citizens from severe environmental damage affecting two or more provinces?',
      solution: 'Writ of Kalikasan.',
    },
  },
];
