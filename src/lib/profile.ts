// Professional profile of Olatunde Lukman ("Lukado"). Shown ONLY inside the Lukado card on the About page, opened from the
// "Official designation" line. Everything here is editable in Admin → Site content → Lukado profile (the stored copy overrides these defaults).
// Rules: no invented dates, years of experience, qualifications or certificates; learning resources are NOT proof of courses completed.

export interface ProfileLink { label: string; url: string; note: string; group: "professional" | "social" | "publication" | "media"; inSchema: boolean }
export interface LearningResource { name: string; url: string; description: string }
export interface LearningCategory { code: string; title: string; resources: LearningResource[] }
export interface SkillGroup { title: string; items: string[] }
export interface ProfilePhoto { src: string; alt: string; caption: string }
export interface BookLink { region: string; url: string }
export interface ProfileBook { title: string; author: string; description: string; links: BookLink[] }
export interface Publication { title: string; url: string; note: string }

export interface ProfileContent {
  fullName: string; professionalName: string; position: string; company: string;
  intro: string; interests: string[]; divisionRole: string; businessAssociation: string;
  responsibilities: string[]; coordinationNote: string;
  skills: SkillGroup[]; skillsNote: string;
  learningHeading: string; learningIntro: string; learningDisclaimer: string; learning: LearningCategory[];
  community: LearningCategory;
  background: string[]; backgroundNote: string;
  books: ProfileBook[]; publications: Publication[]; projects: Publication[];
  links: ProfileLink[]; linksNote: string;
  photos: ProfilePhoto[];
  schemaEnabled: boolean; schemaKnowsAbout: string[];
}

const R = (name: string, url: string, description: string): LearningResource => ({ name, url, description });

export const PROFILE_DEFAULTS: ProfileContent = {
  fullName: "Olatunde Lukman",
  professionalName: "Lukado",
  position: "Technical Development Coordinator",
  company: "Neo Forge Technology",
  intro:
    "Olatunde Lukman, professionally known as Lukado, is an entrepreneur and technology professional serving as Technical Development Coordinator at NeoForge Technologies. His work is centred on technology, software development, digital marketing and digital product development.",
  interests: ["Software development", "Digital marketing", "Computer vision", "Artificial intelligence", "Web development", "Technical research", "Digital product development"],
  divisionRole:
    "In the Technology & Software Development division he coordinates technical development work, supports project execution and helps translate client and business requirements into development tasks that the engineering team can deliver.",
  businessAssociation:
    "Olatunde is also the founder of Lukado Team, a separate business identity. Lukado Team and NeoForge Technologies are distinct; this profile describes his role at NeoForge Technologies and lists his Lukado Team presence only as a personal professional link.",
  responsibilities: [
    "Technical development coordination", "Software development planning", "Web application coordination", "Full-stack development coordination",
    "API development and integration coordination", "Computer vision and AI project coordination", "Digital product development support",
    "Technical research coordination", "Requirements gathering and documentation", "Collaboration with developers and engineers", "Solution delivery and quality coordination",
  ],
  coordinationNote:
    "These are coordination responsibilities: planning, communication, requirements, documentation and quality follow-up. Specialist engineering work (for example CAD/BIM plugins, computer vision models or custom software builds) is carried out by the engineers and heads of department in the relevant division, not personally by the coordinator.",
  skills: [
    { title: "Software Development", items: ["Web application development", "Full-stack development coordination", "API development", "API integration", "Software architecture planning", "Database planning", "Technical documentation", "Software testing coordination", "Deployment coordination"] },
    { title: "AI and Computer Vision", items: ["Computer vision project coordination", "AI project planning", "Machine learning workflow understanding", "Dataset preparation coordination", "Model development coordination", "AI solution integration", "Technical research"] },
    { title: "Digital Technology", items: ["Digital product development", "Website development", "Web applications", "Online platforms", "Technology research", "Emerging technology exploration"] },
    { title: "Digital Marketing and Business Technology", items: ["Digital marketing", "Search engine optimization", "Content strategy", "Online brand development", "Social media management", "Business technology strategy", "Digital entrepreneurship"] },
  ],
  skillsNote: "These are areas of involvement and interest. They are not claims of formal certification.",
  learningHeading: "Continuous Learning & Technical Development",
  learningIntro:
    "Technology evolves continuously, and Olatunde Lukman values ongoing learning, research and professional development. The platforms below are well-known educational and technical learning resources relevant to software development, artificial intelligence, computer vision, web technologies, digital marketing and digital product development.",
  learningDisclaimer:
    "These websites are learning resources. They are not proof that Olatunde completed courses or earned certificates on any of these platforms.",
  learning: [
    { code: "A", title: "Software Development and Programming", resources: [
      R("Udemy", "https://www.udemy.com", "Online courses on programming, web development and technology."),
      R("Coursera", "https://www.coursera.org", "University and industry courses in computer science and data."),
      R("freeCodeCamp", "https://www.freecodecamp.org", "Free coding curriculum and projects."),
      R("Codecademy", "https://www.codecademy.com", "Interactive lessons in programming languages."),
      R("W3Schools", "https://www.w3schools.com", "Web technology tutorials and references."),
      R("MDN Web Docs", "https://developer.mozilla.org", "Reference documentation for web standards."),
      R("The Odin Project", "https://www.theodinproject.com", "Open full-stack web development curriculum."),
      R("Microsoft Learn", "https://learn.microsoft.com", "Microsoft technology learning paths and docs."),
      R("GitHub Skills", "https://skills.github.com", "Hands-on Git and GitHub courses."),
      R("Pluralsight", "https://www.pluralsight.com", "Technology skills and developer courses."),
    ] },
    { code: "B", title: "Artificial Intelligence, Machine Learning and Computer Vision", resources: [
      R("DeepLearning.AI", "https://www.deeplearning.ai", "AI and deep learning education."),
      R("Kaggle Learn", "https://www.kaggle.com/learn", "Short practical data science and ML lessons."),
      R("Google Machine Learning Education", "https://developers.google.com/machine-learning", "Google's machine learning guides and courses."),
      R("NVIDIA Deep Learning Institute", "https://www.nvidia.com/en-us/training/", "Training in AI, GPU computing and computer vision."),
      R("PyTorch", "https://pytorch.org/tutorials/", "Official PyTorch tutorials and documentation."),
      R("TensorFlow", "https://www.tensorflow.org/learn", "Official TensorFlow learning resources."),
      R("OpenCV Documentation", "https://docs.opencv.org", "Documentation for the OpenCV computer vision library."),
      R("Hugging Face Learn", "https://huggingface.co/learn", "Courses on transformers, NLP and ML tooling."),
      R("Ultralytics Docs", "https://docs.ultralytics.com", "Documentation for YOLO-based vision models."),
    ] },
    { code: "C", title: "Web Development and Full-Stack Technologies", resources: [
      R("React Documentation", "https://react.dev", "Official React documentation and tutorials."),
      R("Next.js Documentation", "https://nextjs.org/docs", "Official Next.js documentation."),
      R("Node.js Documentation", "https://nodejs.org/en/docs", "Official Node.js documentation."),
      R("Supabase Docs", "https://supabase.com/docs", "Documentation for the Supabase backend platform."),
      R("Firebase Docs", "https://firebase.google.com/docs", "Documentation for Firebase services."),
      R("Vercel Docs", "https://vercel.com/docs", "Deployment and hosting documentation."),
      R("GitHub", "https://github.com", "Code hosting and collaboration platform."),
      R("Stack Overflow", "https://stackoverflow.com", "Developer question-and-answer community."),
    ] },
    { code: "D", title: "Cloud, APIs and Infrastructure", resources: [
      R("AWS Skill Builder", "https://skillbuilder.aws", "Amazon Web Services training."),
      R("Google Cloud Skills Boost", "https://www.cloudskillsboost.google", "Google Cloud labs and learning paths."),
      R("Cloudflare Learning Center", "https://www.cloudflare.com/learning/", "Explanations of web, network and security concepts."),
      R("Docker Docs", "https://docs.docker.com", "Container documentation and guides."),
      R("Postman Learning Center", "https://learning.postman.com", "API design, testing and documentation."),
      R("Linux Kernel Documentation", "https://www.kernel.org/doc/html/latest/", "Official Linux kernel documentation."),
      R("DigitalOcean Tutorials", "https://www.digitalocean.com/community/tutorials", "Server, cloud and developer tutorials."),
    ] },
    { code: "E", title: "Digital Marketing, SEO and Online Business", resources: [
      R("Google Skillshop", "https://skillshop.withgoogle.com", "Training for Google marketing products."),
      R("Google Search Central", "https://developers.google.com/search", "Official guidance on search and SEO."),
      R("Semrush Academy", "https://www.semrush.com/academy/", "SEO and digital marketing courses."),
      R("HubSpot Academy", "https://academy.hubspot.com", "Inbound marketing, sales and content courses."),
      R("Ahrefs Academy", "https://ahrefs.com/academy", "SEO and content marketing lessons."),
      R("Meta Blueprint", "https://www.facebook.com/business/learn", "Learning for Meta advertising platforms."),
      R("Google Analytics Academy", "https://analytics.google.com/analytics/academy/", "Learning resources for Google Analytics."),
      R("Moz Learn SEO", "https://moz.com/learn/seo", "A beginner-to-advanced SEO guide."),
      R("Canva Design School", "https://www.canva.com/learn/", "Design and marketing visual lessons."),
    ] },
    { code: "F", title: "Design and Digital Product Development", resources: [
      R("Figma Learn", "https://help.figma.com", "Interface design and prototyping help."),
      R("Adobe Learn", "https://helpx.adobe.com/learn.html", "Tutorials for Adobe creative tools."),
      R("Autodesk Learning", "https://www.autodesk.com/learning", "Learning resources for Autodesk software."),
      R("Blender Documentation", "https://docs.blender.org", "Official documentation for Blender 3D."),
      R("SketchUp Campus", "https://learn.sketchup.com", "SketchUp learning courses."),
    ] },
  ],
  community: { code: "G", title: "Online Technology Communities", resources: [
    R("Kaggle", "https://www.kaggle.com", "Data science community, datasets and competitions."),
    R("Hugging Face", "https://huggingface.co", "Open-source AI models, datasets and community."),
    R("Google Developers", "https://developers.google.com", "Google developer documentation and community."),
    R("NVIDIA Developer", "https://developer.nvidia.com", "NVIDIA developer resources and community."),
    R("OpenCV", "https://opencv.org", "Home of the OpenCV computer vision library."),
    R("freeCodeCamp Community", "https://www.freecodecamp.org/news/", "Articles and community around learning to code."),
    R("DEV Community", "https://dev.to", "Community of software developers."),
  ] },
  background: [
    "Technology and software development", "Digital marketing", "Entrepreneurship", "Digital product development", "Technical project coordination",
  ],
  backgroundNote:
    "Olatunde's professional focus combines technology, software development and digital marketing with entrepreneurship, digital product development and technical coordination. NeoForge Technologies and Lukado Team are separate business identities.",
  books: [
    {
      title: "Visionary Path", author: "Olatunde Lukman",
      description: "A book by Olatunde Lukman, available as an eBook in several Amazon regions.",
      links: [
        { region: "Germany", url: "https://www.amazon.de/-/en/Olatunde-Lukman-ebook/dp/B0CW1BHFS7" },
        { region: "United Kingdom", url: "https://www.amazon.co.uk/Visionary-Path-Olatunde-Lukman-ebook/dp/B0D62VYYQ6" },
        { region: "Australia", url: "https://www.amazon.com.au/Visionary-Path-Olatunde-Lukman-ebook/dp/B0D62VYYQ6" },
      ],
    },
  ],
  publications: [],
  projects: [],
  links: [
    { label: "LinkedIn", url: "https://www.linkedin.com/in/olatunde-lukman-34213121b/", note: "Professional profile", group: "professional", inSchema: true },
    { label: "IMDb", url: "https://www.imdb.com/name/nm16232043/", note: "IMDb listing", group: "professional", inSchema: true },
    { label: "Crunchbase", url: "https://www.crunchbase.com/person/olatunde-lukman", note: "Crunchbase person profile", group: "professional", inSchema: true },
    { label: "Instagram", url: "https://www.instagram.com/lukadoteam1/", note: "Lukado Team on Instagram", group: "social", inSchema: true },
    { label: "YouTube", url: "https://www.youtube.com/@Lukadoteam1/", note: "Lukado Team on YouTube", group: "social", inSchema: true },
    { label: "TikTok", url: "https://www.tiktok.com/@olatundelukman5565", note: "TikTok profile", group: "social", inSchema: true },
    { label: "SoundCloud", url: "https://soundcloud.com/olatunde-lukman", note: "SoundCloud profile", group: "social", inSchema: true },
    { label: "Personal blog", url: "https://olatundelukman6.blogspot.com/", note: "Personal blog", group: "publication", inSchema: true },
    { label: "WebHitList feature", url: "https://webhitlist.com/profiles/blogs/olatunde-lukman-the-multifaceted-visionary-behind-lukado-team-s?xg_source=activity#google_vignette", note: "Third-party article about Olatunde Lukman and Lukado Team", group: "media", inSchema: false },
  ],
  linksNote: "External sites open in a new tab. Third-party listings and media mentions are published by those sites, not by NeoForge Technologies.",
  photos: [
    { src: "/team/olatunde-lukman-portrait-red-jacket.jpg", alt: "Portrait of Olatunde Lukman (Lukado) in a red jacket with black lapels and a striped tie", caption: "Olatunde Lukman" },
    { src: "/team/olatunde-lukman-white-shirt-striped-tie.jpg", alt: "Olatunde Lukman (Lukado) standing in a white shirt and striped tie in front of a green banner", caption: "Olatunde Lukman, Lukado Team" },
  ],
  schemaEnabled: true,
  schemaKnowsAbout: ["Software development", "Web development", "Computer vision", "Artificial intelligence", "Digital marketing", "Digital product development", "Technical project coordination"],
};
