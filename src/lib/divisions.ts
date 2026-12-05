/**
 * The three technology pillars. These are structural (they drive routes and navigation)
 * so they live in code; everything beneath them (sub-categories, projects, copy) is CMS data.
 */
export type DivisionSlug = "computer-vision" | "crm-hrm-erp" | "cad-bim" | "ai-development";

export interface CapabilityGroup {
  title: string;
  items: string[];
}

export interface Division {
  slug: DivisionSlug;
  /** Short label for nav + chips */
  short: string;
  name: string;
  navLabel: string;
  code: string;
  tagline: string;
  intro: string;
  /** Default pipeline shown on case-study pages of this division */
  pipeline: string[];
  groups: CapabilityGroup[];
  /** "Relevant technologies" – presented as capabilities, not a guarantee for every project */
  technologies?: CapabilityGroup[];
  metaDescription: string;
}

/** Every division, including the ones hidden from the public site (used by the chat assistant's knowledge). */
export const ALL_DIVISIONS: Division[] = [
  {
    slug: "computer-vision",
    short: "Computer Vision",
    name: "Computer Vision",
    navLabel: "Computer Vision",
    code: "01",
    tagline: "Systems that understand images and video.",
    intro:
      "Neo Forge Technology develops intelligent systems capable of understanding images, video and complex data — from the first labelled dataset to a model running reliably on a production camera or edge device.",
    pipeline: ["Video", "AI Model", "Detection", "Analytics"],
    metaDescription:
      "Custom computer vision development: object detection, tracking, OCR, video analytics, visual inspection and edge deployment.",
    groups: [
      {
        title: "Computer Vision",
        items: [
          "Object Detection", "Object Tracking", "Image Recognition", "Video Analytics", "OCR",
          "Image Processing", "Video Processing", "Segmentation", "Pose Estimation",
          "Visual Inspection", "Face Detection", "Feature Extraction",
        ],
      },
      {
        title: "3D and Point Clouds",
        items: ["Point Cloud Processing", "Registration and Alignment", "Segmentation and Classification", "Photogrammetry", "3D Reconstruction", "Meshing and Texturing", "3D Measurement"],
      },
      {
        title: "Edge deployment",
        items: ["On-device inference", "Real-time video pipelines", "GPU acceleration", "Model quantization", "Embedded deployment"],
      },
    ],
    technologies: [
      {
        title: "Relevant technologies",
        items: ["NVIDIA Jetson", "TensorRT", "DeepStream", "CUDA", "OpenCV", "PyTorch", "TensorFlow", "ONNX", "MediaPipe", "YOLO"],
      },
    ],
  },
  {
    slug: "crm-hrm-erp",
    short: "CRM / HRM / ERP",
    name: "CRM / HRM / ERP & AI Automation",
    navLabel: "CRM / HRM / ERP",
    code: "02",
    tagline: "Business platforms and automation built around your real workflow.",
    intro:
      "We design and build the software a business runs on — customer, people and operations platforms — and add AI automation where it removes real manual work.",
    pipeline: ["Lead", "Workflow", "Automation", "Dashboard"],
    metaDescription:
      "Custom CRM, HRM and ERP software with AI automation: workflow automation, AI agents, document processing and business process automation.",
    groups: [
      {
        title: "CRM",
        items: [
          "Sales CRM", "Lead Management", "Customer Management", "Pipeline Management", "Sales Automation",
          "Customer Support", "Marketing Automation", "Customer Retention", "CRM Analytics", "AI-powered CRM",
        ],
      },
      {
        title: "HRM",
        items: [
          "Employee Management", "Recruitment", "Applicant Tracking", "Payroll", "Attendance",
          "Employee Self-Service", "Performance Management", "Training & Development", "Employee Benefits", "HR Automation",
        ],
      },
      {
        title: "ERP",
        items: [
          "Finance", "Accounting", "Procurement", "Inventory", "Warehouse", "Supply Chain",
          "Manufacturing", "Project Management", "Business Operations", "ERP Reporting",
        ],
      },
      {
        title: "AI Automation",
        items: [
          "Workflow Automation", "AI Agents", "Document Processing", "Email Automation", "Lead Automation",
          "Customer Support Automation", "Business Process Automation", "Data Extraction", "AI Reporting", "Intelligent Workflows",
        ],
      },
    ],
  },
  {
    slug: "cad-bim",
    short: "CAD / BIM",
    name: "CAD / BIM & Engineering Software",
    navLabel: "CAD / BIM",
    code: "02",
    tagline: "Plugins, automation and engineering tools inside the CAD software your team already uses.",
    intro:
      "Our focus is software development and automation for CAD and BIM platforms — not design services. We build plugins, extensions and engineering applications that remove repetitive modelling and documentation work.",
    pipeline: ["CAD Software", "Plugin", "Automation", "Output"],
    metaDescription:
      "Revit, AutoCAD, SketchUp and BricsCAD plugin development, BIM automation, dynamic components and custom engineering software.",
    groups: [
      {
        title: "Revit",
        items: [
          "Revit Plugin Development", "Revit API", "BIM Automation", "Family Automation", "Parameter Automation",
          "Model Automation", "Data Extraction", "Workflow Automation", "Custom Revit Tools",
        ],
      },
      {
        title: "AutoCAD",
        items: [
          "AutoCAD Plugin Development", "AutoCAD API", "AutoLISP", ".NET Development", "CAD Automation",
          "Custom Commands", "Drawing Automation", "Data Extraction", "Batch Processing",
        ],
      },
      {
        title: "SketchUp",
        items: [
          "SketchUp Extensions", "SketchUp Ruby API", "SketchUp Automation", "Dynamic Components",
          "Parametric Components", "Custom Tools", "Model Automation",
        ],
      },
      {
        title: "BricsCAD",
        items: ["BricsCAD Plugin Development", "BricsCAD Automation", "Custom Commands", "API Development", "CAD Workflow Automation"],
      },
      {
        title: "BIM",
        items: [
          "BIM Automation", "BIM Data Processing", "Model Data Extraction", "IFC",
          "Model Coordination", "Parametric Modeling", "BIM Workflow Automation",
        ],
      },
      {
        title: "Engineering Software",
        items: [
          "Engineering Calculators", "Design Automation", "Parametric Design Tools",
          "Configuration Software", "Technical Software", "Custom Engineering Applications",
        ],
      },
    ],
  },
  {
    slug: "ai-development",
    short: "AI Development",
    name: "AI Development",
    navLabel: "AI Development",
    code: "03",
    tagline: "Machine learning, language models and agents built into your software.",
    intro:
      "Neo Forge Technology builds AI software that works on your own data and inside your own systems: machine learning and deep learning models, language-model applications, chatbots, document question answering, agents and automation, with human review wherever mistakes are costly.",
    pipeline: ["Data", "Model", "Integration", "Monitoring"],
    metaDescription:
      "Custom AI development: machine learning, deep learning, generative AI and LLM applications, chatbots, document Q&A, AI agents and AI automation.",
    groups: [
      { title: "Machine Learning", items: ["Classification", "Regression and forecasting", "Predictive models", "Anomaly detection", "Recommendation systems", "Custom ML pipelines"] },
      { title: "Deep Learning", items: ["Neural networks", "Transformers", "Custom model training", "Model optimization", "Model deployment"] },
      { title: "Generative AI and LLMs", items: ["LLM applications", "Prompt and workflow design", "Content and report generation", "Evaluation and guardrails"] },
      { title: "Chatbots and assistants", items: ["Website and support chatbots", "Internal assistants", "Handover to a person", "Multi-language replies"] },
      { title: "Knowledge and documents", items: ["Retrieval over your documents", "Document question answering", "Summaries with sources", "Search across files"] },
      { title: "Agents and automation", items: ["AI agents", "Document and data extraction", "Classification and routing", "Approval steps and logs"] },
    ],
  },
];

/** Divisions switched off on the website (no pages, navigation, pricing, demos or portfolio). They stay in ALL_DIVISIONS so the chat assistant can still talk about them. */
export const HIDDEN_DIVISIONS: DivisionSlug[] = ["crm-hrm-erp"];
export const isHiddenDivision = (s: string | undefined | null): boolean => !!s && (HIDDEN_DIVISIONS as string[]).includes(s);
/** The divisions shown on the public website. */
export const DIVISIONS: Division[] = ALL_DIVISIONS.filter((d) => !isHiddenDivision(d.slug));
/** Lookup over ALL divisions, so existing data that still references a hidden division never breaks rendering. */
export const DIVISION_MAP: Record<string, Division> = Object.fromEntries(ALL_DIVISIONS.map((d) => [d.slug, d]));
/** True only for divisions that have public pages. */
export const isDivisionSlug = (s: string): s is DivisionSlug => s in DIVISION_MAP && !isHiddenDivision(s);

/** Technology groups for the /technology page. Presented as relevant technologies, not a claim every project uses all. */
export const TECH_GROUPS: CapabilityGroup[] = [
  { title: "AI / CV", items: ["Python", "C++", "OpenCV", "PyTorch", "TensorFlow", "YOLO", "ONNX", "TensorRT", "CUDA", "DeepStream", "MediaPipe"] },
  { title: "Software", items: ["Next.js", "TypeScript", "Node.js", "Python", "FastAPI", "PostgreSQL", "Firebase", "Docker", "REST APIs"] },
  { title: "CAD / BIM", items: ["Revit API", "AutoCAD API", "AutoLISP", ".NET", "SketchUp Ruby API", "SketchUp Dynamic Components", "BricsCAD API", "IFC"] },
];

export const PROJECT_TYPES = [
  "Computer Vision", "Machine Learning", "Deep Learning", "AI", "CRM", "HRM", "ERP", "AI Automation",
  "Revit", "AutoCAD", "SketchUp", "BricsCAD", "BIM", "CAD Automation", "Custom Software", "Other",
] as const;

/** Default sub-categories [name, description] seeded by the idempotent migration. Admin can add / edit / remove afterwards. */
export const DEFAULT_CATEGORIES: Record<DivisionSlug, [string, string][]> = {
  "computer-vision": [
    ["Computer Vision", "Systems that understand images and video: recognition, measurement and scene understanding."],
    ["Object Detection", "Locating and classifying objects in images and live video with trained detection models."],
    ["Tracking", "Following people, vehicles and products across frames for counting, flow and behaviour analysis."],
    ["Video Analytics", "Turning camera streams into events, metrics and dashboards in real time."],
    ["OCR", "Reading text, numbers and documents from images, labels, plates and scans."],
    ["AI Inspection", "Automated visual quality inspection that finds defects faster and more consistently."],
    ["Edge AI", "Optimised models running on-device (Jetson and embedded hardware) with low latency."],
    ["Point Cloud Development", "Software for registering, cleaning, segmenting, measuring and converting point clouds from LiDAR, laser scanners and photogrammetry."],
    ["3D Reconstruction Software Development", "Photogrammetry and image-based 3D reconstruction software: from capture to a measured, textured model."],
  ],
  "crm-hrm-erp": [
    ["CRM", "Customer, lead and pipeline management with sales automation and analytics."],
    ["HRM", "Employee management, recruitment, attendance, payroll and self-service portals."],
    ["ERP", "Finance, inventory, procurement and operations in one connected business platform."],
    ["AI Automation", "AI that removes manual work: document processing, data extraction and intelligent workflows."],
    ["Workflow Automation", "Business process automation that connects your tools and removes hand-offs."],
    ["AI Agents", "Task-focused AI agents for support, sales and operations, wired into your systems."],
    ["Business Intelligence", "Dashboards and AI-assisted reporting that turn operational data into decisions."],
  ],
  "ai-development": [
    ["Machine Learning", "Predictive models, forecasting, anomaly detection and custom ML pipelines built on your data."],
    ["Deep Learning", "Custom neural networks: training, optimisation and production deployment."],
    ["Generative AI and LLMs", "Language-model applications with prompts, evaluation and safeguards."],
    ["AI Chatbots", "Chatbots and virtual assistants for websites, support and internal teams."],
    ["Document Q&A", "Question answering over your documents, with sources shown."],
    ["AI Agents", "Task-focused AI agents wired into your tools, with approval steps."],
    ["AI Automation", "AI that reads documents and routes work, with human review."],
  ],
  "cad-bim": [
    ["Revit", "Revit plugins and automation using the Revit API: families, parameters and model data."],
    ["AutoCAD", "AutoCAD plugins, AutoLISP and .NET tools for drawing automation and batch processing."],
    ["SketchUp", "SketchUp extensions in Ruby for model automation and custom tools."],
    ["SketchUp Dynamic Components", "Parametric, configurable SketchUp components that adapt to inputs."],
    ["BricsCAD", "BricsCAD plugins, custom commands and CAD workflow automation."],
    ["BIM", "BIM data processing, IFC handling, model coordination and workflow automation."],
    ["CAD Automation", "Automating repetitive CAD work across platforms: drawings, data extraction and output."],
    ["Engineering Software", "Calculators, configurators and parametric design tools for engineering teams."],
    ["Revit MCP Integration", "Custom Revit MCP servers and plugins so compatible AI assistants can query, and where you allow it, automate Revit models."],
    ["AutoCAD and Civil 3D MCP Integration", "Custom MCP servers and plugins for AI-assisted drawing queries, data extraction and engineering workflow automation."],
    ["AI-Powered BIM Automation", "Model audits, parameter checks, sheet creation, quantity extraction and reporting through Revit API plugins and AI-assisted tools."],
  ],
};

export const WHY_US = [
  { title: "Technical Depth", body: "We work with complex software, AI and engineering workflows." },
  { title: "Custom Development", body: "Solutions are designed around the client's actual workflow." },
  { title: "Cross-Domain Expertise", body: "AI, enterprise software and engineering technology under one team." },
  { title: "Scalable Architecture", body: "Systems built to evolve as requirements grow." },
  { title: "Production Focus", body: "Deployable, usable software rather than demonstrations alone." },
];
