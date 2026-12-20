import { PRIVACY_TEMPLATE, TERMS_TEMPLATE } from "./legal-defaults";
import type { AboutContent, Branding, ContactSettings, HomeContent, LegalContent } from "./types";

export const LEGAL_DEFAULTS: LegalContent = { privacy: PRIVACY_TEMPLATE, terms: TERMS_TEMPLATE, updated: "12 October 2026" };

export const BRANDING_DEFAULTS: Branding = { logoLight: null, logoDark: null, icon: null, autoTrim: true };

export const HOME_DEFAULTS: HomeContent = {
  heroEyebrow: "Software engineering · AI · Automation · CAD/BIM",
  heroHeading: "SOFTWARE. AI. AUTOMATION. ENGINEERING.",
  heroDescription:
    "Neo Forge Technology builds intelligent software, AI systems, business automation platforms and specialized CAD/BIM solutions for complex real-world workflows.",
  primaryCta: "Start a Project",
  secondaryCta: "Explore Our Work",
  featuredProjectIds: [],
  capabilities: [
    { title: "Perception", body: "Models that detect, track, read and measure what cameras see." },
    { title: "Automation", body: "Workflows and AI agents that take repetitive operational work off people." },
    { title: "Engineering tooling", body: "Plugins and parametric tools inside Revit, AutoCAD, SketchUp and BricsCAD." },
  ],
};

export const ABOUT_DEFAULTS: AboutContent = {
  headline: "A technology engineering company.",
  description:
    "Neo Forge Technology is a software engineering company working at the intersection of artificial intelligence, computer vision and engineering technology. We build systems that run in production — not demonstrations.",
  approach:
    "We start from the client's actual workflow, define what must be measurably better, and build the smallest architecture that can grow. Data, models, interfaces and integrations are engineered together so the result can be deployed, maintained and extended.",
  capabilities: [
    "Artificial Intelligence", "Computer Vision", "Machine Learning", "Deep Learning", "Enterprise Software",
    "Business Automation", "CAD / BIM", "Engineering Software", "Plugin Development",
  ],
};

export const CONTACT_DEFAULTS: ContactSettings = {
  email: "",
  extraEmail: "",
  extraEmailLabel: "",
  phone: "",
  whatsapp: "",
  location: "",
  linkedin: "",
  github: "",
  x: "",
  youtube: "",
  chatEnabled: true,
  chatGreeting: "Hi — tell us what you're building and an engineer will reply here.",
  aiChatReply: true,
  aiEmailReply: true,
};

export const DEFAULT_FAQS = [
  { question: "What kinds of projects do you take on?", answer: "Custom software across three areas: computer vision, CAD/BIM plugins and engineering software, and AI development (machine learning, language-model applications, chatbots, document Q&A, agents and automation)." },
  { question: "How does a project start?", answer: "Send us a short description through the contact form. We review the workflow, ask clarifying questions and propose scope, approach and timeline before any commitment." },
  { question: "Can you extend or integrate with our existing systems?", answer: "Yes. Most work involves integrating with existing databases, APIs, CAD platforms or business tools rather than replacing them." },
  { question: "Do you build for production or only prototypes?", answer: "Production. We focus on deployable, maintainable software, including deployment, monitoring and handover." },
  { question: "Which tools and platforms do you work with?", answer: "Computer vision and AI frameworks such as PyTorch, OpenCV and YOLO-family models, and CAD/BIM platforms including Revit, AutoCAD, SketchUp and BricsCAD. The right stack depends on your project and existing systems." },
  { question: "How much does a project cost?", answer: "It depends on scope. The pricing page gives indicative USD ranges, and every project is quoted in writing after we understand the workflow, the data and the systems involved." },
  { question: "How long does a project take?", answer: "Small tools and prototypes can take a few weeks; larger systems are planned in milestones. We give a timeline in the written scope before any work starts." },
  { question: "Can I see a demo or a sample before committing?", answer: "Yes. The interactive demos run on sample data so you can judge the approach, and you can send one sample of your own for a free written feasibility note." },
  { question: "Who owns the code and the data?", answer: "Ownership, licensing and data handling are agreed in writing before work starts. Your data is used only for your project." },
  { question: "Do you work with clients in other countries and time zones?", answer: "Yes. We work remotely with clients internationally, quote in USD by default, and agree meeting times and communication channels at the start." },
  { question: "What happens after the software is delivered?", answer: "We hand over documentation and deployment details, and can agree support, monitoring and updates separately if you want ongoing help." },
];
