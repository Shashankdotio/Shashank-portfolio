// Portfolio content. The 3D world never reads from here: edit freely.
export const profile = {
  name: "Shashank Kamble",
  tagline: "Building intelligent systems. Exploring what’s possible.",
  motto: "Making computers think a little harder than I do at 2am.",
  intro: [
    "A lot of my time goes into data, machine learning, and trying to figure out why my code worked yesterday but not today.",
    "I enjoy solving problems, especially the kind where there’s no clear answer from the start.",
    "Outside of tech, I’m usually doing something creative like editing videos, designing, or obsessing over visuals for way too long.",
  ],
};

// The little wooden sign in the corner.
export const credits = {
  entries: [
    { role: "Music", name: "C418", detail: "Subwoofer Lullaby" },
    { role: "Minecraft sounds", name: "Mojang", detail: "Chest opening/closing and UI click sounds" },
    { role: "Concept & development", name: "Shashank Kamble", detail: "Portfolio concept, world design, and development" },
  ],
  notice: "An independent fan-made portfolio. Not affiliated with Mojang or Microsoft.",
};

export const resume = {
  href: "/shashank%20kamble%20resume.pdf",
  fileName: "Shashank Kamble Resume.pdf",
};

// The Recruiter View. Everything else it shows (resume, experience, projects,
// skills, contact) is read from the lists below, so there is one copy of each.
export const recruiterData = {
  headline: "M.S. Information Technology & Analytics graduate from Rutgers Business School, with an AI concentration.",
  gpa: "3.76/4.00",
  summary:
    "I'm looking for my first full-time role in the U.S. where I can put my skills to use, take on new challenges, and grow with the team. I'm eager to contribute, learn from others, and be part of a company where I can make a lasting impact.",
  availability: [
    { label: "Looking for", value: "Full-time roles in AI/ML, Generative AI, Software Engineering and Data Analytics" },
    { label: "Work authorization", value: "No sponsorship required. OPT until January 2028, then STEM OPT for 2 years" },
    { label: "Location", value: "Open to relocation anywhere in the United States" },
    { label: "Work style", value: "Onsite, hybrid or remote" },
  ],
};

export const skillsData = [
  {
    title: "Programming Languages",
    items: [
      "Python",
      "SQL",
      "TypeScript",
      "JavaScript",
      "R",
      "C",
    ],
  },
  {
    title: "Machine Learning",
    items: [
      "scikit-learn",
      "XGBoost",
      "LightGBM",
      "TensorFlow/Keras",
      "PyTorch",
      "Regression",
      "Classification",
      "Clustering",
      "Feature Engineering",
      "PCA",
      "Transfer Learning",
      "Model Evaluation",
      "OpenCV",
      "MediaPipe",
    ],
  },
  {
    title: "Generative AI & NLP",
    items: [
      "Large Language Models (LLMs)",
      "Retrieval-Augmented Generation (RAG)",
      "LLM Fine-Tuning (LoRA/PEFT)",
      "Hugging Face Transformers",
      "Sentence Transformers",
      "FAISS",
      "BM25",
      "SPLADE",
      "AI Agents",
      "LLM APIs",
      "LLM Evaluation",
    ],
  },
  {
    title: "Data Analytics & BI",
    items: [
      "pandas",
      "NumPy",
      "Exploratory Data Analysis (EDA)",
      "Statistical Analysis",
      "ETL Pipelines",
      "Data Quality Validation",
      "Data Visualization",
      "Tableau",
      "Power BI",
      "DAX",
      "Excel",
      "Plotly",
      "Matplotlib",
      "Seaborn",
      "Streamlit",
      "KPI Reporting",
    ],
  },
  {
    title: "Software Development",
    items: [
      "FastAPI",
      "Flask",
      "REST APIs",
      "React",
      "Next.js",
      "Tailwind CSS",
      "pytest",
      "Playwright",
    ],
  },
  {
    title: "Databases, Cloud & DevOps",
    items: [
      "PostgreSQL",
      "DuckDB",
      "SQLite",
      "Redis",
      "AWS",
      "Docker",
      "Git",
      "GitHub Actions (CI/CD)",
      "Vercel",
      "Claude Code",
      "Cursor",
      "GitHub Copilot",
    ],
  },
];

export const educationData = [
  {
    title: "Master's - Information Technology & Analytics",
    school: "Rutgers University, New Jersey",
    focus: "Concentration: Artificial Intelligence",
    period: "CGPA: 3.76 / 4 · 2025 – 2026",
    link: "https://www.business.rutgers.edu/masters-information-technology-analytics",
    image: "/optimized/education/rutgers.webp",
    memory: "Coming to Rutgers was a big shift for me. New country, new people, and a completely different environment. It felt overwhelming at first, but also exciting in a way I hadn’t experienced before. Being around people from so many different backgrounds and working on new kinds of problems pushed me out of my comfort zone. At the same time, I’ve been getting deeper into data and machine learning, building things, experimenting, and slowly figuring out how everything fits together.",
  },
  {
    title: "B.E. - Computer Science",
    school: "St. Francis Institute of Technology, Mumbai University",
    focus: "Honors in Cyber Security",
    period: "CGPA: 8.57 / 10 · 2021 – 2025",
    link: "https://www.sfit.ac.in/",
    image: "/optimized/education/sfit.webp",
    memory: "These years were full of late nights, group projects, and a lot of trial and error. I started building real things, exploring data, and getting genuinely interested in how systems learn and make decisions. This is where my interest in machine learning and analytics really began to take shape.",
  },
  {
    title: "High School",
    school: "Don Bosco High School, Mumbai",
    focus: null,
    period: "Percentage: 86.20% · 2014 - 2019",
    link: "https://donboscoborivli.org",
    image: "/optimized/education/donbosco.webp",
    memory: "High school was where it all began. Uniforms, early mornings, and figuring out life one exam at a time. Somewhere between math classes and Football sessions, I realized I enjoyed solving problems more than memorizing answers.",
  },
];

export const experienceData = {
  latest: {
    title: "Research Assistant",
    org: "Rutgers University · Department of Statistics",
    period: "Fall 2026 – Present",
    logo: "/optimized/logos/rutgers.svg",
    items: [
      "Contributing to a bird Field Metabolic Rate (FMR) research database through scientific literature screening and structured data extraction.",
      "Reviewed 34 studies and validated 2,652+ records across 23 columns, establishing data quality and consistency checks.",
      "Developed an agentic AI workflow for literature screening and variable extraction.",
    ],
  },
  featured: {
    title: "Research & Programming Intern",
    org: "All India Radio (AIR) · Government of India",
    period: "Summer 2023",
    logo: "/optimized/logos/air.webp",
    items: [
      "Automated weekly broadcast and audience data processing using Python, SQL, and cron jobs.",
      "Cleaned and organized datasets with Pandas and NumPy, reducing reporting preparation time by ~20%.",
    ],
  },
  current: {
    title: "Business Analytics Intern",
    org: "Moxie Salon & Beauty Bar · Academic Client Engagement, Rutgers Business School Analytics Practicum",
    period: "Fall 2026",
    logo: "/optimized/logos/moxie.webp",
    items: [
      "Analyzed sales, labor costs, and workforce utilization across 3 locations and 45+ employees.",
      "Identified labor cost overruns and developed scheduling recommendations projected to reduce overstaffing by 15%.",
    ],
  },
  secondary: [
    {
      title: "Data Analysis Intern",
      org: "CodSoft",
      period: "Project-based internship",
      items: [
        "Built dashboards and visual reports to analyze trends across structured datasets using Python and BI tools.",
        "Performed data cleaning, preprocessing, and exploratory analysis to improve reporting accuracy.",
        "Worked with KPI-based reports and data visualizations to support decision-making and trend analysis.",
      ],
    },
    {
      title: "Project-Based Experience",
      org: "Tata Group · Forage Virtual Internship",
      period: "GenAI-Powered Data Analytics Job Simulation",
      items: [
        "Worked on data analysis and problem framing using simulated business scenarios.",
        "Applied analytical thinking and GenAI tools to generate insights and recommendations.",
      ],
    },
  ],
};

// `icon` names a sprite in lib/sprites.js. Cards open their first link: the live
// demo if there is one, otherwise the repository.
export const projectsData = {
  selected: [
    {
      title: "TwoAnswers",
      icon: "answers",
      desc: "Checks whether a SQL query’s results follow the business rules you meant. It works out a second, independent answer from the original tables and shows exactly where the two disagree.",
      tech: ["Python", "FastAPI", "DuckDB", "SQLGlot", "Next.js", "TypeScript"],
      skills: ["SQL verification", "Data profiling", "LLM integration"],
      demo: "https://two-answers.vercel.app",
      link: "https://github.com/Shashankdotio/two-answers",
    },
    {
      title: "Wrist-Wise",
      icon: "watch",
      desc: "A health analytics project built around Apple Watch and Apple Health data, looking at activity patterns to suggest when to rest or push harder.",
      tech: ["Python", "Flask", "PostgreSQL", "Chart.js", "Docker"],
      skills: ["Health data analytics", "Data visualization", "Full-stack development"],
      link: "https://github.com/Shashankdotio/Wrist-Wise",
    },
    {
      title: "Machine Minds - LLM Therapist Evaluation",
      icon: "robot",
      desc: "Evaluates how LLaMA, Falcon, GPT-2, StableLM and Gemini respond as therapists, on a dataset built around 13 psychotherapy techniques. Responses are judged on semantic similarity, sentiment and human feedback.",
      tech: ["Python", "HuggingFace", "SBERT", "VADER"],
      skills: ["LLM fine-tuning", "Model evaluation", "NLP"],
      link: "https://github.com/Shashankdotio/llm-therapist-evaluation-",
      publication:
        "https://drive.google.com/file/d/1nwxOSUN3Z3dAHrnFL85cLd08_jNLkcqB/view",
    },
    {
      title: "Package Health Radar",
      icon: "crate",
      desc: "Spots Python dependencies whose maintenance may be fading. It turns PyPI and GitHub activity into a transparent 0–100 risk score, with a source behind every signal.",
      tech: ["Python", "FastAPI", "React", "TypeScript", "MCP"],
      skills: ["API integration", "Heuristic scoring", "AI agents"],
      demo: "https://package-health-radar.vercel.app",
      link: "https://github.com/Shashankdotio/package-health-radar",
    },
    {
      title: "AI Job Market Intelligence Platform",
      icon: "chart",
      desc: "Collects job postings from company job boards and turns them into insights on in-demand skills, roles and locations. A layered data pipeline with quality checks feeds an interactive dashboard.",
      tech: ["Python", "Pandas", "Streamlit", "Plotly", "Requests"],
      skills: ["ETL pipelines", "Data quality", "Analytics dashboards"],
      link: "https://github.com/Shashankdotio/ai-job-market-intelligence",
    },
    {
      title: "FactCheckr",
      icon: "search",
      desc: "Checks whether an English news article looks fake or real. Four machine learning models each give a probability, shown side by side with their average in a simple web app.",
      tech: ["Python", "scikit-learn", "TF-IDF", "Streamlit", "Matplotlib"],
      skills: ["Text classification", "Model comparison", "NLP"],
      link: "https://github.com/Shashankdotio/FactCheckr",
    },
  ],
  small: [
    {
      title: "Cool ID Cards",
      icon: "idCard",
      desc: "A playful little tool for creating your own custom ID card.",
      tech: ["TypeScript", "React", "Vite"],
      demo: "https://cool-id-cards.vercel.app",
      link: "https://github.com/Shashankdotio/cool-id-cards",
    },
    {
      title: "Job Tally",
      icon: "tally",
      desc: "A tiny macOS menu bar app that counts the job applications I send each day.",
      tech: ["Swift", "SwiftUI", "AppKit"],
      link: "https://github.com/Shashankdotio/Job-Tally",
    },
    {
      title: "FitRep Tracker",
      icon: "dumbbell",
      desc: "Counts bicep curls live from a webcam. It tracks the shoulder, elbow and wrist, then uses the elbow angle to detect each completed rep and show it on screen.",
      tech: ["Python", "OpenCV", "MediaPipe", "NumPy"],
      skills: ["Pose estimation", "Real-time video", "Computer vision"],
      link: "https://github.com/Shashankdotio/FitRepTracker",
    },
  ],
  more: [
    {
      title: "VeriNews",
      icon: "newspaper",
      desc: "NLP-based system for detecting misinformation in Hindi news articles.",
      link: "https://github.com/Shashankdotio/VeriNews--Hindi-fake-news-detector",
      tech: ["Python", "DistilBERT", "Streamlit"],
    },
    {
      title: "Eye Disease Classification",
      icon: "eye",
      desc: "Medical imaging project using deep learning embeddings to classify eye conditions.",
      link: "https://github.com/Shashankdotio/Eye-Disease-Classification-AML",
      tech: ["Python", "MobileNetV2", "PCA", "SVM", "XGBoost"],
    },
  ],
};

export const certificationsData = [
  {
    title: "Google Data Analytics",
    provider: "Google Career Certificates",
    description: "Comprehensive data analytics professional certificate covering data collection, processing, and visualization.",
    skills: ["Data Analysis", "Spreadsheets", "SQL", "Tableau", "Data Visualization", "Statistics"],
    image: "/optimized/certifications/google-data-analytics.webp",
    thumb: "/optimized/certifications/google-data-analytics-thumb.webp",
  },
  {
    title: "AWS Cloud Practitioner",
    provider: "Amazon Web Services",
    description: "Foundational certification demonstrating cloud literacy and understanding of AWS services.",
    skills: ["Cloud Computing", "AWS Services", "Cloud Security", "Pricing Models", "Architecture"],
    image: "/optimized/certifications/aws-cloud-practitioner.webp",
    thumb: "/optimized/certifications/aws-cloud-practitioner-thumb.webp",
  },
  {
    title: "Microsoft Learn Student Ambassador",
    provider: "Microsoft",
    description: "Recognition for advocacy and expertise in Microsoft technologies and cloud services.",
    skills: ["Azure", "ML Basics", "Computer Vision", "AI Concepts", "Cloud Fundamentals"],
    image: "/optimized/certifications/microsoft-learn-student-ambassador.webp",
    thumb: "/optimized/certifications/microsoft-learn-student-ambassador-thumb.webp",
  },
  {
    title: "Machine Learning",
    provider: "University of London",
    description: "Advanced machine learning specialization covering supervised and unsupervised learning methods.",
    skills: ["Supervised Learning", "Unsupervised Learning", "Neural Networks", "Model Evaluation", "Python"],
    image: "/optimized/certifications/machine-learning-univ-of-london.webp",
    thumb: "/optimized/certifications/machine-learning-univ-of-london-thumb.webp",
  },
  {
    title: "Python Data Science",
    provider: "University of Michigan",
    description: "Applied data science with Python, covering analysis, visualization, and real-world applications.",
    skills: ["Python", "Pandas", "NumPy", "Data Analysis", "Visualization", "Statistics"],
    image: "/optimized/certifications/python-ds-univ-of-michigan.webp",
    thumb: "/optimized/certifications/python-ds-univ-of-michigan-thumb.webp",
  },
  {
    title: "Oracle Cloud AI Foundations",
    provider: "Oracle University",
    description: "Foundation-level certification in AI and Oracle Cloud Infrastructure services.",
    skills: ["AI Concepts", "Cloud Infrastructure", "Oracle OCI", "Machine Learning", "Data Processing"],
    image: "/optimized/certifications/oracle-cloud-ai-foundations-associate.webp",
    thumb: "/optimized/certifications/oracle-cloud-ai-foundations-associate-thumb.webp",
  },
  {
    title: "Intro to Tableau",
    provider: "Simplilearn",
    description: "Foundational course in data visualization and business intelligence using Tableau.",
    skills: ["Tableau", "Data Visualization", "Dashboards", "Business Intelligence", "Analytics"],
    image: "/optimized/certifications/intro-to-tableau-simplilearn.webp",
    thumb: "/optimized/certifications/intro-to-tableau-simplilearn-thumb.webp",
  },
  {
    title: "Power BI",
    provider: "Simplilearn",
    description: "Business intelligence and data visualization using Microsoft Power BI platform.",
    skills: ["Power BI", "DAX", "Data Modeling", "Dashboards", "Reporting"],
    image: "/optimized/certifications/power-bi-simplilearn.webp",
    thumb: "/optimized/certifications/power-bi-simplilearn-thumb.webp",
  },
  {
    title: "GenAI Data Analytics",
    provider: "Tata Group · Forage",
    description: "Job simulation involving AI-powered analytics and data-driven decision making.",
    skills: ["GenAI", "Data Analytics", "Problem Solving", "Business Insights", "AI Tools"],
    image: "/optimized/certifications/genai-data-analytics-tata-forage.webp",
    thumb: "/optimized/certifications/genai-data-analytics-tata-forage-thumb.webp",
  },
  {
    title: "Business Analysis",
    provider: "LinkedIn Learning",
    description: "Professional certification in business analysis, requirements gathering, and stakeholder management.",
    skills: ["Business Analysis", "Requirements", "Stakeholder Management", "Process Improvement"],
    image: "/optimized/certifications/business-analysis-linkedin-learning.webp",
    thumb: "/optimized/certifications/business-analysis-linkedin-learning-thumb.webp",
  },
  {
    title: "Google UX Foundations",
    provider: "Google Career Certificates",
    description: "Introduction to user experience design principles and best practices.",
    skills: ["UX Design", "User Research", "Wireframing", "Prototyping", "Design Thinking"],
    image: "/optimized/certifications/google-ux-foundations.webp",
    thumb: "/optimized/certifications/google-ux-foundations-thumb.webp",
  },
];

export const contactData = {
  message:
    "If something here resonated with you, whether it’s a project, an idea, or an opportunity, I’d love to hear from you.",
  links: [
    {
      label: "Email",
      value: "shashankvsdb@gmail.com",
      href: "mailto:shashankvsdb@gmail.com",
    },
    {
      label: "Resume",
      value: "Download PDF",
      href: "/shashank%20kamble%20resume.pdf",
    },
    {
      label: "LinkedIn",
      value: "Professional background",
      href: "https://www.linkedin.com/in/shashankkamble97",
    },
    {
      label: "GitHub",
      value: "Projects & code",
      href: "https://github.com/Shashankdotio",
    },
    {
      label: "Instagram",
      value: "@shashaaannk",
      href: "https://www.instagram.com/shashaaannk",
    },
  ],
};
