import type { LucideIcon } from 'lucide-react';
import {
  FileText,
  PenLine,
  Calculator,
  FlaskConical,
  Cpu,
  HardDrive,
  Hash,
  CircuitBoard,
  Wrench,
  Network,
  Binary,
  BookOpen,
  Sigma,
  Atom,
  Gauge,
  Waves,
  Code,
  Zap,
  Rocket,
} from 'lucide-react';

export type ResourceType = 'pyq' | 'notes' | 'formula' | 'lab';

export type BranchId = 'cse' | 'ece' | 'mech';

export interface Branch {
  id: BranchId;
  name: string;
  short: string;
  color: string;
  icon: LucideIcon;
}

export interface Subject {
  id: string;
  name: string;
  short: string;
  icon: LucideIcon;
}

export interface Resource {
  id: string;
  title: string;
  branch: BranchId;
  semester: number;
  subject: string;
  subjectShort: string;
  type: ResourceType;
  contributor: string;
  contributorInitials: string;
  fileSize: string;
  pages: number;
  upvotes: number;
  uploadedDaysAgo: number;
  color: string;
  fileUrl?: string;
}

export interface ExamItem {
  id: string;
  title: string;
  subject: string;
  daysLeft: number;
  date: string;
  type: 'midterm' | 'endterm' | 'quiz' | 'practical';
}

export const RESOURCE_TYPE_META: Record<
  ResourceType,
  { label: string; icon: LucideIcon; color: string; chip: string }
> = {
  pyq: {
    label: 'PYQ',
    icon: FileText,
    color: 'text-amber-600',
    chip: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  notes: {
    label: 'Handwritten Notes',
    icon: PenLine,
    color: 'text-brand-600',
    chip: 'bg-brand-50 text-brand-700 border-brand-200',
  },
  formula: {
    label: 'Formula Sheet',
    icon: Calculator,
    color: 'text-sky-600',
    chip: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  lab: {
    label: 'Lab Manual',
    icon: FlaskConical,
    color: 'text-rose-600',
    chip: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export const BRANCHES: Branch[] = [
  { id: 'cse', name: 'Computer Science', short: 'CSE', color: 'brand', icon: Cpu },
  { id: 'ece', name: 'Electronics', short: 'ECE', color: 'sky', icon: CircuitBoard },
  { id: 'mech', name: 'Mechanical', short: 'MECH', color: 'amber', icon: Wrench },
];

// First-year (Semester 1) common subjects shared across all branches.
export const FIRST_YEAR_SUBJECTS: Subject[] = [
  { id: 'cp', name: 'Computer Programming', short: 'CP', icon: Code },
  { id: 'mea', name: 'Mechanical Engineering and Automation', short: 'MEA', icon: Wrench },
  { id: 'eee', name: 'Electrical and Electronics Engineering', short: 'EEE', icon: Zap },
  { id: 'et', name: 'Emerging Technology', short: 'ET', icon: Rocket },
  { id: 'eng-math', name: 'Engineering Mathematics', short: 'MATH', icon: Sigma },
  { id: 'sci-eng', name: 'Science for Engineering', short: 'SFE', icon: Atom },
];

// Branch-specific subjects for Semester 2 onwards.
export const SUBJECTS: Record<BranchId, Subject[]> = {
  cse: [
    { id: 'ds', name: 'Data Structures', short: 'DS', icon: Network },
    { id: 'os', name: 'Operating Systems', short: 'OS', icon: HardDrive },
    { id: 'dbms', name: 'Database Systems', short: 'DBMS', icon: Binary },
    { id: 'math', name: 'Engineering Math', short: 'MATH', icon: Sigma },
    { id: 'coa', name: 'Comp. Architecture', short: 'COA', icon: Cpu },
    { id: 'dsa', name: 'Algorithms', short: 'DSA', icon: Hash },
  ],
  ece: [
    { id: 'analog', name: 'Analog Circuits', short: 'AC', icon: Waves },
    { id: 'digital', name: 'Digital Electronics', short: 'DE', icon: Binary },
    { id: 'signals', name: 'Signals & Systems', short: 'SS', icon: Atom },
    { id: 'math', name: 'Engineering Math', short: 'MATH', icon: Sigma },
    { id: 'edc', name: 'Electronic Devices', short: 'EDC', icon: CircuitBoard },
  ],
  mech: [
    { id: 'thermo', name: 'Thermodynamics', short: 'THERMO', icon: Gauge },
    { id: 'fluid', name: 'Fluid Mechanics', short: 'FLUID', icon: Waves },
    { id: 'som', name: 'Strength of Materials', short: 'SOM', icon: Wrench },
    { id: 'math', name: 'Engineering Math', short: 'MATH', icon: Sigma },
  ],
};

// Resolve the subject list shown for a given branch + semester.
// Semester 1 is the common first-year curriculum across all branches.
export function subjectsFor(branch: BranchId, semester: number): Subject[] {
  if (semester === 1) return FIRST_YEAR_SUBJECTS;
  return SUBJECTS[branch];
}

const COLOR_POOL = ['#16a85f', '#0d8449', '#f88607', '#0ea5e9', '#dc2626', '#7c3aed', '#0891b2', '#db2777'];

const RESOURCE_TITLES: { [k in ResourceType]: string[] } = {
  pyq: [
    'Mid-Semester Examination',
    'End-Semester Examination',
    'Supplementary Exam Paper',
    'Internal Assessment Test',
    'University Question Paper',
  ],
  notes: [
    'Complete Unit Notes',
    'Handwritten Class Notes',
    'Topic-wise Revision Notes',
    'Chapter Summary Notes',
  ],
  formula: ['Formula Booklet', 'Quick Reference Sheet', 'Important Formulas'],
  lab: ['Lab Record Manual', 'Lab Observation Notebook', 'Experiment Manual'],
};

const CONTRIBUTORS = [
  { name: 'Aarav Mehta', initials: 'AM' },
  { name: 'Priya Sharma', initials: 'PS' },
  { name: 'Rahul Verma', initials: 'RV' },
  { name: 'Sneha Iyer', initials: 'SI' },
  { name: 'Karan Singh', initials: 'KS' },
  { name: 'Ananya Rao', initials: 'AR' },
  { name: 'Dev Patel', initials: 'DP' },
  { name: 'Meera Nair', initials: 'MN' },
];

function pick<T>(arr: T[], i: number): T {
  return arr[i % arr.length];
}

function buildResource(
  i: number,
  branch: BranchId,
  semester: number,
  subjectId: string,
  type: ResourceType,
  colorIndex: number,
): Resource {
  const subject = subjectsFor(branch, semester).find((s) => s.id === subjectId)!;
  const titleBase = pick(RESOURCE_TITLES[type], i);
  const contributor = pick(CONTRIBUTORS, i);
  const yearSuffix = type === 'pyq' ? ` 20${19 + (i % 4)}` : '';
  const sizeNum = 1.2 + ((i * 7) % 12) + (type === 'pyq' ? 0.4 : 0);
  const pages = type === 'formula' ? 2 + (i % 3) : type === 'lab' ? 24 + (i % 18) : 8 + (i % 14);
  return {
    id: `res-${branch}-${i}`,
    title: `${titleBase}${yearSuffix}`,
    branch,
    semester,
    subject: subject.name,
    subjectShort: subject.short,
    type,
    contributor: contributor.name,
    contributorInitials: contributor.initials,
    fileSize: `${sizeNum.toFixed(1)} MB`,
    pages,
    upvotes: 18 + ((i * 13) % 240),
    uploadedDaysAgo: (i * 3) % 90,
    color: COLOR_POOL[colorIndex % COLOR_POOL.length],
  };
}

export const INITIAL_RESOURCES: Resource[] = [
  buildResource(0, 'cse', 3, 'ds', 'pyq', 0),
  buildResource(1, 'cse', 3, 'os', 'notes', 1),
  buildResource(2, 'cse', 5, 'dbms', 'pyq', 2),
  buildResource(3, 'cse', 5, 'coa', 'formula', 3),
  buildResource(4, 'cse', 3, 'ds', 'lab', 4),
  buildResource(5, 'cse', 7, 'dsa', 'notes', 5),
  buildResource(6, 'ece', 1, 'eng-math', 'pyq', 6),
  buildResource(7, 'ece', 3, 'analog', 'notes', 7),
  buildResource(8, 'ece', 3, 'digital', 'lab', 0),
  buildResource(9, 'ece', 5, 'signals', 'formula', 1),
  buildResource(10, 'cse', 3, 'dbms', 'formula', 2),
  buildResource(11, 'cse', 3, 'math', 'notes', 3),
  buildResource(12, 'cse', 3, 'coa', 'pyq', 4),
  buildResource(13, 'cse', 5, 'os', 'lab', 5),
  buildResource(14, 'ece', 3, 'digital', 'pyq', 6),
  buildResource(15, 'ece', 3, 'signals', 'notes', 7),
  buildResource(16, 'mech', 2, 'thermo', 'pyq', 0),
  buildResource(17, 'mech', 4, 'som', 'formula', 1),
  buildResource(18, 'mech', 4, 'fluid', 'notes', 2),
  buildResource(19, 'mech', 6, 'thermo', 'lab', 3),
  buildResource(20, 'cse', 1, 'cp', 'notes', 4),
  buildResource(21, 'cse', 2, 'os', 'pyq', 5),
  buildResource(22, 'cse', 4, 'dbms', 'notes', 6),
  buildResource(23, 'cse', 6, 'dsa', 'formula', 7),
  buildResource(24, 'cse', 8, 'coa', 'pyq', 0),
  buildResource(25, 'ece', 1, 'eng-math', 'notes', 1),
  buildResource(26, 'ece', 2, 'analog', 'pyq', 2),
  buildResource(27, 'ece', 4, 'digital', 'notes', 3),
  buildResource(28, 'ece', 6, 'signals', 'formula', 4),
  buildResource(29, 'ece', 8, 'edc', 'pyq', 5),
  buildResource(30, 'mech', 1, 'sci-eng', 'notes', 6),
  buildResource(31, 'mech', 2, 'thermo', 'formula', 7),
  buildResource(32, 'mech', 3, 'fluid', 'pyq', 0),
  buildResource(33, 'mech', 5, 'som', 'notes', 1),
  buildResource(34, 'mech', 7, 'thermo', 'pyq', 2),
];

export const EXAMS: ExamItem[] = [
  { id: 'ex-1', title: 'Midterm: Operating Systems', subject: 'OS', daysLeft: 4, date: 'Oct 29, 2026', type: 'midterm' },
  { id: 'ex-2', title: 'Endterm: Database Systems', subject: 'DBMS', daysLeft: 12, date: 'Nov 6, 2026', type: 'endterm' },
  { id: 'ex-3', title: 'Quiz: Data Structures', subject: 'DS', daysLeft: 2, date: 'Oct 27, 2026', type: 'quiz' },
  { id: 'ex-4', title: 'Practical: Analog Circuits', subject: 'AC', daysLeft: 8, date: 'Nov 2, 2026', type: 'practical' },
  { id: 'ex-5', title: 'Endterm: Algorithms', subject: 'DSA', daysLeft: 21, date: 'Nov 15, 2026', type: 'endterm' },
];

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export function filterPills(): { id: ResourceType | 'all'; label: string; icon: LucideIcon }[] {
  return [
    { id: 'all', label: 'All', icon: BookOpen },
    { id: 'pyq', label: 'PYQs', icon: RESOURCE_TYPE_META.pyq.icon },
    { id: 'notes', label: 'Handwritten Notes', icon: RESOURCE_TYPE_META.notes.icon },
    { id: 'formula', label: 'Formula Sheets', icon: RESOURCE_TYPE_META.formula.icon },
    { id: 'lab', label: 'Lab Manuals', icon: RESOURCE_TYPE_META.lab.icon },
  ];
}
