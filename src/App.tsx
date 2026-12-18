import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Slash,
  Menu,
  X,
  ChevronRight,
  FileText,
  Download,
  Eye,
  ArrowUp,
  Plus,
  Upload,
  Clock,
  GraduationCap,
  Flame,
  CheckCircle2,
  Sparkles,
  Library,
  CalendarDays,
  ArrowUpRight,
  Layers,
  Filter,
  BookOpen,
  Moon,
  Sun,
  Target,
  TrendingUp,
  Bookmark,
  Zap,
  FolderOpen,
  ArrowRight,
  Award,
  BarChart3,
  Hash,
  Calculator,
  UserRound,
  LogOut,
  Timer,
  Play,
  Pause,
  BookmarkCheck,
  CalendarPlus,
  Trash2,
  Palette,
  RotateCcw,
  SkipForward,
  Coffee,
  Brain,
  type LucideIcon,
} from 'lucide-react';
import { AppearanceProvider, useAppearance } from '@/lib/appearance';
import { SettingsPanel } from '@/components/SettingsPanel';
import { RatingsReviews, RequestBoard, StudyGoalCard, LeaderboardCard } from '@/components/CommunityFeatures';
import { Reveal } from '@/lib/useReveal';
import {
  BRANCHES,
  subjectsFor,
  INITIAL_RESOURCES,
  EXAMS,
  SEMESTERS,
  RESOURCE_TYPE_META,
  filterPills,
  type BranchId,
  type ResourceType,
  type Resource,
} from '@/data';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { ToastProvider, useToast } from '@/components/Toast';
import { AdminPanel } from '@/admin/AdminPanel';
import { getMyRole } from '@/lib/adminApi';
import type { StaffRole } from '@/lib/adminApi';
import { ShieldCheck, CalendarPlus as CalSubscribe, Copy as CopyIcon } from 'lucide-react';

type FilterId = ResourceType | 'all';

type StudyActivity = {
  study_date: string;
  minutes: number;
};

type PersonalExam = {
  id: string;
  title: string;
  subject: string;
  exam_date: string;
  exam_type: string;
};

type StoredResource = {
  id: string;
  title: string;
  branch: BranchId;
  semester: number;
  subject: string;
  subject_short: string;
  resource_type: ResourceType;
  contributor: string;
  contributor_initials: string;
  file_size: string;
  pages: number;
  file_path: string | null;
  upvotes: number;
  created_at: string;
};

function storedToResource(row: StoredResource): Resource {
  const branchColor = row.branch === 'ece' ? '#0ea5e9' : row.branch === 'mech' ? '#f88607' : '#16a85f';
  return {
    id: row.id,
    title: row.title,
    branch: row.branch,
    semester: row.semester,
    subject: row.subject,
    subjectShort: row.subject_short,
    type: row.resource_type,
    contributor: row.contributor,
    contributorInitials: row.contributor_initials,
    fileSize: row.file_size,
    pages: row.pages,
    upvotes: row.upvotes,
    uploadedDaysAgo: Math.max(0, Math.floor((Date.now() - new Date(row.created_at).getTime()) / 86400000)),
    color: branchColor,
    fileUrl: row.file_path ?? undefined,
  };
}

export default function App() {
  return (
    <AppearanceProvider>
      <ToastProvider>
        <Root />
      </ToastProvider>
    </AppearanceProvider>
  );
}

function Root() {
  const [path, setPath] = useState(() => window.location.pathname);
  useEffect(() => {
    function onPop() { setPath(window.location.pathname); }
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  if (path === '/admin') {
    return (
      <AppearanceProvider>
        <AdminGate />
      </AppearanceProvider>
    );
  }
  return <AppInner />;
}

function AdminGate() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);
  if (!ready) return null;
  if (!session) return <AdminSignIn />;
  return <AdminPanel session={session} />;
}

function AdminSignIn() {
  const navigate = (to: string) => { window.history.pushState({}, '', to); window.dispatchEvent(new PopStateEvent('popstate')); };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { push } = useToast();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      const msg = err.message.toLowerCase();
      setError(msg.includes('invalid login credentials')
        ? 'That email and password do not match an account.'
        : 'Could not sign in — please try again.');
      setBusy(false);
      return;
    }
    const { data: sessionData } = await supabase.auth.getSession();
    const role = await getMyRole(sessionData.data.session);
    if (role !== 'admin' && role !== 'moderator') {
      push('error', 'Not authorized — this area is for moderators and admins.');
      await supabase.auth.signOut();
      navigate('/');
      return;
    }
    setBusy(false);
  }

  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="glass-strong w-full max-w-md rounded-[28px] overflow-hidden animate-scale-in">
        <div className="relative overflow-hidden bg-ink-900 px-6 py-7 text-white">
          <div className="relative z-10">
            <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 grid place-items-center mb-5"><ShieldCheck className="w-5 h-5 text-brand-300" /></div>
            <p className="text-[11px] uppercase tracking-[0.18em] font-800 text-brand-300">SemVault staff</p>
            <h2 className="font-display font-800 text-2xl mt-2">Admin sign in</h2>
            <p className="text-white/55 text-sm mt-2">This area is only for moderators and admins.</p>
          </div>
          <div className="absolute -right-12 -top-20 w-48 h-48 rounded-full border-[28px] border-brand-400/15" />
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] font-800 text-ink-500 mb-1.5">Email address</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100" />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] font-800 text-ink-500 mb-1.5">Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100" />
          </div>
          {error && <p className="text-xs font-600 text-rose-600 bg-rose-50 rounded-xl px-3 py-2.5">{error}</p>}
          <button type="submit" disabled={busy} className="w-full flex items-center justify-center gap-2 rounded-xl bg-ink-900 text-white px-4 py-3 text-sm font-800 hover:bg-ink-800 disabled:opacity-60 transition-colors">
            {busy ? <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            {busy ? 'Checking access…' : 'Sign in to admin panel'}
          </button>
          <button type="button" onClick={() => navigate('/')} className="w-full text-xs font-700 text-ink-400 hover:text-ink-600">Back to SemVault home</button>
        </form>
      </div>
    </div>
  );
}

function AppInner() {
  const { dark, toggleDark } = useAppearance();
  const [branch, setBranch] = useState<BranchId>('cse');
  const [semester, setSemester] = useState<number>(3);
  const [filter, setFilter] = useState<FilterId>('all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [resources, setResources] = useState<Resource[]>(INITIAL_RESOURCES);
  const [previewResource, setPreviewResource] = useState<Resource | null>(null);
  const [resourcesLoading, setResourcesLoading] = useState(true);
  const [contributeOpen, setContributeOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [studyActivity, setStudyActivity] = useState<StudyActivity[]>([]);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [personalExams, setPersonalExams] = useState<PersonalExam[]>([]);
  const [myRole, setMyRole] = useState<StaffRole>('user');
  const searchRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    void getMyRole(session).then((role) => { if (active) setMyRole(role); });
    return () => { active = false; };
  }, [session]);

  useEffect(() => {
    let active = true;
    async function loadStudyActivity() {
      if (!session) {
        setStudyActivity([]);
        return;
      }
      const { data, error } = await supabase.from('study_activity').select('study_date, minutes').order('study_date', { ascending: true });
      if (active && !error && data) setStudyActivity(data as StudyActivity[]);
    }
    void loadStudyActivity();
    return () => {
      active = false;
    };
  }, [session]);

  useEffect(() => {
    let active = true;
    async function loadWorkspace() {
      if (!session) {
        setBookmarks([]);
        setPersonalExams([]);
        return;
      }
      const [{ data: bookmarkRows }, { data: examRows }] = await Promise.all([
        supabase.from('bookmarks').select('resource_id'),
        supabase.from('personal_exams').select('id, title, subject, exam_date, exam_type').order('exam_date', { ascending: true }),
      ]);
      if (active) {
        setBookmarks((bookmarkRows ?? []).map((row) => row.resource_id as string));
        setPersonalExams((examRows ?? []) as PersonalExam[]);
      }
    }
    void loadWorkspace();
    return () => {
      active = false;
    };
  }, [session]);

  useEffect(() => {
    let active = true;
    async function loadResources() {
      const { data, error } = await supabase.from('resources').select('*').eq('status', 'approved').order('created_at', { ascending: false });
      if (active && !error && data) {
        setResources([...data.map((row) => storedToResource(row as StoredResource)), ...INITIAL_RESOURCES]);
      }
      if (active) setResourcesLoading(false);
    }
    void loadResources();
    return () => {
      active = false;
    };
  }, []);

  // Smooth scroll to a section, accounting for the sticky header.
  const scrollToSection = useCallback((target: string) => {
    const el = document.getElementById(target) ?? libraryRef.current;
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  // Global "/" shortcut focuses search
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setPreviewResource(null);
        setContributeOpen(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Subject list reflects the common first-year curriculum when semester is 1.
  const subjectsForBranch = subjectsFor(branch, semester);

  const visibleResources = useMemo(() => {
    return resources.filter((r) => {
      if (r.branch !== branch) return false;
      if (r.semester !== semester) return false;
      if (filter !== 'all' && r.type !== filter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${r.title} ${r.subject} ${r.contributor} ${r.subjectShort}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [resources, branch, semester, filter, query]);

  const branchCounts = useMemo(() => {
    const m: Record<BranchId, number> = { cse: 0, ece: 0, mech: 0 };
    resources.forEach((r) => (m[r.branch] += 1));
    return m;
  }, [resources]);

  const todayStudyMinutes = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    return studyActivity.find((item) => item.study_date === todayKey)?.minutes ?? 0;
  }, [studyActivity]);

  function upvote(id: string) {
    setResources((prev) => prev.map((r) => (r.id === id ? { ...r, upvotes: r.upvotes + 1 } : r)));
  }

  async function addResource(
    input: Omit<Resource, 'id' | 'upvotes' | 'uploadedDaysAgo' | 'fileUrl'>,
    file?: File,
  ): Promise<void> {
    if (file && (file.size > 25 * 1024 * 1024 || !['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png'].includes(file.type))) {
      throw new Error('This file type or size is not supported.');
    }

    let filePath: string | null = null;
    if (file) {
      const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '');
      filePath = `${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from('semvault-files').upload(filePath, file, { contentType: file.type, upsert: false });
      if (uploadError) {
        console.error('resource file upload failed', uploadError);
        throw new Error('Could not upload this file. Please try again.');
      }
    }

    const { data, error } = await supabase.from('resources').insert({
      title: input.title,
      branch: input.branch,
      semester: input.semester,
      subject: input.subject,
      subject_short: input.subjectShort,
      resource_type: input.type,
      contributor: input.contributor,
      contributor_initials: input.contributorInitials,
      file_size: file ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : input.fileSize,
      pages: input.pages,
      file_path: filePath,
      status: 'pending',
      uploader_id: session?.user.id ?? null,
    }).select('*').maybeSingle();

    if (error || !data) {
      console.error('resource record creation failed', error);
      if (filePath) await supabase.storage.from('semvault-files').remove([filePath]);
      throw new Error('Could not save this resource. Please try again.');
    }

    // New uploads await moderation — they appear in the library once approved.
  }

  async function toggleBookmark(resourceId: string): Promise<void> {
    if (!session) {
      setAuthOpen(true);
      return;
    }
    if (bookmarks.includes(resourceId)) {
      const { error } = await supabase.from('bookmarks').delete().eq('resource_id', resourceId).eq('user_id', session.user.id);
      if (!error) setBookmarks((items) => items.filter((id) => id !== resourceId));
      return;
    }
    const { error } = await supabase.from('bookmarks').insert({ resource_id: resourceId, user_id: session.user.id });
    if (!error) setBookmarks((items) => [...items, resourceId]);
  }

  async function addExam(input: Omit<PersonalExam, 'id'>): Promise<void> {
    if (!session) {
      setAuthOpen(true);
      return;
    }
    const { data, error } = await supabase.from('personal_exams').insert({ ...input, user_id: session.user.id }).select('id, title, subject, exam_date, exam_type').maybeSingle();
    if (!error && data) setPersonalExams((items) => [...items, data as PersonalExam].sort((a, b) => a.exam_date.localeCompare(b.exam_date)));
  }

  async function removeExam(id: string): Promise<void> {
    const { error } = await supabase.from('personal_exams').delete().eq('id', id);
    if (!error) setPersonalExams((items) => items.filter((exam) => exam.id !== id));
  }

  async function logStudy(date: string, minutes: number): Promise<void> {
    if (!session || minutes <= 0) return;
    const { data, error } = await supabase.from('study_activity').upsert({ user_id: session.user.id, study_date: date, minutes }, { onConflict: 'user_id,study_date' }).select('study_date, minutes').maybeSingle();
    if (!error && data) {
      setStudyActivity((items) => [...items.filter((item) => item.study_date !== date), data as StudyActivity].sort((a, b) => a.study_date.localeCompare(b.study_date)));
    }
  }

  function downloadResource(resource: Resource) {
    if (resource.fileUrl) {
      const { data } = supabase.storage.from('semvault-files').getPublicUrl(resource.fileUrl);
      window.open(data.publicUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setPreviewResource(resource);
  }

  return (
    <div className="relative min-h-screen text-ink-900 overflow-x-clip">
      {/* Animated liquid blobs */}
      <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="blob bg-brand-300 w-[34rem] h-[34rem] -top-40 -left-32 animate-float" />
        <div className="blob bg-amber-200 w-[28rem] h-[28rem] top-1/3 -right-40 animate-float-slow" style={{ animationDelay: '2s' }} />
        <div className="blob bg-sky-200 w-[30rem] h-[30rem] bottom-0 left-1/4 animate-float" style={{ animationDelay: '4s' }} />
      </div>
      <Navbar
        onContribute={() => setContributeOpen(true)}
        onMenu={() => setSidebarOpen(true)}
        onSettings={() => setSettingsOpen(true)}
        dark={dark}
        onToggleTheme={toggleDark}
        session={session}
        role={myRole}
        onAuth={() => setAuthOpen(true)}
        onSignOut={() => void supabase.auth.signOut()}
        onNavigate={scrollToSection}
      />

      <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
        {/* Hero / search */}
        <Hero
          query={query}
          setQuery={setQuery}
          searchFocused={searchFocused}
          setSearchFocused={setSearchFocused}
          searchRef={searchRef}
          totalCount={resources.length}
        />

        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr_320px] gap-6 pb-20">
          {/* Sidebar (desktop) */}
          <aside id="branches" className="hidden lg:block">
            <Sidebar
              branch={branch}
              setBranch={setBranch}
              semester={semester}
              setSemester={setSemester}
              subjects={subjectsForBranch}
              branchCounts={branchCounts}
            />
          </aside>

          {/* Main */}
          <main id="library" ref={libraryRef} className="min-w-0 scroll-mt-20">
            <FilterBar filter={filter} setFilter={setFilter} count={visibleResources.length} />

            {resourcesLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((item) => <div key={item} className="glass rounded-2xl h-[254px] animate-pulse" />)}
              </div>
            ) : visibleResources.length === 0 ? (
              <EmptyState onContribute={() => setContributeOpen(true)} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {visibleResources.map((r, i) => (
                  <ResourceCard
                    key={r.id}
                    resource={r}
                    index={i}
                    onUpvote={() => upvote(r.id)}
                    onPreview={() => setPreviewResource(r)}
                    onDownload={() => downloadResource(r)}
                    bookmarked={bookmarks.includes(r.id)}
                    onBookmark={() => void toggleBookmark(r.id)}
                  />
                ))}
              </div>
            )}
          </main>

          {/* Right rail */}
          <aside className="hidden lg:block space-y-5">
            <ExamWidget branch={branch} semester={semester} />
            <StatCard resources={resources} />
            <ContributorsCard resources={resources} />
          </aside>
        </div>
        <DashboardSections
          branch={branch}
          semester={semester}
          resources={resources}
          onSemesterChange={setSemester}
          onFilterChange={setFilter}
          session={session}
          studyActivity={studyActivity}
          onLogStudy={logStudy}
          onAuth={() => setAuthOpen(true)}
          bookmarks={bookmarks}
          onToggleBookmark={toggleBookmark}
          personalExams={personalExams}
          onAddExam={addExam}
          onRemoveExam={removeExam}
        />
        <section id="community" className="pb-24 space-y-8 max-w-[1400px] mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <StudyGoalCard session={session} studyMinutes={todayStudyMinutes} onAuth={() => setAuthOpen(true)} />
            <LeaderboardCard session={session} onAuth={() => setAuthOpen(true)} />
          </div>
          <RequestBoard session={session} onAuth={() => setAuthOpen(true)} />
        </section>
        <PublisherCredit />
      </div>

      <nav className="lg:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 rounded-2xl border border-white/60 bg-white/85 backdrop-blur-xl shadow-lift px-2 py-2" aria-label="Mobile navigation">
        <button onClick={() => document.getElementById('library')?.scrollIntoView({ behavior: 'smooth' })} className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-ink-600 hover:bg-brand-50 hover:text-brand-700"><Library className="w-4 h-4" /><span className="text-[10px] font-800">Library</span></button>
        <button onClick={() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })} className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-ink-600 hover:bg-brand-50 hover:text-brand-700"><Timer className="w-4 h-4" /><span className="text-[10px] font-800">Study</span></button>
        <button onClick={() => document.getElementById('contributors')?.scrollIntoView({ behavior: 'smooth' })} className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-ink-600 hover:bg-brand-50 hover:text-brand-700"><GraduationCap className="w-4 h-4" /><span className="text-[10px] font-800">Community</span></button>
        <button onClick={() => setAuthOpen(true)} className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-ink-600 hover:bg-brand-50 hover:text-brand-700"><UserRound className="w-4 h-4" /><span className="text-[10px] font-800">Account</span></button>
      </nav>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-ink-950/40 animate-fade-in" onClick={() => setSidebarOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-[280px] glass-strong animate-slide-up overflow-y-auto scrollbar-thin rounded-none">
            <div className="flex items-center justify-between p-4 border-b border-ink-100">
              <span className="font-display font-700 text-lg">Browse</span>
              <button onClick={() => setSidebarOpen(false)} className="p-2 rounded-lg hover:bg-ink-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4">
              <Sidebar
                branch={branch}
                setBranch={setBranch}
                semester={semester}
                setSemester={setSemester}
                subjects={subjectsForBranch}
                branchCounts={branchCounts}
              />
            </div>
          </div>
        </div>
      )}

      {previewResource && (
        <PreviewModal resource={previewResource} onClose={() => setPreviewResource(null)} session={session} onAuth={() => setAuthOpen(true)} />
      )}
      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} configured={supabaseConfigured} />}
      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
      {contributeOpen && (
        <ContributeModal
          onClose={() => setContributeOpen(false)}
          onSubmit={addResource}
          defaultBranch={branch}
          defaultSemester={semester}
        />
      )}
    </div>
  );
}

/* ------------------------------- Navbar ------------------------------- */
function Navbar({
  onContribute,
  onMenu,
  onSettings,
  dark,
  onToggleTheme,
  session,
  role,
  onAuth,
  onSignOut,
  onNavigate,
}: {
  onContribute: () => void;
  onMenu: () => void;
  onSettings: () => void;
  dark: boolean;
  onToggleTheme: () => void;
  session: Session | null;
  role: StaffRole;
  onAuth: () => void;
  onSignOut: () => void;
  onNavigate: (target: string) => void;
}) {
  return (
    <header className="sticky top-0 z-40 glass !rounded-none border-x-0 border-t-0">
      <div className="mx-auto max-w-[1400px] px-4 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={onMenu} className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-ink-100">
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 grid place-items-center shadow-soft">
              <Library className="w-5 h-5 text-white" />
            </div>
            <div className="leading-none">
              <div className="font-display font-800 text-[17px] tracking-tight">
                Sem<span className="text-brand-600">Vault</span>
              </div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-ink-400 font-600 mt-0.5">
                PYQ &amp; Notes Engine
              </div>
            </div>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-1 text-sm font-500 text-ink-500">
          <button onClick={() => onNavigate('library')} className="px-3 py-2 rounded-lg hover:bg-ink-100 hover:text-ink-900 transition-colors">Library</button>
          <button onClick={() => onNavigate('branches')} className="px-3 py-2 rounded-lg hover:bg-ink-100 hover:text-ink-900 transition-colors">Branches</button>
          <button onClick={() => onNavigate('contributors')} className="px-3 py-2 rounded-lg hover:bg-ink-100 hover:text-ink-900 transition-colors">Contributors</button>
          <button onClick={() => onNavigate('about')} className="px-3 py-2 rounded-lg hover:bg-ink-100 hover:text-ink-900 transition-colors">About</button>
          {(role === 'admin' || role === 'moderator') && (
            <button onClick={() => { window.history.pushState({}, '', '/admin'); window.dispatchEvent(new PopStateEvent('popstate')); }} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-brand-700 dark:text-brand-300 font-700 hover:bg-brand-50 dark:hover:bg-white/10 transition-colors">
              <ShieldCheck className="w-4 h-4" /> Admin
            </button>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggleTheme}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="group/theme p-2.5 rounded-xl border border-ink-200/70 bg-white/40 hover:bg-white/70 transition-all duration-200 hover:scale-105"
          >
            {dark ? <Sun className="w-4 h-4 text-amber-300 group-hover/theme:rotate-45 transition-transform duration-300" /> : <Moon className="w-4 h-4 text-ink-600 group-hover/theme:-rotate-12 transition-transform duration-300" />}
          </button>
          <button
            onClick={onSettings}
            aria-label="Open appearance settings"
            className="group/palette p-2.5 rounded-xl border border-ink-200/70 bg-white/40 hover:bg-white/70 transition-all duration-200 hover:scale-105"
          >
            <Palette className="w-4 h-4 text-ink-600 group-hover/palette:rotate-12 transition-transform duration-300" />
          </button>
          {session ? (
            <button onClick={onSignOut} className="hidden sm:flex items-center gap-2 text-sm font-600 px-3.5 py-2 rounded-xl border border-ink-200 hover:border-ink-300 hover:bg-ink-50 transition-colors" title="Sign out">
              <UserRound className="w-4 h-4 text-brand-600" />
              <span className="max-w-[130px] truncate">{session.user.email}</span>
              <LogOut className="w-3.5 h-3.5 text-ink-400" />
            </button>
          ) : (
            <button onClick={onAuth} className="hidden sm:flex items-center gap-2 text-sm font-600 px-3.5 py-2 rounded-xl border border-ink-200 hover:border-ink-300 hover:bg-ink-50 transition-colors">
              <UserRound className="w-4 h-4" /> Sign in
            </button>
          )}
          <button
            onClick={onContribute}
            className="group/con relative flex items-center gap-2 text-sm font-600 px-3.5 py-2 rounded-xl bg-ink-900 text-white hover:bg-ink-800 transition-all shadow-soft hover:shadow-glow hover:-translate-y-0.5"
          >
            <Plus className="w-4 h-4 transition-transform group-hover/con:rotate-90 duration-300" />
            <span className="hidden sm:inline">Contribute</span>
          </button>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------- Hero ------------------------------- */
function Hero({
  query,
  setQuery,
  searchFocused,
  setSearchFocused,
  searchRef,
  totalCount,
}: {
  query: string;
  setQuery: (v: string) => void;
  searchFocused: boolean;
  setSearchFocused: (v: boolean) => void;
  searchRef: React.Ref<HTMLInputElement>;
  totalCount: number;
}) {
  return (
    <section className="relative overflow-hidden pt-8 pb-6">
      <div className="absolute inset-0 grid-paper opacity-40 pointer-events-none" />
      <div className="glow-orb w-72 h-72 -top-10 right-10 opacity-40" aria-hidden />
      <div className="relative">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-ink-200 shadow-soft text-xs font-600 text-ink-600 mb-4">
          <span className="relative flex h-2 w-2 text-brand-500 live-dot">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-500" />
          </span>
          {totalCount} resources live · 3 branches · 8 semesters
        </div>
        <h1 className="font-display font-800 text-3xl sm:text-4xl md:text-5xl tracking-tight text-ink-900 max-w-3xl leading-[1.08] animate-slide-up relative z-10">
          Every past paper, every note. <span className="text-shimmer relative">One vault<span className="absolute -bottom-1 left-0 right-0 h-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-lime-400 opacity-70" /></span>.
        </h1>
        <p className="mt-3 text-ink-500 text-base sm:text-lg max-w-2xl animate-slide-up" style={{ animationDelay: '80ms' }}>
          Browse semester-wise PYQs, handwritten notes, formula sheets and lab manuals — curated by students, for students.
        </p>

        {/* Search */}
        <div className="mt-6 max-w-2xl">
          <div
            className={`glass-shine flex items-center gap-3 rounded-2xl transition-all duration-200 ${
              searchFocused ? 'ring-4 ring-brand-200/70 scale-[1.01]' : ''
            } glass animate-slide-up`}
            style={{ animationDelay: '140ms' }}
          >
            <Search className={`w-5 h-5 ml-4 shrink-0 transition-colors duration-200 ${searchFocused ? 'text-brand-600' : 'text-ink-400'}`} />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder="Search by title, subject, contributor…"
              className="flex-1 bg-transparent outline-none py-3.5 text-[15px] placeholder:text-ink-400"
            />
            <kbd className="mr-3 hidden sm:flex items-center gap-1 px-2 py-1 rounded-md bg-ink-100 border border-ink-200 text-[11px] font-600 text-ink-500 font-mono">
              <Slash className="w-3 h-3" />
            </kbd>
          </div>
          <p className="mt-2 text-xs text-ink-400 px-1">
            Tip: press <kbd className="font-mono font-600 bg-ink-100 border border-ink-200 rounded px-1.5 py-0.5">/</kbd> anywhere to jump to search.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------- Sidebar ------------------------------- */
function Sidebar({
  branch,
  setBranch,
  semester,
  setSemester,
  subjects,
  branchCounts,
}: {
  branch: BranchId;
  setBranch: (b: BranchId) => void;
  semester: number;
  setSemester: (s: number) => void;
  subjects: { id: string; name: string; short: string; icon: LucideIcon }[];
  branchCounts: Record<BranchId, number>;
}) {
  return (
    <div className="space-y-6">
      {/* Branch */}
      <div className="bg-white rounded-2xl border border-ink-100 shadow-soft p-3">
        <div className="flex items-center gap-2 px-2 pb-2 pt-1">
          <Layers className="w-4 h-4 text-ink-400" />
          <span className="text-[11px] uppercase tracking-[0.16em] font-700 text-ink-400">Branch</span>
        </div>
        <div className="space-y-1">
          {BRANCHES.map((b) => {
            const active = b.id === branch;
            const Icon = b.icon;
            return (
              <button
                key={b.id}
                onClick={() => setBranch(b.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                  active ? 'glass-dark text-white' : 'hover:bg-white/60 text-ink-700'
                }`}
              >
                <span
                  className={`w-8 h-8 rounded-lg grid place-items-center transition-all duration-200 ${
                    active ? 'bg-white/15 text-white' : 'bg-white/50 text-ink-500 group-hover:bg-white group-hover:scale-110'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="flex-1 text-left">
                  <span className="block text-sm font-700">{b.name}</span>
                  <span className={`block text-[11px] font-500 ${active ? 'text-white/60' : 'text-ink-400'}`}>
                    {b.short} · {branchCounts[b.id]} items
                  </span>
                </span>
                {active && <ChevronRight className="w-4 h-4" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Semester */}
      <div className="glass rounded-2xl p-3 animate-slide-up" style={{ animationDelay: '60ms' }}>
        <div className="flex items-center gap-2 px-2 pb-2 pt-1">
          <CalendarDays className="w-4 h-4 text-ink-400" />
          <span className="text-[11px] uppercase tracking-[0.16em] font-700 text-ink-400">Semester</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {SEMESTERS.map((s) => {
            const active = s === semester;
            return (
              <button
                key={s}
                onClick={() => setSemester(s)}
                className={`relative py-2 rounded-lg text-sm font-700 transition-all duration-200 ${
                  active
                    ? 'bg-brand-500 text-white shadow-glow scale-105'
                    : 'bg-white/50 text-ink-600 hover:bg-white hover:scale-105'
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subjects */}
      <div className="glass rounded-2xl p-3 animate-slide-up" style={{ animationDelay: '120ms' }}>
        <div className="flex items-center gap-2 px-2 pb-2 pt-1">
          <BookOpen className="w-4 h-4 text-ink-400" />
          <span className="text-[11px] uppercase tracking-[0.16em] font-700 text-ink-400">Subjects</span>
          <span className="ml-auto text-[10px] font-600 text-ink-400">{subjects.length}</span>
        </div>
        <div className="space-y-0.5">
          {subjects.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.id}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-ink-600 hover:bg-ink-50 cursor-default group"
              >
                <Icon className="w-4 h-4 text-ink-400 group-hover:text-brand-600 transition-colors" />
                <span className="flex-1 truncate font-500">{s.name}</span>
                <span className="text-[10px] font-700 font-mono text-ink-300">{s.short}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Filter bar ------------------------------- */
function FilterBar({ filter, setFilter, count }: { filter: FilterId; setFilter: (f: FilterId) => void; count: number }) {
  const pills = filterPills();
  return (
    <div className="flex items-center justify-between gap-3 mb-5">
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-thin pb-1 -mb-1">
        <Filter className="w-4 h-4 text-ink-400 shrink-0 mr-1 animate-fade-in" />
        {pills.map((p) => {
          const active = p.id === filter;
          const Icon = p.icon;
          return (
            <button
              key={p.id}
              onClick={() => setFilter(p.id)}
              className={`glass-shine flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-600 whitespace-nowrap transition-all duration-200 border ${
                active
                  ? 'bg-ink-900 text-white border-ink-900 shadow-soft scale-105'
                  : 'text-ink-600 border-white/40 hover:border-white/70 hover:scale-105'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 transition-transform duration-200 ${active ? 'scale-110' : ''}`} />
              {p.label}
            </button>
          );
        })}
      </div>
      <span className="hidden md:block text-xs font-600 text-ink-400 shrink-0">{count} results</span>
    </div>
  );
}

/* ------------------------------- Resource card ------------------------------- */
const ResourceCard = memo(function ResourceCard({
  resource,
  index,
  onUpvote,
  onPreview,
  onDownload,
  bookmarked,
  onBookmark,
}: {
  resource: Resource;
  index: number;
  onUpvote: () => void;
  onPreview: () => void;
  onDownload: () => void;
  bookmarked: boolean;
  onBookmark: () => void;
}) {
  const meta = RESOURCE_TYPE_META[resource.type];
  const TypeIcon = meta.icon;
  const [upvoted, setUpvoted] = useState(false);

  function handleUp() {
    if (upvoted) return;
    setUpvoted(true);
    onUpvote();
  }

  return (
    <article
      className="sweep-on-hover glass-shine group glass rounded-2xl lift-glow overflow-hidden flex flex-col animate-slide-up"
      style={{ animationDelay: `${Math.min(index * 40, 320)}ms` }}
    >
      {/* Top stripe */}
      <div
        className="h-1.5 w-full"
        style={{ background: `linear-gradient(90deg, ${resource.color}, ${resource.color}88)` }}
      />
      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-start gap-3">
          <div
            className="w-11 h-11 rounded-xl grid place-items-center shrink-0 border"
            style={{ backgroundColor: `${resource.color}14`, borderColor: `${resource.color}30`, color: resource.color }}
          >
            <TypeIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-700 uppercase tracking-wide border ${meta.chip}`}>
              {meta.label}
            </span>
            <h3 className="mt-1.5 font-display font-700 text-[15px] leading-snug text-ink-900 line-clamp-2">
              {resource.title}
            </h3>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-600">
          <span className="px-2 py-0.5 rounded-md bg-ink-100 text-ink-600">{resource.subjectShort}</span>
          <span className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 border border-brand-100">Sem {resource.semester}</span>
          <span className="text-ink-400 font-500">{resource.pages} pages</span>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-ink-400">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-ink-200 to-ink-300 grid place-items-center text-[10px] font-700 text-ink-600 shrink-0">
              {resource.contributorInitials}
            </div>
            <span className="truncate font-500">{resource.contributor}</span>
          </div>
          <span className="font-mono font-500 shrink-0">{resource.fileSize}</span>
        </div>

        <div className="mt-4 flex items-center gap-2 pt-3 border-t border-ink-100">
          <button
            onClick={handleUp}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-700 transition-all duration-200 ${
              upvoted
                ? 'bg-brand-500 text-white shadow-glow'
                : 'bg-ink-50 text-ink-600 hover:bg-brand-50 hover:text-brand-700 hover:scale-105'
            } ${upvoted ? 'animate-pop' : ''}`}
          >
            <ArrowUp className={`w-3.5 h-3.5 transition-transform duration-200 ${upvoted ? 'fill-current -translate-y-0.5 scale-110' : 'group-hover:-translate-y-0.5'}`} />
            {resource.upvotes + (upvoted ? 1 : 0)}
          </button>
          <button
            onClick={onPreview}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-700 bg-ink-900 text-white hover:bg-ink-800 transition-all duration-200 hover:shadow-soft"
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>
          <button onClick={onBookmark} className={`flex items-center justify-center px-2.5 py-1.5 rounded-lg text-xs font-700 border transition-colors ${bookmarked ? 'bg-amber-50 border-amber-200 text-amber-600' : 'border-ink-200 text-ink-600 hover:bg-ink-50'}`} title={bookmarked ? 'Remove saved material' : 'Save material'}><Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-current' : ''}`} /></button>
          <button
            onClick={onDownload}
            className="flex items-center justify-center px-2.5 py-1.5 rounded-lg text-xs font-700 border border-ink-200 text-ink-600 hover:bg-ink-50 transition-colors"
            title="Download"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
});

/* ------------------------------- Empty state ------------------------------- */
function EmptyState({ onContribute }: { onContribute: () => void }) {
  return (
    <div className="glass rounded-2xl border border-dashed border-ink-200/60 p-12 text-center animate-fade-in">
      <div className="w-14 h-14 rounded-2xl bg-ink-100 grid place-items-center mx-auto mb-4">
        <Search className="w-6 h-6 text-ink-400" />
      </div>
      <h3 className="font-display font-700 text-lg">No resources match this view</h3>
      <p className="text-ink-500 text-sm mt-1 max-w-sm mx-auto">
        Try a different semester, filter, or search term — or be the first to contribute to this set.
      </p>
      <button
        onClick={onContribute}
        className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ink-900 text-white text-sm font-600 hover:bg-ink-800"
      >
        <Plus className="w-4 h-4" />
        Contribute a resource
      </button>
    </div>
  );
}

/* ------------------------------- Exam widget ------------------------------- */
type DbExam = {
  id: string;
  title: string;
  exam_type: string;
  branch_id: string | null;
  semester: number | null;
  subject: string | null;
  exam_date: string;
  start_time: string | null;
  end_time: string | null;
  venue: string | null;
};

function ExamWidget({ branch, semester }: { branch: BranchId; semester: number }) {
  const [exams, setExams] = useState<DbExam[] | null>(null);
  const [subscribeOpen, setSubscribeOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const today = new Date().toISOString().slice(0, 10);
      const { data } = await supabase
        .from('exams')
        .select('*')
        .or(`branch_id.is.null,branch_id.eq.${branch}`)
        .or(`semester.is.null,semester.eq.${semester}`)
        .gte('exam_date', today)
        .order('exam_date', { ascending: true })
        .limit(6);
      if (active) setExams((data ?? []) as DbExam[]);
    })();
    return () => { active = false; };
  }, [branch, semester]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const urgent = (exams ?? [])
    .filter((e) => e.exam_date >= todayKey)
    .map((e) => ({ ...e, daysLeft: Math.max(0, Math.round((new Date(e.exam_date + 'T00:00:00').getTime() - new Date(todayKey + 'T00:00:00').getTime()) / 86400000)) }));

  function downloadIcs(exam: DbExam) {
    const pad = (n: number) => String(n).padStart(2, '0');
    const dt = (date: string, time?: string | null) => date.replace(/-/g, '') + 'T' + (time ?? '090000').replace(':', '') + '00';
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SemVault//Exam//EN',
      'BEGIN:VEVENT',
      `UID:${exam.id}@semvault`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART:${dt(exam.exam_date, exam.start_time)}`,
      `DTEND:${dt(exam.exam_date, exam.end_time ?? exam.start_time)}`,
      `SUMMARY:${exam.title}`,
      `LOCATION:${exam.venue ?? 'TBA'}`,
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${exam.title}`, 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([lines], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exam.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const feedUrl = `${window.location.origin}/functions/v1/ics-feed?branch=${branch}&semester=${semester}`;

  return (
    <div className="glass-shine glass rounded-2xl overflow-hidden animate-slide-up">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-ink-100/60 bg-gradient-to-r from-amber-50/60 to-transparent">
        <div className="w-8 h-8 rounded-lg bg-amber-100 grid place-items-center">
          <Clock className="w-4 h-4 text-amber-600" />
        </div>
        <div className="flex-1">
          <div className="font-display font-700 text-sm">Exam Countdown</div>
          <div className="text-[11px] text-ink-400 font-500">{branch.toUpperCase()} · Sem {semester} · upcoming</div>
        </div>
        <Flame className="w-4 h-4 text-amber-500" />
      </div>
      <div className="p-2 space-y-1">
        {exams === null ? (
          <div className="grid place-items-center py-8"><span className="w-5 h-5 rounded-full border-2 border-ink-200 border-t-brand-500 animate-spin" /></div>
        ) : urgent.length === 0 ? (
          <p className="text-xs text-ink-400 text-center py-6">No upcoming exams for this branch and semester yet.</p>
        ) : urgent.map((ex) => (
          <div key={ex.id} className="group flex items-center gap-3 px-2.5 py-2.5 rounded-xl hover:bg-ink-50 dark:hover:bg-white/5 transition-colors">
            <div className={`shrink-0 w-12 h-12 rounded-xl grid place-items-center text-center border transition-transform duration-200 group-hover:scale-105 ${ex.daysLeft <= 3 ? 'bg-rose-50 border-rose-200 text-rose-600' : ex.daysLeft <= 8 ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-ink-50 border-ink-200 text-ink-500'}`}>
              <div className="leading-none">
                <div className="text-lg font-display font-800 tabular-nums">{ex.daysLeft}</div>
                <div className="text-[9px] font-600 uppercase tracking-wide">{ex.daysLeft === 1 ? 'day' : 'days'}</div>
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-700 truncate">{ex.title}</div>
              <div className="text-[11px] text-ink-400 font-500 mt-0.5">
                {new Date(ex.exam_date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}{ex.venue ? ` · ${ex.venue}` : ''}
              </div>
            </div>
            <button
              onClick={() => downloadIcs(ex)}
              className="p-1.5 rounded-lg text-ink-300 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-white/10 transition-colors opacity-0 group-hover:opacity-100"
              title="Add to calendar (.ics)"
            >
              <CalSubscribe className="w-4 h-4" />
            </button>
            <span className={`text-[9px] font-700 uppercase tracking-wide px-1.5 py-0.5 rounded ${ex.exam_type === 'midterm' ? 'bg-amber-100 text-amber-700' : ex.exam_type === 'endterm' ? 'bg-rose-100 text-rose-700' : ex.exam_type === 'quiz' ? 'bg-sky-100 text-sky-700' : 'bg-brand-100 text-brand-700'}`}>
              {ex.exam_type}
            </span>
          </div>
        ))}
      </div>
      {exams !== null && (
        <button onClick={() => setSubscribeOpen(true)} className="w-full flex items-center justify-center gap-2 py-3 border-t border-ink-100/60 text-xs font-800 text-brand-700 dark:text-brand-300 hover:bg-brand-50/50 dark:hover:bg-white/5 transition-colors">
          <CalSubscribe className="w-3.5 h-3.5" /> Subscribe to calendar
        </button>
      )}
      {subscribeOpen && <SubscribeModal feedUrl={feedUrl} branch={branch} semester={semester} onClose={() => setSubscribeOpen(false)} />}
    </div>
  );
}

function SubscribeModal({ feedUrl, branch, semester, onClose }: { feedUrl: string; branch: BranchId; semester: number; onClose: () => void }) {
  const { push } = useToast();
  const [copied, setCopied] = useState(false);
  const webcal = feedUrl.replace(/^https:/, 'webcal:');
  const googleUrl = `https://calendar.google.com/calendar/u/0/r?cid=${btoa(unescape(encodeURIComponent(webcal))).replace(/=+$/, '')}`;
  const outlookUrl = `https://outlook.live.com/calendar/0/addfromcalendar?calendartype=other&url=${encodeURIComponent(webcal)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(feedUrl);
      setCopied(true);
      push('success', 'Feed link copied.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      push('error', 'Could not copy — select the link manually.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-md animate-fade-in" onClick={onClose} />
      <div className="relative glass-strong w-full sm:max-w-md sm:rounded-[24px] rounded-t-[24px] overflow-hidden animate-scale-in">
        <div className="px-6 py-5 border-b border-ink-100 dark:border-white/10">
          <h3 className="font-display font-800 text-lg">Subscribe to exam calendar</h3>
          <p className="text-xs text-ink-400 mt-1">{branch.toUpperCase()} · Semester {semester} — updates automatically when admins change exams.</p>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-2 rounded-xl bg-ink-100/70 dark:bg-white/10 px-3 py-2.5">
            <code className="flex-1 text-[11px] font-mono truncate text-ink-600 dark:text-ink-200">{feedUrl}</code>
            <button onClick={() => void copy()} className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-white/10 text-ink-400 hover:text-brand-600" title="Copy feed URL">
              {copied ? <CheckCircle2 className="w-4 h-4 text-brand-600" /> : <CopyIcon className="w-4 h-4" />}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <a href={googleUrl} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-ink-200 dark:border-white/10 py-2.5 text-center text-xs font-700 hover:bg-ink-50 dark:hover:bg-white/10">Google</a>
            <a href={webcal} className="rounded-xl border border-ink-200 dark:border-white/10 py-2.5 text-center text-xs font-700 hover:bg-ink-50 dark:hover:bg-white/10">Apple</a>
            <a href={outlookUrl} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-ink-200 dark:border-white/10 py-2.5 text-center text-xs font-700 hover:bg-ink-50 dark:hover:bg-white/10">Outlook</a>
          </div>
          <GhostBtn onClick={onClose} className="w-full justify-center">Close</GhostBtn>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Stat card ------------------------------- */
function StatCard({ resources }: { resources: Resource[] }) {
  const totalUp = resources.reduce((s, r) => s + r.upvotes, 0);
  const contributors = new Set(resources.map((r) => r.contributor)).size;
  const stats = [
    { label: 'Resources', value: resources.length, icon: FileText },
    { label: 'Upvotes', value: totalUp, icon: ArrowUp },
    { label: 'Contributors', value: contributors, icon: GraduationCap },
  ];
  return (
    <div className="glass-dark rounded-2xl p-5 text-white animate-slide-up" style={{ animationDelay: '60ms' }}>
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-4 h-4 text-brand-300" />
        <span className="text-[11px] uppercase tracking-[0.16em] font-700 text-white/60">Vault Stats</span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="text-center">
              <Icon className="w-4 h-4 text-brand-300 mx-auto mb-1.5" />
              <div className="font-display font-800 text-2xl">{s.value}</div>
              <div className="text-[10px] uppercase tracking-wide text-white/50 font-600">{s.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------- Contributors card ------------------------------- */
function ContributorsCard({ resources }: { resources: Resource[] }) {
  const counts = new Map<string, { initials: string; count: number }>();
  resources.forEach((r) => {
    const c = counts.get(r.contributor) ?? { initials: r.contributorInitials, count: 0 };
    c.count += 1;
    counts.set(r.contributor, c);
  });
  const top = [...counts.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 5);
  return (
    <div className="glass rounded-2xl p-4 animate-slide-up" style={{ animationDelay: '120ms' }}>
      <div className="flex items-center gap-2 mb-3">
        <GraduationCap className="w-4 h-4 text-ink-400" />
        <span className="text-[11px] uppercase tracking-[0.16em] font-700 text-ink-400">Top Contributors</span>
      </div>
      <div className="space-y-1">
        {top.map(([name, info], i) => (
          <div key={name} className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-ink-50">
            <span className="text-xs font-700 text-ink-300 w-4">{i + 1}</span>
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 grid place-items-center text-[10px] font-700 text-white">
              {info.initials}
            </div>
            <span className="flex-1 text-sm font-600 truncate">{name}</span>
            <span className="text-xs font-700 text-brand-600">{info.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------- Extended dashboard ------------------------------- */
function DashboardSections({
  branch,
  semester,
  resources,
  onSemesterChange,
  onFilterChange,
  session,
  studyActivity,
  onLogStudy,
  onAuth,
  bookmarks,
  onToggleBookmark,
  personalExams,
  onAddExam,
  onRemoveExam,
}: {
  branch: BranchId;
  semester: number;
  resources: Resource[];
  onSemesterChange: (semester: number) => void;
  onFilterChange: (filter: FilterId) => void;
  session: Session | null;
  studyActivity: StudyActivity[];
  onLogStudy: (date: string, minutes: number) => Promise<void>;
  onAuth: () => void;
  bookmarks: string[];
  onToggleBookmark: (resourceId: string) => Promise<void>;
  personalExams: PersonalExam[];
  onAddExam: (exam: Omit<PersonalExam, 'id'>) => Promise<void>;
  onRemoveExam: (id: string) => Promise<void>;
}) {
  const branchResources = resources.filter((resource) => resource.branch === branch);
  const notesCount = branchResources.filter((resource) => resource.type === 'notes').length;
  const pyqCount = branchResources.filter((resource) => resource.type === 'pyq').length;
  const totalPages = branchResources.reduce((sum, resource) => sum + resource.pages, 0);
  const collections = [
    { title: 'Most upvoted PYQs', detail: `${pyqCount + 6} exam papers`, icon: TrendingUp, tone: 'from-brand-500 to-brand-700', action: 'Explore papers', filter: 'pyq' as FilterId },
    { title: 'Last-minute revision', detail: 'Formula sheets & quick notes', icon: Zap, tone: 'from-amber-400 to-orange-500', action: 'Revise faster', filter: 'formula' as FilterId },
    { title: 'Lab-ready collection', detail: 'Manuals for practical week', icon: FolderOpen, tone: 'from-sky-500 to-cyan-600', action: 'Open lab shelf', filter: 'lab' as FilterId },
    { title: 'Saved by your batch', detail: `${notesCount + 8} shared notes`, icon: Bookmark, tone: 'from-rose-500 to-pink-600', action: 'See the shelf', filter: 'notes' as FilterId },
  ];
  function pickShelf(picked: FilterId) {
    onFilterChange(picked);
    requestAnimationFrame(() => document.getElementById('library')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  return (
    <section id="about" className="pb-24 space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-[1.4fr_0.8fr_0.8fr] gap-5">
        <div className="glass-shine glass rounded-[28px] p-6 md:p-7 min-h-[190px] relative overflow-hidden animate-slide-up">
          <div className="relative z-10 max-w-lg">
            <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300 text-xs font-800 uppercase tracking-[0.16em]">
              <Target className="w-4 h-4" /> Study momentum
            </div>
            <h2 className="font-display font-800 text-2xl md:text-3xl mt-3 tracking-tight">Build a 7-day revision streak.</h2>
            <p className="text-ink-500 dark:text-ink-300 text-sm mt-2 max-w-md leading-relaxed">You have enough material to make the next study session count. Start with one paper, then keep the momentum going.</p>
            <div className="mt-5 flex items-center gap-3">
              <div className="h-2 flex-1 max-w-[230px] rounded-full bg-ink-100/80 overflow-hidden"><div className="h-full w-[68%] rounded-full bg-gradient-to-r from-brand-400 to-brand-600" /></div>
              <span className="text-xs font-800 text-brand-700 dark:text-brand-300">68% ready</span>
            </div>
          </div>
          <div className="absolute -right-8 -bottom-16 w-52 h-52 rounded-full border-[26px] border-brand-200/40 dark:border-brand-400/20" />
          <div className="absolute right-12 -bottom-6 w-28 h-28 rounded-full border-[16px] border-amber-200/50 dark:border-amber-400/20" />
        </div>
        <MiniMetric title="Pages in your vault" value={totalPages + 420} caption="across all formats" icon={BookOpen} accent="text-sky-600 dark:text-sky-300" />
        <MiniMetric title="Current semester" value={`Sem ${semester}`} caption={`${branch.toUpperCase()} focus selected`} icon={BarChart3} accent="text-amber-600 dark:text-amber-300" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[0.72fr_1.28fr] gap-5">
        <AccountTile session={session} resources={resources} onAuth={onAuth} />
        <StudyCalendar session={session} activity={studyActivity} onLogStudy={onLogStudy} onAuth={onAuth} />
      </div>

      <PomodoroCard session={session} onLogStudy={onLogStudy} onAuth={onAuth} />

      <WorkspaceTools resources={resources} bookmarks={bookmarks} onToggleBookmark={onToggleBookmark} personalExams={personalExams} onAddExam={onAddExam} onRemoveExam={onRemoveExam} onLogStudy={onLogStudy} session={session} onAuth={onAuth} />

      <CpiCalculator />

      <div>
        <div className="flex items-end justify-between mb-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] font-800 text-ink-400">Curated shelves</p>
            <h2 className="font-display font-800 text-2xl tracking-tight mt-1">Start with a collection</h2>
          </div>
          <button onClick={() => document.getElementById('library')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="hidden sm:flex items-center gap-1.5 text-xs font-800 text-brand-700 dark:text-brand-300 hover:gap-2.5 transition-all">View all shelves <ArrowRight className="w-3.5 h-3.5" /></button>
        </div>
        <Reveal stagger className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {collections.map((collection, index) => {
            const Icon = collection.icon;
            return (
              <button key={collection.title} onClick={() => pickShelf(collection.filter)} className="sweep-on-hover glass-shine glass group rounded-[24px] p-5 text-left min-h-[172px] lift-glow animate-slide-up" style={{ animationDelay: `${index * 70}ms` }}>
                <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${collection.tone} grid place-items-center text-white shadow-soft group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}><Icon className="w-5 h-5" /></div>
                <h3 className="font-display font-700 text-[15px] mt-5">{collection.title}</h3>
                <p className="text-xs text-ink-400 mt-1">{collection.detail}</p>
                <span className="inline-flex items-center gap-1 mt-4 text-[11px] font-800 text-ink-500 group-hover:text-brand-700 dark:group-hover:text-brand-300">{collection.action} <ArrowUpRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
              </button>
            );
          })}
        </Reveal>
      </div>

      <div className="glass rounded-[28px] p-5 md:p-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] font-800 text-ink-400">The full journey</p>
            <h2 className="font-display font-800 text-2xl tracking-tight mt-1">Semester roadmap</h2>
            <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Jump between semesters and see where the vault is strongest.</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-700 text-ink-400"><Award className="w-4 h-4 text-amber-500" /> 8 milestones</div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {SEMESTERS.map((item) => {
            const count = resources.filter((resource) => resource.branch === branch && resource.semester === item).length;
            const active = item === semester;
            return (
              <button key={item} onClick={() => onSemesterChange(item)} className={`group relative min-h-[112px] rounded-2xl p-3 text-left border transition-all duration-200 hover:-translate-y-1 ${active ? 'bg-ink-900 text-white border-ink-900 shadow-card' : 'bg-white/45 dark:bg-white/5 border-white/60 dark:border-white/10 hover:bg-white/70 dark:hover:bg-white/10'}`}>
                <span className={`text-[10px] uppercase tracking-[0.14em] font-800 ${active ? 'text-brand-300' : 'text-ink-400'}`}>Sem</span>
                <span className="block font-display font-800 text-3xl mt-2">{item}</span>
                <span className={`text-[10px] font-700 ${active ? 'text-white/60' : 'text-ink-400'}`}>{count} resources</span>
                {active && <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-brand-400 shadow-[0_0_12px_rgba(60,202,124,0.9)]" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="glass-dark rounded-[28px] p-6 md:p-8 text-white flex flex-col md:flex-row md:items-center justify-between gap-6 overflow-hidden relative">
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-brand-300 text-xs font-800 uppercase tracking-[0.16em]"><Sparkles className="w-4 h-4" /> Community powered</div>
          <h2 className="font-display font-800 text-2xl mt-3">Your notes can unlock someone else's breakthrough.</h2>
          <p className="text-white/60 text-sm mt-2 max-w-xl">Share a clean scan, add a helpful title, and become part of the vault's next 100 resources.</p>
        </div>
        <div className="relative z-10 shrink-0 flex items-center gap-3">
          <div className="hidden sm:grid place-items-center w-14 h-14 rounded-2xl bg-white/10 border border-white/10"><GraduationCap className="w-6 h-6 text-amber-300" /></div>
          <div><div className="font-display font-800 text-2xl">100+</div><div className="text-xs text-white/50">future study wins</div></div>
        </div>
        <div className="absolute -right-16 -top-24 w-72 h-72 rounded-full border-[40px] border-brand-400/10" />
      </div>
    </section>
  );
}

function AccountTile({ session, resources, onAuth }: { session: Session | null; resources: Resource[]; onAuth: () => void }) {
  const subjectStats = Object.entries(resources.reduce<Record<string, number>>((counts, resource) => {
    counts[resource.subjectShort] = (counts[resource.subjectShort] ?? 0) + 1;
    return counts;
  }, {})).sort(([, a], [, b]) => b - a).slice(0, 3);
  const displayName = session?.user.user_metadata?.full_name ?? 'Abhijatya Bahadur Pal';
  const initials = displayName.split(' ').map((part: string) => part[0]).join('').slice(0, 2).toUpperCase();

  return (
    <section className="glass-shine glass rounded-[28px] p-5 md:p-7 animate-slide-up overflow-hidden relative">
      <div className="relative z-10">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 grid place-items-center text-white font-display font-800 shadow-glow">{initials}</div>
            <div><p className="text-[10px] uppercase tracking-[0.16em] text-ink-400 font-800">Account tile</p><h2 className="font-display font-800 text-xl mt-1">{displayName}</h2></div>
          </div>
          {!session && <button onClick={onAuth} className="rounded-xl bg-ink-900 px-3 py-2 text-xs font-800 text-white hover:bg-ink-800 transition-colors">Sign in</button>}
        </div>
        <div className="grid grid-cols-2 gap-3 mt-7">
          <div className="rounded-2xl bg-white/55 dark:bg-white/10 p-3"><div className="text-2xl font-display font-800">{resources.length}</div><div className="text-[11px] text-ink-400 font-600 mt-1">Vault materials</div></div>
          <div className="rounded-2xl bg-white/55 dark:bg-white/10 p-3"><div className="text-2xl font-display font-800">{subjectStats.length}</div><div className="text-[11px] text-ink-400 font-600 mt-1">Active subjects</div></div>
        </div>
        <div className="mt-5"><div className="flex items-center justify-between text-[11px] font-800 uppercase tracking-[0.14em] text-ink-400 mb-2"><span>Subject stats</span><span>Materials</span></div><div className="space-y-2">{subjectStats.map(([subject, count]) => <div key={subject} className="flex items-center gap-2 text-xs"><span className="w-9 font-mono font-800 text-brand-700 dark:text-brand-300">{subject}</span><div className="h-2 flex-1 rounded-full bg-ink-100/80 dark:bg-white/10 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${Math.min(100, count * 16)}%` }} /></div><span className="w-5 text-right font-800 text-ink-500">{count}</span></div>)}</div></div>
      </div>
      <div className="absolute -right-14 -bottom-20 w-48 h-48 rounded-full border-[28px] border-brand-300/20" />
    </section>
  );
}

function StudyCalendar({ session, activity, onLogStudy, onAuth }: { session: Session | null; activity: StudyActivity[]; onLogStudy: (date: string, minutes: number) => Promise<void>; onAuth: () => void }) {
  const [minutes, setMinutes] = useState(45);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const activityMap = new Map(activity.map((item) => [item.study_date, item.minutes]));
  const today = new Date();
  const dayOfWeek = today.getDay() === 0 ? 6 : today.getDay() - 1;
  const firstDay = new Date(today);
  firstDay.setDate(today.getDate() - dayOfWeek - 77);
  firstDay.setHours(12, 0, 0, 0);
  const weeks = Array.from({ length: 12 }, (_, weekIndex) => Array.from({ length: 7 }, (_, dayIndex) => {
    const date = new Date(firstDay);
    date.setDate(firstDay.getDate() + weekIndex * 7 + dayIndex);
    return date;
  }));
  const totalMinutes = activity.reduce((sum, item) => sum + item.minutes, 0);
  const levelClass = (value: number) => value === 0 ? 'bg-ink-100/80 dark:bg-white/10' : value <= 30 ? 'bg-brand-200' : value <= 60 ? 'bg-brand-300' : value <= 120 ? 'bg-brand-500' : 'bg-brand-700';
  const formatDate = (date: Date) => date.toISOString().slice(0, 10);

  return (
    <section className="glass-dark rounded-[28px] p-5 md:p-7 text-white animate-slide-up overflow-hidden">
      <div className="flex items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-brand-300 text-xs font-800 uppercase tracking-[0.16em]"><Target className="w-4 h-4" /> Study calendar</div><h2 className="font-display font-800 text-2xl mt-2">{Math.round(totalMinutes / 60)} hours studied</h2><p className="text-white/50 text-sm mt-1">Your last 12 weeks, one focused day at a time.</p></div>{!session && <button onClick={onAuth} className="rounded-xl bg-white/10 border border-white/10 px-3 py-2 text-xs font-800 hover:bg-white/15">Save activity</button>}</div>
      <div className="mt-6 grid grid-cols-[26px_1fr] gap-3"><div className="grid grid-rows-7 text-[10px] text-white/45 font-700 py-0.5"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div><div><div className="grid grid-cols-12 gap-1.5">{weeks.map((week, weekIndex) => <div key={weekIndex} className="grid grid-rows-7 gap-1.5">{week.map((date) => { const dateKey = formatDate(date); const value = activityMap.get(dateKey) ?? 0; return <button key={dateKey} title={`${dateKey}: ${value} minutes`} onClick={() => setSelectedDate(dateKey)} className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[4px] ${levelClass(value)} hover:ring-2 hover:ring-brand-300 transition-all ${selectedDate === dateKey ? 'ring-2 ring-white' : ''}`} />; })}</div>)}</div><div className="grid grid-cols-6 text-[10px] text-white/35 font-mono mt-3"><span>12w ago</span><span>10w</span><span>8w</span><span>6w</span><span>4w</span><span>now</span></div></div></div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-1.5 text-[10px] text-white/45"><span>Less</span><i className="w-3 h-3 rounded-[3px] bg-ink-100/80" /><i className="w-3 h-3 rounded-[3px] bg-brand-200" /><i className="w-3 h-3 rounded-[3px] bg-brand-300" /><i className="w-3 h-3 rounded-[3px] bg-brand-500" /><i className="w-3 h-3 rounded-[3px] bg-brand-700" /><span>More</span></div><div className="flex items-center gap-2"><input type="number" min="1" max="1440" value={minutes} onChange={(event) => setMinutes(Math.max(1, Number(event.target.value)))} className="w-16 rounded-lg bg-white/10 border border-white/10 px-2 py-2 text-xs text-white outline-none" aria-label="Study minutes" /><button disabled={!session} onClick={() => void onLogStudy(selectedDate, minutes)} className="rounded-lg bg-brand-500 px-3 py-2 text-xs font-800 text-white hover:bg-brand-400 disabled:opacity-40">Log minutes</button></div></div>
    </section>
  );
}

function WorkspaceTools({ resources, bookmarks, onToggleBookmark, personalExams, onAddExam, onRemoveExam, onLogStudy, session, onAuth }: { resources: Resource[]; bookmarks: string[]; onToggleBookmark: (resourceId: string) => Promise<void>; personalExams: PersonalExam[]; onAddExam: (exam: Omit<PersonalExam, 'id'>) => Promise<void>; onRemoveExam: (id: string) => Promise<void>; onLogStudy: (date: string, minutes: number) => Promise<void>; session: Session | null; onAuth: () => void }) {
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [examSubject, setExamSubject] = useState('');
  const [examDate, setExamDate] = useState('');
  const savedResources = resources.filter((resource) => bookmarks.includes(resource.id)).slice(0, 4);

  useEffect(() => {
    if (!timerRunning) return;
    const timer = window.setInterval(() => setTimerSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [timerRunning]);

  const timerLabel = `${String(Math.floor(timerSeconds / 3600)).padStart(2, '0')}:${String(Math.floor((timerSeconds % 3600) / 60)).padStart(2, '0')}:${String(timerSeconds % 60).padStart(2, '0')}`;
  async function finishTimer() {
    setTimerRunning(false);
    if (session && timerSeconds >= 60) await onLogStudy(new Date().toISOString().slice(0, 10), Math.max(1, Math.round(timerSeconds / 60)));
    setTimerSeconds(0);
  }
  async function submitExam(event: React.FormEvent) {
    event.preventDefault();
    if (!examTitle.trim() || !examSubject.trim() || !examDate) return;
    await onAddExam({ title: examTitle.trim(), subject: examSubject.trim(), exam_date: examDate, exam_type: 'exam' });
    setExamTitle('');
    setExamSubject('');
    setExamDate('');
  }

  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="glass rounded-[28px] p-5 md:p-6">
        <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300 text-xs font-800 uppercase tracking-[0.16em]"><Timer className="w-4 h-4" /> Focus timer</div>
        <div className="font-display font-800 text-4xl tracking-tight mt-5">{timerLabel}</div>
        <p className="text-sm text-ink-400 mt-2">A simple session timer that adds minutes to today's activity.</p>
        {!session && <button onClick={onAuth} className="mt-4 text-xs font-800 text-brand-700 dark:text-brand-300 hover:underline">Sign in to save sessions</button>}
        <div className="flex items-center gap-2 mt-5"><button onClick={() => setTimerRunning((value) => !value)} className="inline-flex items-center gap-2 rounded-xl bg-ink-900 text-white px-3.5 py-2.5 text-xs font-800 hover:bg-ink-800">{timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}{timerRunning ? 'Pause' : 'Start'}</button><button onClick={() => void finishTimer()} disabled={timerSeconds < 60} className="rounded-xl border border-ink-200 px-3.5 py-2.5 text-xs font-800 text-ink-600 hover:bg-ink-50 disabled:opacity-40">Finish session</button><button onClick={() => { setTimerRunning(false); setTimerSeconds(0); }} disabled={timerSeconds === 0 && !timerRunning} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 px-3 py-2.5 text-xs font-800 text-ink-600 hover:bg-ink-50 disabled:opacity-40" title="Reset timer"><RotateCcw className="w-3.5 h-3.5" />Reset</button></div>
      </div>
      <div className="glass rounded-[28px] p-5 md:p-6">
        <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 text-xs font-800 uppercase tracking-[0.16em]"><BookmarkCheck className="w-4 h-4" /> Saved materials</div><span className="text-xs font-800 text-ink-400">{bookmarks.length}</span></div>
        <div className="mt-4 space-y-2">{savedResources.length ? savedResources.map((resource) => <div key={resource.id} className="flex items-center gap-2 rounded-xl bg-white/50 dark:bg-white/5 p-2.5"><div className="min-w-0 flex-1"><div className="text-xs font-800 truncate">{resource.title}</div><div className="text-[10px] text-ink-400 mt-0.5">{resource.subjectShort} · Sem {resource.semester}</div></div><button onClick={() => void onToggleBookmark(resource.id)} className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50" aria-label={`Remove ${resource.title} from saved materials`}><BookmarkCheck className="w-4 h-4" /></button></div>) : <div className="rounded-xl border border-dashed border-ink-200 p-4 text-xs text-ink-400">Save a resource from its card to build a revision shelf.</div>}</div>
      </div>
      <div className="glass rounded-[28px] p-5 md:p-6">
        <div className="flex items-center gap-2 text-sky-700 dark:text-sky-300 text-xs font-800 uppercase tracking-[0.16em]"><CalendarPlus className="w-4 h-4" /> Exam planner</div>
        <form onSubmit={submitExam} className="grid grid-cols-2 gap-2 mt-4"><input value={examTitle} onChange={(event) => setExamTitle(event.target.value)} placeholder="Exam title" className="col-span-2 rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-xs outline-none" /><input value={examSubject} onChange={(event) => setExamSubject(event.target.value)} placeholder="Subject" className="rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-xs outline-none" /><input type="date" value={examDate} onChange={(event) => setExamDate(event.target.value)} className="rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2.5 text-xs outline-none" /><button type="submit" disabled={!session} className="col-span-2 rounded-xl bg-sky-600 text-white px-3 py-2.5 text-xs font-800 hover:bg-sky-700 disabled:opacity-40">{session ? 'Add exam date' : 'Sign in to plan exams'}</button></form>
        <div className="mt-4 space-y-2 max-h-24 overflow-y-auto">{personalExams.slice(0, 3).map((exam) => <div key={exam.id} className="flex items-center gap-2 text-xs"><div className="min-w-0 flex-1"><span className="font-800">{exam.title}</span><span className="text-ink-400"> · {exam.subject} · {exam.exam_date}</span></div><button onClick={() => void onRemoveExam(exam.id)} className="text-ink-300 hover:text-rose-500" aria-label={`Remove ${exam.title}`}><Trash2 className="w-3.5 h-3.5" /></button></div>)}{!personalExams.length && <p className="text-xs text-ink-400">No upcoming exams yet.</p>}</div>
      </div>
    </section>
  );
}

function PomodoroCard({ session, onLogStudy, onAuth }: { session: Session | null; onLogStudy: (date: string, minutes: number) => Promise<void>; onAuth: () => void }) {
  const PRESETS = [
    { id: 'classic', label: 'Classic', focus: 25, break: 5 },
    { id: 'deep', label: 'Deep', focus: 50, break: 10 },
    { id: 'sprint', label: 'Sprint', focus: 15, break: 3 },
  ] as const;
  type Preset = typeof PRESETS[number];
  const [preset, setPreset] = useState<Preset>(PRESETS[0]);
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(PRESETS[0].focus * 60);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [justFinished, setJustFinished] = useState<null | 'focus' | 'break'>(null);

  const totalForPhase = (phase === 'focus' ? preset.focus : preset.break) * 60;
  const progress = ((totalForPhase - secondsLeft) / totalForPhase) * 100;

  useEffect(() => {
    if (!running) return;
 const timer = window.setInterval(() => {
      setSecondsLeft((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  // When the countdown hits zero, transition phases and log focus time.
  useEffect(() => {
    if (secondsLeft !== 0 || !running) return;
    setRunning(false);
    if (phase === 'focus') {
      setCompleted((count) => count + 1);
      setJustFinished('focus');
      if (session) void onLogStudy(new Date().toISOString().slice(0, 10), preset.focus);
      setPhase('break');
      setSecondsLeft(preset.break * 60);
    } else {
      setJustFinished('break');
      setPhase('focus');
      setSecondsLeft(preset.focus * 60);
    }
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification(phase === 'focus' ? 'Focus done — take a break' : 'Break over — back to focus');
    }
  }, [secondsLeft, running, phase, preset, session, onLogStudy]);

  useEffect(() => {
    if (justFinished) {
      const timeout = window.setTimeout(() => setJustFinished(null), 2500);
      return () => window.clearTimeout(timeout);
    }
  }, [justFinished]);

  function applyPreset(next: Preset) {
    setPreset(next);
    setPhase('focus');
    setRunning(false);
    setSecondsLeft(next.focus * 60);
  }

  function skipPhase() {
    setRunning(false);
    if (phase === 'focus') {
      setPhase('break');
      setSecondsLeft(preset.break * 60);
    } else {
      setPhase('focus');
      setSecondsLeft(preset.focus * 60);
    }
  }

  function resetAll() {
    setRunning(false);
    setPhase('focus');
    setSecondsLeft(preset.focus * 60);
  }

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');
  const ringColor = phase === 'focus' ? 'var(--brand-500)' : '#f88607';
  const dash = 2 * Math.PI * 52;

  return (
    <section className="glass-shine glass rounded-[28px] p-5 md:p-7 animate-slide-up overflow-hidden relative">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300 text-xs font-800 uppercase tracking-[0.16em]">
            <Timer className="w-4 h-4" /> Pomodoro
          </div>
          <h2 className="font-display font-800 text-2xl tracking-tight mt-2">Focus, then rest.</h2>
          <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Work in focused sprints with built-in breaks. Completed focus blocks add to today's study activity.</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-700 text-ink-400">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-ink-100 dark:bg-white/10">
            <CheckCircle2 className="w-3.5 h-3.5 text-brand-600" /> {completed} done
          </span>
        </div>
      </div>

      {/* Preset selector */}
      <div className="flex items-center gap-2 mb-5">
        {PRESETS.map((p) => {
          const active = p.id === preset.id;
          return (
            <button
              key={p.id}
              onClick={() => applyPreset(p)}
              className={`px-3 py-1.5 rounded-full text-xs font-800 transition-all duration-200 border ${
                active ? 'bg-ink-900 text-white border-ink-900 shadow-soft' : 'border-ink-200 text-ink-600 hover:bg-ink-50 dark:hover:bg-white/10'
              }`}
            >
              {p.label} · {p.focus}/{p.break}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        {/* Ring */}
        <div className="relative w-32 h-32 shrink-0">
          <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" strokeWidth="8" className="stroke-ink-100 dark:stroke-white/10" />
            <circle
              cx="60" cy="60" r="52" fill="none" strokeWidth="8" strokeLinecap="round"
              stroke={ringColor}
              strokeDasharray={dash}
              strokeDashoffset={dash - (dash * progress) / 100}
              style={{ transition: 'stroke-dashoffset 1s linear' }}
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <div className="font-display font-800 text-2xl tracking-tight tabular-nums">{minutes}:{seconds}</div>
              <div className="text-[10px] uppercase tracking-[0.14em] font-800 flex items-center gap-1 justify-center" style={{ color: ringColor }}>
                {phase === 'focus' ? <Brain className="w-3 h-3" /> : <Coffee className="w-3 h-3" />}
                {phase === 'focus' ? 'Focus' : 'Break'}
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex-1 w-full">
          {justFinished && (
            <div className="mb-3 text-xs font-800 px-3 py-2 rounded-xl bg-brand-50 text-brand-700 dark:bg-white/10 dark:text-brand-300 animate-fade-in">
              {justFinished === 'focus' ? 'Focus block complete — logging minutes and starting your break.' : 'Break over — ready for the next focus block.'}
            </div>
          )}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setRunning((value) => !value)}
              className="inline-flex items-center gap-2 rounded-xl bg-ink-900 text-white px-4 py-2.5 text-xs font-800 hover:bg-ink-800 transition-colors"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {running ? 'Pause' : 'Start'}
            </button>
            <button
              onClick={skipPhase}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 px-3.5 py-2.5 text-xs font-800 text-ink-600 hover:bg-ink-50 dark:hover:bg-white/10 transition-colors"
              title="Skip to next phase"
            >
              <SkipForward className="w-3.5 h-3.5" /> Skip
            </button>
            <button
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 px-3 py-2.5 text-xs font-800 text-ink-600 hover:bg-ink-50 dark:hover:bg-white/10 transition-colors"
              title="Reset pomodoro"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
          {!session && (
            <button onClick={onAuth} className="mt-3 text-xs font-800 text-brand-700 dark:text-brand-300 hover:underline">
              Sign in to save completed focus blocks
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function CpiCalculator() {
  const [courses, setCourses] = useState([
    { name: 'Data Structures', credits: 4, grade: 9 },
    { name: 'Engineering Mathematics', credits: 4, grade: 8 },
    { name: 'Computer Programming', credits: 3, grade: 10 },
  ]);
  const totalCredits = courses.reduce((sum, course) => sum + course.credits, 0);
  const cpi = totalCredits ? courses.reduce((sum, course) => sum + course.credits * course.grade, 0) / totalCredits : 0;

  return (
    <section className="glass-shine glass rounded-[28px] p-5 md:p-7 animate-slide-up">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300 text-xs font-800 uppercase tracking-[0.16em]"><Calculator className="w-4 h-4" /> Academic utility</div>
          <h2 className="font-display font-800 text-2xl tracking-tight mt-2">CPI calculator</h2>
          <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Add your courses and estimate your semester performance.</p>
        </div>
        <div className="gradient-ring rounded-2xl bg-ink-900 text-white px-5 py-3 min-w-[130px] text-center shadow-card animate-gradient-shift">
          <div className="text-[10px] uppercase tracking-[0.16em] text-white/50 font-800">Estimated CPI</div>
          <div className="font-display font-800 text-3xl text-brand-300 mt-1 tabular-nums">{cpi.toFixed(2)}</div>
        </div>
      </div>
      <div className="space-y-3">
        {courses.map((course, index) => (
          <div key={index} className="grid grid-cols-[1fr_76px_76px_32px] gap-2 items-center rounded-2xl bg-white/45 dark:bg-white/5 border border-white/60 dark:border-white/10 p-2">
            <input value={course.name} onChange={(event) => setCourses((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item))} className="min-w-0 bg-transparent px-2 py-2 text-sm font-600 outline-none" aria-label={`Course ${index + 1} name`} />
            <input type="number" min="1" max="10" value={course.credits} onChange={(event) => setCourses((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, credits: Math.max(1, Number(event.target.value)) } : item))} className="w-full rounded-xl bg-white/70 dark:bg-white/10 px-2 py-2 text-sm text-center outline-none" aria-label={`Course ${index + 1} credits`} />
            <input type="number" min="0" max="10" value={course.grade} onChange={(event) => setCourses((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, grade: Math.min(10, Math.max(0, Number(event.target.value))) } : item))} className="w-full rounded-xl bg-white/70 dark:bg-white/10 px-2 py-2 text-sm text-center outline-none" aria-label={`Course ${index + 1} grade point`} />
            <button onClick={() => setCourses((items) => items.filter((_, itemIndex) => itemIndex !== index))} className="w-8 h-8 rounded-lg text-ink-400 hover:bg-rose-50 hover:text-rose-600 transition-colors" aria-label={`Remove ${course.name}`}><X className="w-4 h-4 mx-auto" /></button>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
        <div className="flex items-center gap-4 text-xs text-ink-400"><span><b className="text-ink-700 dark:text-ink-200">Credits</b> {totalCredits}</span><span><b className="text-ink-700 dark:text-ink-200">Scale</b> 10-point</span></div>
        <button onClick={() => setCourses((items) => [...items, { name: 'New subject', credits: 3, grade: 8 }])} className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-3.5 py-2 text-xs font-800 text-white hover:bg-brand-600 transition-colors"><Plus className="w-3.5 h-3.5" /> Add course</button>
      </div>
    </section>
  );
}

function MiniMetric({ title, value, caption, icon: Icon, accent }: { title: string; value: string | number; caption: string; icon: LucideIcon; accent: string }) {
  return (
    <div className="glass rounded-[24px] p-5 min-h-[190px] flex flex-col justify-between animate-slide-up">
      <div className={`w-10 h-10 rounded-xl bg-white/55 dark:bg-white/10 grid place-items-center ${accent}`}><Icon className="w-5 h-5" /></div>
      <div><div className="font-display font-800 text-3xl tracking-tight">{value}</div><div className="text-sm font-700 mt-1">{title}</div><div className="text-xs text-ink-400 mt-1">{caption}</div></div>
    </div>
  );
}

/* ------------------------------- Preview Modal ------------------------------- */
function PreviewModal({ resource, onClose, session, onAuth }: { resource: Resource; onClose: () => void; session: Session | null; onAuth: () => void }) {
  const meta = RESOURCE_TYPE_META[resource.type];
  const TypeIcon = meta.icon;
  const [page, setPage] = useState(1);
  const [downloaded, setDownloaded] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-md animate-fade-in" onClick={onClose} />
      <div className="relative glass-strong w-full sm:max-w-3xl sm:rounded-2xl rounded-t-2xl max-h-[92vh] flex flex-col animate-scale-in overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-ink-100">
          <div
            className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
            style={{ backgroundColor: `${resource.color}14`, color: resource.color }}
          >
            <TypeIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-display font-700 text-base truncate">{resource.title}</h3>
            <div className="flex items-center gap-2 text-[11px] font-600 text-ink-400 mt-0.5">
              <span>{resource.subject}</span>
              <span>·</span>
              <span>Sem {resource.semester}</span>
              <span>·</span>
              <span>{resource.fileSize}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-ink-100 text-ink-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body — mock PDF preview */}
        <div className="flex-1 overflow-y-auto scrollbar-thin bg-ink-100 p-5 sm:p-8">
          <div className="mx-auto max-w-md bg-white shadow-card rounded-sm min-h-[420px] relative">
            {/* mock page content */}
            <div className="p-6 sm:p-8 space-y-3">
              <div className="flex items-center justify-between border-b border-ink-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-md bg-ink-900 grid place-items-center">
                    <Library className="w-4 h-4 text-white" />
                  </div>
                  <span className="font-display font-800 text-sm">SemVault</span>
                </div>
                <div className="text-[10px] font-mono text-ink-400">Page {page} / {resource.pages}</div>
              </div>
              <div className="text-center pt-4">
                <div className="text-[10px] uppercase tracking-[0.2em] font-700 text-ink-400">{meta.label}</div>
                <div className="font-display font-800 text-lg mt-1">{resource.subject}</div>
                <div className="text-[11px] text-ink-400 mt-1">{resource.title}</div>
              </div>
              <div className="space-y-2 pt-4">
                {[100, 92, 96, 84, 100, 70, 88, 95, 60].map((w, i) => (
                  <div
                    key={i}
                    className="h-2.5 rounded-full bg-ink-100"
                    style={{ width: `${w}%` }}
                  />
                ))}
              </div>
              <div className="pt-3 space-y-2">
                {[90, 78, 95, 60].map((w, i) => (
                  <div key={i} className="h-2 rounded-full bg-ink-100" style={{ width: `${w}%` }} />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-3">
                <div className="h-16 rounded-lg border border-dashed border-ink-200 grid place-items-center text-[10px] font-600 text-ink-400">
                  [ figure ]
                </div>
                <div className="h-16 rounded-lg border border-dashed border-ink-200 grid place-items-center text-[10px] font-600 text-ink-400">
                  [ table ]
                </div>
              </div>
              <div className="pt-4 space-y-1.5">
                {[100, 96, 88, 72].map((w, i) => (
                  <div key={i} className="h-2 rounded-full bg-ink-100" style={{ width: `${w}%` }} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-ink-100 px-5 py-3 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1.5 rounded-lg text-xs font-700 border border-ink-200 hover:bg-ink-50 disabled:opacity-40"
              disabled={page <= 1}
            >
              Prev
            </button>
            <span className="text-xs font-600 text-ink-500 font-mono">{page} / {resource.pages}</span>
            <button
              onClick={() => setPage((p) => Math.min(resource.pages, p + 1))}
              className="px-2.5 py-1.5 rounded-lg text-xs font-700 border border-ink-200 hover:bg-ink-50 disabled:opacity-40"
              disabled={page >= resource.pages}
            >
              Next
            </button>
          </div>
          <button
            onClick={() => setDownloaded(true)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-700 transition-colors ${
              downloaded ? 'bg-brand-500 text-white' : 'bg-ink-900 text-white hover:bg-ink-800'
            }`}
          >
            {downloaded ? <CheckCircle2 className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            {downloaded ? 'Downloaded' : 'Download'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Contribute Modal ------------------------------- */
function ContributeModal({
  onClose,
  onSubmit,
  defaultBranch,
  defaultSemester,
}: {
  onClose: () => void;
  onSubmit: (r: Omit<Resource, 'id' | 'upvotes' | 'uploadedDaysAgo' | 'fileUrl'>, file?: File) => Promise<void>;
  defaultBranch: BranchId;
  defaultSemester: number;
}) {
  const [title, setTitle] = useState('');
  const [branch, setBranch] = useState<BranchId>(defaultBranch);
  const [semester, setSemester] = useState(defaultSemester);
  const [subject, setSubject] = useState(subjectsFor(defaultBranch, defaultSemester)[0].name);
  const [type, setType] = useState<ResourceType>('pyq');
  const [fileName, setFileName] = useState<string | null>(null);
  const [file, setFile] = useState<File | undefined>();
  const [dragOver, setDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setSubject(subjectsFor(branch, semester)[0].name);
  }, [branch, semester]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    const subj = subjectsFor(branch, semester).find((s) => s.name === subject) ?? subjectsFor(branch, semester)[0];
    try {
      await onSubmit({
        title: title.trim(),
        branch,
        semester,
        subject: subj.name,
        subjectShort: subj.short,
        type,
        contributor: 'You',
        contributorInitials: 'YO',
        fileSize: file ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : '0.8 MB',
        pages: type === 'formula' ? 3 : type === 'lab' ? 28 : 14,
        color: '#16a85f',
      }, file);
      setSubmitted(true);
      setTimeout(onClose, 900);
    } catch (cause) {
      console.error('resource publish failed', cause);
      setError(cause instanceof Error ? cause.message : 'Could not publish this resource. Please try again.');
      setSubmitting(false);
    }
  }

  const inputCls =
    'w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm font-500 outline-none transition-all focus:border-brand-400 focus:ring-4 focus:ring-brand-100';
  const labelCls = 'block text-[11px] uppercase tracking-[0.14em] font-700 text-ink-500 mb-1.5';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-md animate-fade-in" onClick={onClose} />
      <div className="relative glass-strong w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[94vh] flex flex-col animate-scale-in overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-ink-100">
          <div className="w-9 h-9 rounded-xl bg-brand-500 grid place-items-center">
            <Upload className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="font-display font-700 text-base">Contribute a resource</h3>
            <p className="text-[11px] text-ink-400 font-500">Help your batchmates. Upload in seconds.</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-ink-100 text-ink-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form id="contribute-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-4">
          <div>
            <label className={labelCls}>Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. End-Sem Exam Paper 2024"
              className={inputCls}
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Department</label>
              <select value={branch} onChange={(e) => setBranch(e.target.value as BranchId)} className={inputCls}>
                {BRANCHES.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Semester</label>
              <select value={semester} onChange={(e) => setSemester(Number(e.target.value))} className={inputCls}>
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    Sem {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Subject</label>
              <select value={subject} onChange={(e) => setSubject(e.target.value)} className={inputCls}>
                {subjectsFor(branch, semester).map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Resource Type</label>
              <select value={type} onChange={(e) => setType(e.target.value as ResourceType)} className={inputCls}>
                <option value="pyq">PYQ (Exam Paper)</option>
                <option value="notes">Handwritten Notes</option>
                <option value="formula">Formula Sheet</option>
                <option value="lab">Lab Manual</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Upload file</label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f) {
                  setFile(f);
                  setFileName(f.name);
                }
              }}
              className={`rounded-xl border-2 border-dashed px-4 py-8 text-center transition-all cursor-pointer ${
                dragOver ? 'border-brand-400 bg-brand-50' : 'border-ink-200 hover:border-ink-300 hover:bg-ink-50'
              }`}
              onClick={() => {
                const inp = document.createElement('input');
                inp.type = 'file';
                inp.onchange = () => {
                  const selected = inp.files?.[0];
                  if (selected) {
                    setFile(selected);
                    setFileName(selected.name);
                  }
                };
                inp.click();
              }}
            >
              {fileName ? (
                <div className="flex items-center justify-center gap-2 text-sm font-600 text-brand-700">
                  <CheckCircle2 className="w-5 h-5" />
                  {fileName}
                </div>
              ) : (
                <>
                  <Upload className="w-7 h-7 text-ink-300 mx-auto mb-2" />
                  <div className="text-sm font-600 text-ink-600">Drag &amp; drop or click to upload</div>
                  <div className="text-[11px] text-ink-400 mt-0.5">PDF, DOCX, JPG up to 25 MB</div>
                </>
              )}
            </div>
          </div>
        </form>

        {error && (
          <div className="px-5 pt-3 text-xs font-600 text-rose-600 dark:text-rose-300 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            {error}
          </div>
        )}
        <div className="border-t border-ink-100 px-5 py-3 flex items-center justify-end gap-2 bg-white">
          <button onClick={onClose} disabled={submitting} className="px-4 py-2 rounded-xl text-sm font-600 text-ink-600 hover:bg-ink-100 disabled:opacity-50">
            Cancel
          </button>
          <button
            type="submit"
            form="contribute-form"
            disabled={!title.trim() || submitted || submitting}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-700 bg-ink-900 text-white hover:bg-ink-800 disabled:opacity-60 transition-colors"
          >
            {submitted ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-brand-400" /> Added
              </>
            ) : submitting ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> Publishing…
              </>
            ) : (
              <>
                <ArrowUpRight className="w-4 h-4" /> Publish resource
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Publisher Credit ------------------------------- */
function AuthModal({ onClose, configured }: { onClose: () => void; configured: boolean }) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim() || password.length < 6 || submitting) return;
    setSubmitting(true);
    setError(null);
    setNotice(null);
    const result = mode === 'signin'
      ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
      : await supabase.auth.signUp({ email: email.trim(), password });
    if (result.error) {
      console.error('auth request failed', result.error);
      const authMessage = result.error.message.toLowerCase();
      setError(authMessage.includes('email not confirmed') ? 'Please confirm your email address, then sign in again.' : authMessage.includes('invalid login credentials') ? 'That email and password do not match. If you are new here, create an account first.' : mode === 'signin' ? 'We could not sign you in. Check your email and password.' : 'We could not create that account. Try a different email and password.');
      setSubmitting(false);
      return;
    }
    if (mode === 'signup' && !result.data.session) {
      setNotice('Your account is ready. Sign in with the email and password you just created.');
      setMode('signin');
      setSubmitting(false);
      return;
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-md animate-fade-in" onClick={onClose} />
      <div className="relative glass-strong w-full sm:max-w-md sm:rounded-[28px] rounded-t-[28px] overflow-hidden animate-scale-in">
        <div className="relative overflow-hidden bg-ink-900 px-6 py-7 text-white">
          <div className="relative z-10">
            <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 grid place-items-center mb-5"><UserRound className="w-5 h-5 text-brand-300" /></div>
            <p className="text-[11px] uppercase tracking-[0.18em] font-800 text-brand-300">Your study space</p>
            <h2 className="font-display font-800 text-2xl mt-2">{mode === 'signin' ? 'Welcome back to the vault' : 'Create your vault profile'}</h2>
            <p className="text-white/55 text-sm mt-2">Save your place, contribute resources, and keep every semester within reach.</p>
          </div>
          <div className="absolute -right-12 -top-20 w-48 h-48 rounded-full border-[28px] border-brand-400/15" />
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {!configured && (
            <p className="text-xs font-600 text-amber-700 bg-amber-50 rounded-xl px-3 py-2.5">
              The database connection is not configured yet. Account creation and sign in are unavailable until Supabase credentials are added.
            </p>
          )}
          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] font-800 text-ink-500 mb-1.5">Email address</label>
            <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@college.edu" className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100" />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] font-800 text-ink-500 mb-1.5">Password</label>
            <input type="password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100" />
          </div>
          {error && <p className="text-xs font-600 text-rose-600 bg-rose-50 rounded-xl px-3 py-2.5">{error}</p>}
          {notice && <p className="text-xs font-600 text-brand-700 bg-brand-50 rounded-xl px-3 py-2.5">{notice}</p>}
          <button type="submit" disabled={submitting || !email.trim() || password.length < 6} className="w-full flex items-center justify-center gap-2 rounded-xl bg-ink-900 text-white px-4 py-3 text-sm font-800 hover:bg-ink-800 disabled:opacity-60 transition-colors">
            {submitting ? <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> : <UserRound className="w-4 h-4" />}
            {submitting ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
          <div className="flex items-center justify-between gap-3 text-xs text-ink-400">
            <span>{mode === 'signin' ? 'New to SemVault?' : 'Already have an account?'}</span>
            <button type="button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(null); setNotice(null); }} className="font-800 text-brand-700 dark:text-brand-300 hover:underline">
              {mode === 'signin' ? 'Create account' : 'Sign in instead'}
            </button>
          </div>
          <button type="button" onClick={onClose} className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 text-white/80 hover:bg-white/20"><X className="w-5 h-5" /></button>
        </form>
      </div>
    </div>
  );
}

function PublisherCredit() {
  return (
    <footer id="contributors" className="pb-16">
      <div className="glass-shine glass-dark rounded-[28px] p-6 md:p-8 text-white relative overflow-hidden animate-slide-up">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 grid place-items-center shrink-0">
              <GraduationCap className="w-7 h-7 text-amber-300" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] font-800 text-brand-300">Published by</p>
              <h2 className="font-display font-800 text-2xl md:text-3xl mt-2 tracking-tight">Abhijatya Bahadur Pal</h2>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-700">
                  <Layers className="w-3.5 h-3.5 text-amber-300" /> Section AY
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-700">
                  <Hash className="w-3.5 h-3.5 text-brand-300" /> Roll No. 86
                </span>
              </div>
              <p className="text-white/55 text-sm mt-4 max-w-md">
                SemVault — The College PYQ &amp; Notes Engine. Built as a student-first resource library for every branch, every semester.
              </p>
            </div>
          </div>
          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
            <div className="font-display font-800 text-4xl tracking-tight">Sem<span className="text-brand-300">Vault</span></div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-white/45 font-700">PYQ &amp; Notes Engine</div>
            <div className="text-[11px] text-white/35 mt-1">© {new Date().getFullYear()} · Crafted with care</div>
          </div>
        </div>
        <div className="absolute -right-16 -top-24 w-72 h-72 rounded-full border-[40px] border-brand-400/10" />
        <div className="absolute -left-12 -bottom-24 w-60 h-60 rounded-full border-[28px] border-amber-300/10" />
      </div>
    </footer>
  );
}
