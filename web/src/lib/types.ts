export interface Profile {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  timezone: string;
  currency: string;
  role?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  problem: string | null;
  rootCause: string | null;
  solution: string | null;
  conceptLearned: string | null;
  codeSnippet: string | null;
  language: string | null;
  projectName: string | null;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface JournalTag {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface BugEntry {
  id: string;
  bugCode: string | null;
  title: string;
  projectName: string | null;
  technology: string | null;
  errorMessage: string | null;
  errorType: string | null;
  cause: string | null;
  solution: string | null;
  status: "open" | "in_progress" | "solved" | "closed" | string;
  severity: "low" | "medium" | "high" | "critical" | string;
  tags: string[] | null;
  createdAt: string;
  updatedAt: string;
  solvedAt: string | null;
}

export interface JobWebsite {
  id: string;
  name: string;
  url: string | null;
  status: "active" | "inactive" | "archived" | string;
  notes: string | null;
  totalApplications?: number;
  lastAppliedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface JobApplication {
  id: string;
  companyName: string;
  position: string;
  salaryRange: string | null;
  location: string | null;
  jobType: string | null;
  status: string;
  applicationDate: string;
  jobDescription: string | null;
  notes: string | null;
  url: string | null;
  isFavorite: boolean;
  websiteId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Interview {
  id: string;
  jobId: string;
  round: number;
  interviewType: string;
  scheduledAt: string | null;
  durationMinutes: number | null;
  location: string | null;
  meetingUrl: string | null;
  interviewerName: string | null;
  interviewerEmail: string | null;
  notes: string | null;
  status: string;
  createdAt: string;
}

export interface JobContact {
  id: string;
  jobId: string;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  notes: string | null;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  goal: string | null;
  status: string;
  priority: string;
  progress: string | null;
  startDate: string | null;
  targetDate: string | null;
  techStack: string[] | null;
  gitRepository: string | null;
  documentationUrl: string | null;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectTask {
  id: string;
  projectId: string;
  milestoneId: string | null;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  dueDate: string | null;
  completedAt: string | null;
  tags: string[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  completedAt: string | null;
  isCompleted: boolean;
  createdAt: string;
}

export interface Habit {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string;
  targetValue: string | null;
  unit: string | null;
  frequency: string;
  targetDays: number[] | null;
  reminderTime: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HabitLog {
  id: string;
  habitId: string;
  logDate: string;
  value: string;
  notes: string | null;
  mood: string | null;
  createdAt: string;
}

export interface DailyMetric {
  id: string;
  metricDate: string;
  sleepHours: string | null;
  studyHours: string | null;
  codingHours: string | null;
  exerciseMinutes: number | null;
  readingMinutes: number | null;
  screenTimeMinutes: number | null;
  deepWorkHours: string | null;
  mood: number | null;
  energyLevel: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HabitStat {
  id: string;
  name: string;
  currentStreak: number;
  longestStreak: number;
  totalLogs: number;
  last90Days: string[];
}

export interface Subscription {
  id: string;
  name: string;
  description: string | null;
  provider: string | null;
  category: string | null;
  amount: string;
  currency: string;
  billingCycle: string;
  nextRenewalDate: string | null;
  startDate: string | null;
  paymentMethod: string | null;
  isActive: boolean;
  reminderDays: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionPayment {
  id: string;
  subscriptionId: string;
  amount: string;
  paymentDate: string;
  notes: string | null;
  createdAt: string;
}

export interface InventoryCategory {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  categoryId: string | null;
  name: string;
  description: string | null;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  purchaseDate: string | null;
  purchasePrice: string | null;
  currentValue: string | null;
  condition: string;
  location: string | null;
  warrantyExpiry: string | null;
  tags: string[] | null;
  photoUrls: string[] | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BookmarkCollection {
  id: string;
  name: string;
  description: string | null;
  color: string;
  icon: string | null;
  parentId: string | null;
  createdAt: string;
}

export interface Bookmark {
  id: string;
  collectionId: string | null;
  title: string;
  url: string;
  description: string | null;
  notes: string | null;
  status: string;
  rating: number | null;
  isFavorite: boolean;
  tags: string[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardData {
  isAdmin?: boolean;
  projects: { total: number; active: number };
  tasks: { total: number; todo: number; inProgress: number; done: number };
  habits: { habitId: string; habitName: string; completedDays: number }[];
  jobs: { total: number; interview: number; offer: number; rejected: number };
  bugs: { total: number; open: number; solved: number };
  subscriptions: { monthlyCost: string };
}

export interface JobStats {
  total: number;
  byStatus: Record<string, number>;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
  recent30Days: number;
}

export interface DemoDb {
  profile: Profile;
  journal: JournalEntry[];
  journalTags: JournalTag[];
  bugs: BugEntry[];
  jobs: JobApplication[];
  jobWebsites: JobWebsite[];
  jobInterviews: Interview[];
  jobContacts: JobContact[];
  projects: Project[];
  projectTasks: ProjectTask[];
  projectMilestones: Milestone[];
  habits: Habit[];
  habitLogs: HabitLog[];
  dailyMetrics: DailyMetric[];
  subscriptions: Subscription[];
  subscriptionPayments: SubscriptionPayment[];
  inventory: InventoryItem[];
  inventoryCategories: InventoryCategory[];
  bookmarks: Bookmark[];
  bookmarkCollections: BookmarkCollection[];
}
