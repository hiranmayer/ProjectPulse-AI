import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Activity from "lucide-react/icons/activity";
import ArrowRight from "lucide-react/icons/arrow-right";
import BriefcaseBusiness from "lucide-react/icons/briefcase-business";
import CircleDollarSign from "lucide-react/icons/circle-dollar-sign";
import ListTodo from "lucide-react/icons/list-todo";
import Menu from "lucide-react/icons/menu";
import ShieldAlert from "lucide-react/icons/shield-alert";
import UsersRound from "lucide-react/icons/users-round";
import Wallet from "lucide-react/icons/wallet";
import X from "lucide-react/icons/x";
import ThemeToggle from "../components/ThemeToggle";
import "./Landing.css";

const CURRENT_YEAR = new Date().getFullYear();

const sectionLinks = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

const features = [
  {
    title: "Project Management",
    description: "Organize project details, budgets, status and timelines in one place.",
    icon: BriefcaseBusiness,
    tone: "sage",
  },
  {
    title: "Task Management",
    description: "Track task ownership, priorities, status, estimates and due dates.",
    icon: ListTodo,
    tone: "sage",
  },
  {
    title: "Team Management",
    description: "Keep project team roles, skills, availability and hourly rates together.",
    icon: UsersRound,
    tone: "sage",
  },
  {
    title: "Expense Tracking",
    description: "Record project expenses by category, amount and date.",
    icon: CircleDollarSign,
    tone: "sage",
  },
  {
    title: "Risk Management",
    description: "Maintain a project risk register with impacts and mitigation plans.",
    icon: ShieldAlert,
    tone: "warning",
  },
  {
    title: "Earned Value Management",
    description: "Review supported EVM measures, with unavailable values clearly identified.",
    icon: Activity,
    tone: "sage",
  },
  {
    title: "Analytics Dashboard",
    description: "Explore project, task, expense, risk and EVM summaries together.",
    icon: Wallet,
    tone: "sage",
  },
];

const steps = [
  {
    number: "01",
    title: "Create Your Project",
    description: "Set up project details, budgets and timelines.",
  },
  {
    number: "02",
    title: "Manage Your Workflow",
    description: "Coordinate tasks, team members, expenses and risks.",
  },
  {
    number: "03",
    title: "Monitor Performance",
    description: "Use analytics and available EVM metrics to understand project progress.",
  },
];

function Brand({ onClick }) {
  return (
    <a className="landing-brand" href="#home" onClick={onClick}>
      <span className="landing-brand-mark" aria-hidden="true">
        <Activity size={20} strokeWidth={2.2} />
      </span>
      <span className="landing-brand-name">
        ProjectPulse <span>AI</span>
      </span>
    </a>
  );
}

function DashboardPreview() {
  return (
    <div className="hero-visual">
      <div className="visual-orbit visual-orbit-one" aria-hidden="true" />
      <div className="visual-orbit visual-orbit-two" aria-hidden="true" />
      <div
        className="dashboard-window"
        role="img"
        aria-label="Illustrative preview of the ProjectPulse AI project dashboard"
      >
        <div className="dashboard-window-bar">
          <div className="window-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span className="window-title">ProjectPulse workspace</span>
          <span className="window-avatar" aria-hidden="true">P</span>
        </div>
        <div className="dashboard-layout">
          <div className="dashboard-rail" aria-hidden="true">
            <span className="rail-logo"><Activity size={15} /></span>
            <span className="rail-item is-active"><BriefcaseBusiness size={15} /></span>
            <span className="rail-item"><ListTodo size={15} /></span>
            <span className="rail-item"><UsersRound size={15} /></span>
            <span className="rail-item"><CircleDollarSign size={15} /></span>
            <span className="rail-item"><ShieldAlert size={15} /></span>
          </div>
          <div className="dashboard-main">
            <div className="preview-label">ILLUSTRATIVE WORKSPACE PREVIEW</div>
            <div className="preview-heading">
              <div>
                <p className="preview-kicker">PROJECT OVERVIEW</p>
                <h2>Bring your work into focus</h2>
              </div>
              <span className="preview-period">Workspace</span>
            </div>

            <div className="preview-cards" aria-hidden="true">
              <div className="preview-stat">
                <span className="preview-stat-icon icon-sage"><BriefcaseBusiness size={14} /></span>
                <span className="preview-stat-title">Projects</span>
                <span className="preview-stat-copy">Plan and track</span>
                <span className="preview-spark spark-sage"><i /><i /><i /><i /><i /><i /></span>
              </div>
              <div className="preview-stat">
                <span className="preview-stat-icon icon-sage"><ListTodo size={14} /></span>
                <span className="preview-stat-title">Tasks</span>
                <span className="preview-stat-copy">Manage delivery</span>
                <span className="preview-spark spark-sage"><i /><i /><i /><i /><i /><i /></span>
              </div>
              <div className="preview-stat">
                <span className="preview-stat-icon icon-sage"><Wallet size={14} /></span>
                <span className="preview-stat-title">Project data</span>
                <span className="preview-stat-copy">See the full picture</span>
                <span className="preview-spark spark-sage"><i /><i /><i /><i /><i /><i /></span>
              </div>
            </div>

            <div className="preview-lower-grid" aria-hidden="true">
              <div className="preview-panel timeline-panel">
                <div className="preview-panel-heading">
                  <div>
                    <span className="panel-overline">WORKFLOW</span>
                    <strong>Project timeline</strong>
                  </div>
                  <span className="panel-menu">•••</span>
                </div>
                <div className="timeline-legend">
                  <span><i className="legend-dot dot-sage" />Planning</span>
                  <span><i className="legend-dot dot-sage" />In progress</span>
                  <span><i className="legend-dot dot-sage" />Complete</span>
                </div>
                <div className="timeline-rows">
                  <div className="timeline-row">
                    <span className="timeline-name">Project setup</span>
                    <span className="timeline-track"><i className="bar-sage bar-one" /></span>
                  </div>
                  <div className="timeline-row">
                    <span className="timeline-name">Team workflow</span>
                    <span className="timeline-track"><i className="bar-sage bar-two" /></span>
                  </div>
                  <div className="timeline-row">
                    <span className="timeline-name">Review and refine</span>
                    <span className="timeline-track"><i className="bar-sage bar-three" /></span>
                  </div>
                </div>
                <div className="timeline-axis"><span>Plan</span><span>Build</span><span>Review</span><span>Deliver</span></div>
              </div>
              <div className="preview-panel focus-panel">
                <div className="preview-panel-heading">
                  <div>
                    <span className="panel-overline">AT A GLANCE</span>
                    <strong>Project signals</strong>
                  </div>
                </div>
                <div className="focus-list">
                  <div className="focus-item">
                    <span className="focus-icon icon-sage"><ListTodo size={13} /></span>
                    <span><b>Tasks</b><small>Progress and priorities</small></span>
                    <ArrowRight size={13} />
                  </div>
                  <div className="focus-item">
                    <span className="focus-icon icon-warning"><ShieldAlert size={13} /></span>
                    <span><b>Risks</b><small>Register and mitigation</small></span>
                    <ArrowRight size={13} />
                  </div>
                  <div className="focus-item">
                    <span className="focus-icon icon-sage"><CircleDollarSign size={13} /></span>
                    <span><b>Budget</b><small>Costs and EVM measures</small></span>
                    <ArrowRight size={13} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="floating-note note-top" aria-hidden="true">
        <span className="note-icon"><Activity size={16} /></span>
        <span><b>Connected view</b><small>Projects to performance</small></span>
      </div>
      <div className="floating-note note-bottom" aria-hidden="true">
        <span className="note-check">✓</span>
        <span><b>One workspace</b><small>Clearer project context</small></span>
      </div>
    </div>
  );
}

function FeatureCard({ feature }) {
  const Icon = feature.icon;
  return (
    <article className="feature-card">
      <span className={`feature-icon tone-${feature.tone}`} aria-hidden="true">
        <Icon size={21} strokeWidth={1.9} />
      </span>
      <h3>{feature.title}</h3>
      <p>{feature.description}</p>
      <span className="feature-arrow" aria-hidden="true"><ArrowRight size={16} /></span>
    </article>
  );
}

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="landing-page">
      <header className="landing-header">
        <div className="landing-container header-inner">
          <Brand onClick={closeMenu} />
          <button
            aria-controls="landing-navigation"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="mobile-menu-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            type="button"
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
          <nav
            aria-label="Main navigation"
            className={`landing-navigation${menuOpen ? " is-open" : ""}`}
            id="landing-navigation"
          >
            <div className="nav-section-links">
              {sectionLinks.map((item) => (
                <a href={item.href} key={item.href} onClick={closeMenu}>
                  {item.label}
                </a>
              ))}
            </div>
            <div className="nav-actions">
              <ThemeToggle />
              <Link className="nav-login" onClick={closeMenu} to="/login">Login</Link>
              <Link className="button button-small button-primary" onClick={closeMenu} to="/register">
                Sign Up <ArrowRight aria-hidden="true" size={15} />
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero-section" id="home">
          <div className="hero-backdrop" aria-hidden="true" />
          <div className="landing-container hero-grid">
            <div className="hero-copy">
              <div className="hero-eyebrow">
                <span className="eyebrow-pulse" aria-hidden="true" />
                A clearer view of every project
              </div>
              <h1>
                Take Control of Every Project.
                <span> Make Smarter Decisions.</span>
              </h1>
              <p className="hero-description">
                ProjectPulse AI brings project planning, task management, team coordination,
                financial tracking and risk monitoring together in one intelligent workspace.
              </p>
              <div className="hero-actions">
                <Link className="button button-primary button-large" to="/register">
                  Get Started <ArrowRight aria-hidden="true" size={17} />
                </Link>
                <a className="button button-secondary button-large" href="#features">
                  Explore Platform <ArrowRight aria-hidden="true" size={17} />
                </a>
              </div>
              <div className="hero-assurance">
                <span className="assurance-icon" aria-hidden="true"><BriefcaseBusiness size={16} /></span>
                <span>Projects, delivery, costs and risks — connected in one place.</span>
              </div>
            </div>
            <DashboardPreview />
          </div>
          <div className="hero-bottom-line" aria-hidden="true" />
        </section>

        <section className="features-section section-pad" id="features">
          <div className="landing-container">
            <div className="section-heading">
              <span className="section-eyebrow">ONE CONNECTED WORKSPACE</span>
              <h2>Everything You Need to Manage Projects Better</h2>
              <p>
                Bring essential project information together, from the first plan through
                day-to-day execution and performance review.
              </p>
            </div>
            <div className="feature-grid">
              {features.map((feature) => <FeatureCard feature={feature} key={feature.title} />)}
            </div>
            <p className="features-footnote">
              EVM values depend on available project data; unavailable calculations are shown as such.
            </p>
          </div>
        </section>

        <section className="how-section section-pad" id="how-it-works">
          <div className="landing-container">
            <div className="section-heading section-heading-light">
              <span className="section-eyebrow">A SIMPLE PROJECT RHYTHM</span>
              <h2>From setup to sharper decisions</h2>
              <p>Keep the work organized and use the information your team already records.</p>
            </div>
            <div className="steps-grid">
              {steps.map((step, index) => (
                <article className="step-card" key={step.number}>
                  <div className="step-topline">
                    <span className="step-number">{step.number}</span>
                    {index < steps.length - 1 && <span className="step-connector" aria-hidden="true" />}
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="about-section section-pad" id="about">
          <div className="landing-container about-grid">
            <div className="about-copy">
              <span className="section-eyebrow">ABOUT PROJECTPULSE AI</span>
              <h2>Better decisions start with a more complete picture.</h2>
              <p>
                ProjectPulse AI is a unified project and financial risk management platform
                designed to help teams make informed decisions through centralized project
                data and analytics.
              </p>
              <p>
                By bringing plans, tasks, team details, expenses, risks and performance
                measures into one workspace, it helps make project context easier to review
                and discuss.
              </p>
              <Link className="text-link" to="/register">
                Explore ProjectPulse AI <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </div>
            <div className="about-visual">
              <div className="about-visual-head">
                <span className="about-visual-mark"><Activity size={19} /></span>
                <div><b>Project context</b><small>Connected information for your team</small></div>
              </div>
              <div className="about-flow">
                <div className="flow-item">
                  <span className="flow-icon flow-sage"><BriefcaseBusiness size={17} /></span>
                  <span><b>Project plan</b><small>Scope, budget and timeline</small></span>
                  <span className="flow-state">Organized</span>
                </div>
                <div className="flow-connector" aria-hidden="true" />
                <div className="flow-item">
                  <span className="flow-icon flow-sage"><ListTodo size={17} /></span>
                  <span><b>Team workflow</b><small>Tasks, roles and delivery</small></span>
                  <span className="flow-state">Coordinated</span>
                </div>
                <div className="flow-connector" aria-hidden="true" />
                <div className="flow-item">
                  <span className="flow-icon flow-sage"><Wallet size={17} /></span>
                  <span><b>Performance view</b><small>Costs, risks and analytics</small></span>
                  <span className="flow-state">Visible</span>
                </div>
              </div>
              <div className="about-visual-footer">
                <span className="footer-dot" aria-hidden="true" />
                One shared view, grounded in your project data
              </div>
            </div>
          </div>
        </section>

        <section className="contact-section section-pad" id="contact">
          <div className="landing-container">
            <div className="contact-card">
              <div className="contact-copy">
                <span className="section-eyebrow">LET’S CONNECT</span>
                <h2>Have a question about ProjectPulse AI?</h2>
                <p>Reach out to learn more about the project and its capabilities.</p>
              </div>
              <div className="contact-detail">
                <span className="contact-detail-label">CONTACT</span>
                <strong>Hiranmayee R</strong>
                <a href="mailto:hiranmayer.7@gmail.com">hiranmayer.7@gmail.com</a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container">
          <div className="footer-main">
            <div className="footer-brand-column">
              <Brand />
              <p>Clearer project context for more informed decisions.</p>
            </div>
            <div className="footer-links-column">
              <span className="footer-heading">Explore</span>
              <div className="footer-links">
                {sectionLinks.map((item) => (
                  <a href={item.href} key={item.href}>{item.label}</a>
                ))}
              </div>
            </div>
            <div className="footer-links-column">
              <span className="footer-heading">Get started</span>
              <div className="footer-links">
                <Link to="/login">Login</Link>
                <Link to="/register">Create an account</Link>
                <a href="mailto:hiranmayer.7@gmail.com">hiranmayer.7@gmail.com</a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {CURRENT_YEAR} ProjectPulse AI. All rights reserved.</span>
            <span>Project management, made clearer.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
