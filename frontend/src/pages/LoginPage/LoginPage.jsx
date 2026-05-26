import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail, Lock, User, Eye, EyeOff, ArrowRight,
  ShieldCheck, Sparkles, Activity, TrendingUp,
  Search, Paperclip, Send, ImagePlus, Link2, Download,
  Copy, Phone, Globe,
} from 'lucide-react';
import vdartLogo from '../../assets/vdart_logo.png';
import { useAuthStore, useUIStore } from '../../store';
import './LoginPage.css';

const ALLOWED_DOMAINS = ['vdartinc.com', 'dimiour.io', 'trustpeople.com'];

/* Real product entities — mirrors Dashboard.jsx ENTITIES */
const WORKSPACE_ENTITIES = [
  {
    id: 'vdart', title: 'VDart', accent: '#242297',
    description: 'Empowering digital transformation through innovative workforce solutions and technology services.',
  },
  {
    id: 'vdart-digital', title: 'VDart Digital', accent: '#0066cc',
    description: 'Driving digital innovation through cutting-edge technology solutions and expert consulting services.',
  },
  {
    id: 'trustpeople', title: 'TrustPeople', accent: '#1a4a8a',
    description: 'Connecting exceptional talent with opportunities through personalized, trusted staffing partnerships.',
  },
];

/* Demo personas — drives the typewriter + dynamic banner for slides 1 & 2.
   Mirrors SIGNATURE_CONFIG in SignatureGenerator + ProfilePage layout. */
const DEMO_PROFILES = [
  {
    entityId: 'vdart',
    entityTitle: 'VDart',
    name: 'Ahmad Hussain',
    title: 'Senior Recruiter',
    about: 'Driving Success Through Talent · Hiring across USA & Canada · HQ Alpharetta, GA',
    experience: '10+ years bridging top tech talent with Fortune 500 partners across staffing & GCC delivery.',
    email: 'ahmad.h@vdartinc.com',
    phone: '(470) 323-8433',
    domain: 'www.vdart.com',
    accent: '#242297',
    accentSoft: '#0066cc',
    bannerGradient: 'linear-gradient(120deg, #242297 0%, #0066cc 55%, #00C9FF 100%)',
    bannerLabel: 'Great Place to Work · 2025',
    toEmail: 'j.doe@northwind.com',
    toSubject: 'Opportunity · Senior Recruiter at VDart',
    initials: 'AH',
  },
  {
    entityId: 'vdart-digital',
    entityTitle: 'VDart Digital',
    name: 'Priya Krishnan',
    title: 'Account Manager',
    about: 'Driving Digital Innovation · GCC Strategic Accounts · Bengaluru, IN',
    experience: '8+ years scaling digital transformation programs with Fortune 100 enterprises in BFSI & retail.',
    email: 'priya.k@vdartdigital.com',
    phone: '(470) 555-0142',
    domain: 'www.vdartdigital.com',
    accent: '#0066cc',
    accentSoft: '#00a3ff',
    bannerGradient: 'linear-gradient(120deg, #0066cc 0%, #00a3ff 55%, #00E5FF 100%)',
    bannerLabel: 'Supplier of the Year · NMSDC',
    toEmail: 'a.kumar@bfsi-bank.com',
    toSubject: 'Engagement · GCC Delivery Roadmap',
    initials: 'PK',
  },
  {
    entityId: 'trustpeople',
    entityTitle: 'TrustPeople',
    name: 'Sarah Mitchell',
    title: 'Lead Recruiter',
    about: 'Building Trusted Partnerships · Strategic Talent Acquisition · Atlanta, GA',
    experience: '12+ years pairing engineering & data leaders with founder-led startups and Fortune 500 teams.',
    email: 'sarah.m@trustpeople.com',
    phone: '(470) 555-0198',
    domain: 'www.trustpeople.com',
    accent: '#1a4a8a',
    accentSoft: '#4a7fc1',
    bannerGradient: 'linear-gradient(120deg, #1a4a8a 0%, #4a7fc1 55%, #87b0e8 100%)',
    bannerLabel: 'Trusted Talent Network · Global',
    toEmail: 'm.chen@founderstack.io',
    toSubject: 'Talent Partnership · Engineering Leadership',
    initials: 'SM',
  },
];

/* Decorative copy chip — purely visual, no clipboard or state change.
   Looks like an interactive button but is intentionally inert. */
function CopyChip({ label = 'value' }) {
  return (
    <span
      className="ws-copy-chip"
      role="presentation"
      aria-label={`Copy ${label}`}
      title={`Copy ${label}`}
    >
      <Copy size={11} />
    </span>
  );
}


const SLIDE_META = [
  { key: 'entities', label: 'Entity Hub', path: 'workspace://entities' },
  { key: 'profile', label: 'Profile Constructor', path: 'workspace://linkedin/profile' },
  { key: 'email', label: 'Email Composer', path: 'workspace://mail/compose' },
];

/* Per-slide auto-advance durations (ms). Slide 0 is short since it's just
   the entity chooser; slides 1 & 2 dwell longer so the demo persona can
   rotate at least once while visible. */
const SLIDE_DURATIONS = [2500, 5500, 5500];

const passwordScore = (v = '') => {
  let s = 0;
  if (v.length >= 8) s++;
  if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
  if (/\d/.test(v)) s++;
  if (/[^A-Za-z0-9]/.test(v)) s++;
  return s;
};

const isAllowedDomain = (email = '') => {
  const at = email.indexOf('@');
  if (at < 0) return false;
  return ALLOWED_DOMAINS.includes(email.slice(at + 1).toLowerCase());
};

/* Animated number counter */
function Counter({ to = 0, duration = 1400 }) {
  const [n, setN] = useState(0);
  const startRef = useRef(0);
  useEffect(() => {
    let raf;
    const t0 = performance.now();
    startRef.current = 0;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(eased * to));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, duration]);
  return <>{n.toLocaleString()}</>;
}

/* Tiny sparkline */
function Spark({ data = [4, 6, 5, 8, 7, 10, 9, 12, 11, 14, 13, 16] }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const w = 100, h = 28;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / (max - min || 1)) * h;
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="bk-spark" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#00C9FF" stopOpacity=".5" />
          <stop offset="100%" stopColor="#00C9FF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline points={`0,${h} ${pts} ${w},${h}`} fill="url(#sg)" stroke="none" />
      <polyline points={pts} fill="none" stroke="#00C9FF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   Workspace HUD — three semantic mockups of real product modules
   ─────────────────────────────────────────────────────────────*/
function EntityHubSlide() {
  // No hover-reveal — description + stats are always visible inside the card.
  // Removing the height animation kills the text antialiasing jank that
  // appeared during the expand/collapse transition.
  return (
    <motion.div
      key="entities"
      className="ws-slide ws-slide-entities"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="ws-slide-head">
        <span className="ws-eyebrow">Choose your brand surface</span>
        <span className="ws-count">3 entities</span>
      </div>
      <ul className="ws-entity-list">
        {WORKSPACE_ENTITIES.map((e, i) => (
          <motion.li
            key={e.id}
            className="ws-entity-row"
            style={{ '--accent': e.accent }}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 + i * 0.08, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -2 }}
            tabIndex={0}
          >
            <h3 className="ws-entity-title">{e.title}</h3>
            <p className="ws-entity-desc">{e.description}</p>

            <div className="ws-entity-foot">
              <span className="ws-entity-cta">
                Open <ArrowRight size={12} />
              </span>
            </div>
          </motion.li>
        ))}
      </ul>
    </motion.div>
  );
}

function ProfileConstructorSlide({ demo }) {
  return (
    <motion.div
      key="profile"
      className="ws-slide ws-slide-profile"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="ws-slide-head">
        <span className="ws-eyebrow"><Link2 size={11} /> Profile Constructor</span>
        <span className="ws-count">{demo.entityTitle} · live</span>
      </div>

      <div className="ws-profile-card">
        {/* Placeholder banner — gradient shifts per persona */}
        <motion.div
          key={demo.entityId + '-banner'}
          className="ws-profile-banner"
          style={{ background: demo.bannerGradient }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45 }}
        >
          <button type="button" className="ws-save-overlay" aria-label="Save banner">
            <Download size={16} />
            <span>Save banner</span>
          </button>
        </motion.div>

        {/* Avatar — initials, no scan effect */}
        <div className="ws-profile-avatar" style={{ '--accent': demo.accent }}>
          <div className="ws-avatar-blob">
            <span className="ws-avatar-initials">{demo.initials}</span>
          </div>
          <button type="button" className="ws-save-overlay ws-save-overlay-round" aria-label="Save profile picture">
            <Download size={14} />
          </button>
        </div>

        <div className="ws-profile-body">
          <div className="ws-profile-fields">
            <label className="ws-field">
              <span>Employee Name</span>
              <div className="ws-field-input ws-field-input-plain">
                <span className="ws-type">{demo.name}</span>
              </div>
            </label>
            <label className="ws-field">
              <span>Designation</span>
              <div className="ws-field-input ws-field-input-plain">
                <span className="ws-type">{demo.title}</span>
              </div>
            </label>
            <label className="ws-field ws-field-wide">
              <span>About</span>
              <div className="ws-field-input ws-field-textarea">
                <span className="ws-type">{demo.about}</span>
                <CopyChip value={demo.about} label="about" />
              </div>
            </label>
            <label className="ws-field ws-field-wide">
              <span>Experience</span>
              <div className="ws-field-input ws-field-textarea">
                <span className="ws-type">{demo.experience}</span>
                <CopyChip value={demo.experience} label="experience" />
              </div>
            </label>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function EmailComposerSlide({ demo }) {
  // Mirrors buildOutlookHTML in SignatureGenerator.jsx — the divider colour
  // tracks the entity accent and the banner gradient + label swap per persona.
  const bodyText = `Hi — following up on the role we discussed last week. Sharing details below and happy to set up a call this week.`;

  return (
    <motion.div
      key="email"
      className="ws-slide ws-slide-email"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="ws-slide-head">
        <span className="ws-eyebrow">New Message · Signature</span>
        <span className="ws-count">{demo.entityTitle} · Outlook</span>
      </div>

      <div className="ws-mail">
        <div className="ws-mail-row">
          <span className="ws-mail-label">To</span>
          <span className="ws-mail-value">{demo.toEmail}</span>
        </div>
        <div className="ws-mail-row">
          <span className="ws-mail-label">Subject</span>
          <span className="ws-mail-value ws-mail-subject">
            {demo.toSubject}
          </span>
        </div>
        <div className="ws-mail-body">
          <p>{bodyText}</p>
          <p className="ws-mail-faint">Best,</p>
        </div>

        {/* Outlook-format signature — mirrors buildOutlookHTML structure:
            logo · stacked details · accent divider · banner · footer */}
        <motion.div
          key={demo.entityId + '-sig'}
          className="ws-signature ws-signature-outlook"
          style={{ '--accent': demo.accent, '--accent-soft': demo.accentSoft }}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="ws-sig-head">
            <div className="ws-sig-logo">
              <div className="ws-sig-logo-mono">{demo.initials}</div>
            </div>

            <div className="ws-sig-stack">
              <div className="ws-sig-name">{demo.name}</div>
              <div className="ws-sig-title">{demo.title} · {demo.entityTitle}</div>

              <div className="ws-sig-meta">
                <Phone size={10} />
                <span>{demo.phone}</span>
              </div>
              <div className="ws-sig-meta">
                <Mail size={10} />
                <a className="ws-sig-link">{demo.email}</a>
              </div>
              <div className="ws-sig-meta">
                <Link2 size={10} />
                <a className="ws-sig-link">in/{demo.name.toLowerCase().replace(/\s+/g, '-')}</a>
                <span className="ws-sig-sep">·</span>
                <Globe size={10} />
                <a className="ws-sig-link">{demo.domain}</a>
              </div>

              <a className="ws-sig-more">To know more, click here →</a>
            </div>

            <CopyChip label="full signature" />
          </div>

          {/* 1px brand-colour divider — matches the Outlook template */}
          <div className="ws-sig-rule" />

          {/* Placeholder banner — gradient + label change per persona */}
          <div
            className="ws-sig-banner"
            style={{ background: demo.bannerGradient }}
          >
            <span className="ws-sig-banner-label">{demo.bannerLabel}</span>
            <span className="ws-sig-banner-brand">{demo.entityTitle.toUpperCase()}</span>
          </div>

          <div className="ws-sig-foot">
            <a className="ws-sig-foot-link">Unsubscribe</a>
            <span className="ws-sig-sep">|</span>
            <a className="ws-sig-foot-link">Want to know more About Us?</a>
          </div>
        </motion.div>

        <div className="ws-mail-foot">
          <button type="button" className="ws-send">
            <Send size={12} /> Send
          </button>
          <Paperclip size={12} className="ws-mail-icon" />
        </div>
      </div>
    </motion.div>
  );
}

export default function LoginPage() {
  const [activeTab, setActiveTab] = useState('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [touched, setTouched] = useState({});
  const [time, setTime] = useState('');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [demoIndex, setDemoIndex] = useState(0);

  const { login, register } = useAuthStore();
  const { addToast } = useUIStore();
  const isSignUp = activeTab === 'signup';

  // Live clock for the status tile
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setTime(d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    tick();
    const id = setInterval(tick, 30 * 1000);
    return () => clearInterval(id);
  }, []);

  // Auto-advance slides on a per-slide schedule. Resets every time the slide
  // changes (manual click or auto-advance) so the timer always matches the
  // duration of whatever is currently visible.
  useEffect(() => {
    const id = setTimeout(() => {
      setCurrentSlide((s) => (s + 1) % SLIDE_META.length);
    }, SLIDE_DURATIONS[currentSlide]);
    return () => clearTimeout(id);
  }, [currentSlide]);

  // Cycle the demo persona shared by Profile + Email slides. 1.5x faster
  // than before (7500ms → 5000ms) so personas rotate within the slide dwell.
  useEffect(() => {
    const id = setInterval(() => {
      setDemoIndex((d) => (d + 1) % DEMO_PROFILES.length);
    }, 5000);
    return () => clearInterval(id);
  }, []);

  const pwScore = useMemo(() => passwordScore(form.password), [form.password]);
  const emailLooksBad =
    isSignUp && touched.email && form.email && !isAllowedDomain(form.email);

  const onChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const onBlur = (e) => setTouched((t) => ({ ...t, [e.target.name]: true }));

  const swapTab = (t) => {
    if (t === activeTab) return;
    setActiveTab(t);
    setForm({ name: '', email: '', password: '' });
    setTouched({});
    setShowPassword(false);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;

    if (isSignUp) {
      if (!form.name.trim()) return addToast({ type: 'error', message: 'Please enter your full name' });
      if (!isAllowedDomain(form.email))
        return addToast({
          type: 'error',
          message: 'Use a company email: @vdartinc.com, @dimiour.io, or @trustpeople.com',
        });
      if (form.password.length < 8)
        return addToast({ type: 'error', message: 'Password must be at least 8 characters' });
    } else {
      if (!form.email || !form.password)
        return addToast({ type: 'error', message: 'Enter your email and password' });
    }

    setIsLoading(true);
    try {
      if (isSignUp) {
        const r = await register(form.name, form.email, form.password);
        if (r?.success || r?.status === 'success') {
          addToast({ type: 'success', message: 'Account created! Please sign in.' });
          setActiveTab('signin');
          setForm((p) => ({ ...p, password: '' }));
        } else {
          addToast({ type: 'error', message: r?.message || 'Registration failed' });
        }
      } else {
        const r = await login(form.email, form.password);
        if (r?.success) addToast({ type: 'success', message: 'Welcome back!' });
        else addToast({ type: 'error', message: r?.message || 'Invalid credentials' });
      }
    } catch (err) {
      addToast({ type: 'error', message: err.message || 'Something went wrong' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bk-canvas">
      {/* Atmospheric background layers */}
      <div className="bk-bg-mesh" aria-hidden="true" />
      <div className="bk-bg-grid" aria-hidden="true" />
      <div className="bk-orb bk-orb-1" aria-hidden="true" />
      <div className="bk-orb bk-orb-2" aria-hidden="true" />
      <div className="bk-orb bk-orb-3" aria-hidden="true" />
      <div className="bk-bg-noise" aria-hidden="true" />

      {/* Floating top status bar */}
      <header className="bk-topbar">
        <div className="bk-pill">
          <span className="bk-pill-dot" />
          <span>Live</span>
          <span className="bk-pill-sep" />
          <span className="bk-pill-mute">{time}</span>
        </div>

      </header>

      <main className="bk-grid">

        {/* ===== Left rail · Interactive Workspace HUD ===== */}
        <motion.div
          className="bk-tile bk-tile-workspace login-left-panel"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="workspace-window" data-slide={SLIDE_META[currentSlide].key}>
            {/* Window chrome — traffic dots + address bar */}
            <div className="ws-chrome">
              <div className="ws-dots">
                <span className="ws-dot ws-dot-r" />
                <span className="ws-dot ws-dot-y" />
                <span className="ws-dot ws-dot-g" />
              </div>
              <div className="ws-address">
                <Search size={11} />
                <span className="ws-address-path">{SLIDE_META[currentSlide].path}</span>
                <span className="ws-address-live">live</span>
              </div>
              <div className="ws-chrome-id">BD · {SLIDE_META[currentSlide].label}</div>
            </div>

            {/* Slide anchors — primary navigation, sits above the canvas */}
            <div className="ws-anchors ws-anchors-top" role="tablist" aria-label="Workspace previews">
              {SLIDE_META.map((s, i) => (
                <button
                  key={s.key}
                  type="button"
                  role="tab"
                  aria-selected={currentSlide === i}
                  className={`ws-anchor ${currentSlide === i ? 'is-on' : ''}`}
                  onClick={() => setCurrentSlide(i)}
                >
                  <span className="ws-anchor-num">0{i + 1}</span>
                  <span className="ws-anchor-label">{s.label}</span>
                </button>
              ))}
            </div>

            {/* Canvas — fixed-height stage. Conditional render gives lazy
                mount (only the selected slide exists in the DOM). Slides are
                absolute-positioned so they overlay during the brief crossfade
                without reflowing the parent. */}
            <div className="ws-canvas">
              <AnimatePresence initial={false}>
                {currentSlide === 0 && <EntityHubSlide key="entities" />}
                {currentSlide === 1 && <ProfileConstructorSlide key="profile" demo={DEMO_PROFILES[demoIndex]} />}
                {currentSlide === 2 && <EmailComposerSlide key="email" demo={DEMO_PROFILES[demoIndex]} />}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        {/* ===== Center — FORM ===== */}
        <motion.section
          className="bk-tile bk-tile-form"
          initial={{ opacity: 0, y: 10, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="bk-form-head">
            <span className="bk-form-label">— Sign in to your workspace</span>
          </div>

          <h1 className="bk-form-title">
            {isSignUp ? (
              <>Make your <span className="bk-grad">brand</span> wear your name.</>
            ) : (
              <>Welcome back to the <span className="bk-grad">Brand Desk</span>.</>
            )}
          </h1>
          <p className="bk-form-sub">
            {isSignUp
              ? 'Set up your account in seconds — signatures, banners and profile pages, all on-brand.'
              : 'Use your company email to pick up where you left off.'}
          </p>

          {/* Tab pill */}
          <div className="bk-tabs" data-mode={isSignUp ? 'signup' : 'signin'}>
            <motion.div
              className="bk-tab-pill"
              layout
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            />
            <button
              type="button"
              className={`bk-tab ${!isSignUp ? 'is-on' : ''}`}
              onClick={() => swapTab('signin')}
              aria-pressed={!isSignUp}
            >Sign in</button>
            <button
              type="button"
              className={`bk-tab ${isSignUp ? 'is-on' : ''}`}
              onClick={() => swapTab('signup')}
              aria-pressed={isSignUp}
            >Create account</button>
          </div>

          <form onSubmit={onSubmit} className="bk-form" noValidate>
            <AnimatePresence initial={false}>
              {isSignUp && (
                <motion.div
                  key="name"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.28 }}
                >
                  <div className="bk-input">
                    <User size={17} className="bk-input-ico" />
                    <input
                      id="name" name="name" type="text" placeholder=" "
                      autoComplete="name"
                      value={form.name} onChange={onChange} onBlur={onBlur}
                    />
                    <label htmlFor="name">Full name</label>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <div className={`bk-input ${emailLooksBad ? 'is-bad' : ''}`}>
                <Mail size={17} className="bk-input-ico" />
                <input
                  id="email" name="email" type="email" placeholder=" "
                  autoComplete="email" required
                  value={form.email} onChange={onChange} onBlur={onBlur}
                />
                <label htmlFor="email">Work email</label>
              </div>
              {emailLooksBad && (
                <div className="bk-err">
                  Use @vdartinc.com, @dimiour.io, or @trustpeople.com.
                </div>
              )}
            </div>

            <div>
              <div className="bk-input">
                <Lock size={17} className="bk-input-ico" />
                <input
                  id="password" name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder=" "
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  required
                  value={form.password} onChange={onChange} onBlur={onBlur}
                />
                <label htmlFor="password">{isSignUp ? 'Create password' : 'Password'}</label>
                <button
                  type="button" className="bk-eye"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <AnimatePresence>
                {isSignUp && form.password.length > 0 && (
                  <motion.div
                    className="bk-meter" data-s={pwScore}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <div className="bk-meter-bars">
                      <span /><span /><span /><span />
                    </div>
                    <span className="bk-meter-label">
                      {['Too short', 'Weak', 'Okay', 'Strong', 'Excellent'][pwScore]}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {!isSignUp && (
              <div className="bk-row">
                <label className="bk-check">
                  <input type="checkbox" name="remember" />
                  <span /> Keep me signed in
                </label>
              </div>
            )}

            <motion.button
              type="submit"
              className="bk-submit"
              disabled={isLoading}
              whileHover={isLoading ? {} : { y: -2 }}
              whileTap={isLoading ? {} : { scale: 0.985 }}
            >
              {isLoading ? (
                <span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
              ) : (
                <>
                  <span>{isSignUp ? 'Create my account' : 'Open Brand Desk'}</span>
                  <ArrowRight size={17} />
                </>
              )}
            </motion.button>

            <div className="bk-swap">
              {isSignUp ? 'Already on Brand Desk?' : 'New here?'}{' '}
              <button
                type="button"
                className="bk-link bk-link-btn"
                onClick={() => swapTab(isSignUp ? 'signin' : 'signup')}
              >
                {isSignUp ? 'Sign in' : 'Create an account'}
              </button>
            </div>
          </form>

          <div className="bk-form-foot">
            <span>© {new Date().getFullYear()} VDart, Inc.</span>
            <span className="bk-mini-chips">
              {ALLOWED_DOMAINS.map((d) => (
                <span key={d} className="bk-mini-chip">@{d}</span>
              ))}
            </span>
          </div>
        </motion.section>

      </main>
    </div>
  );
}
