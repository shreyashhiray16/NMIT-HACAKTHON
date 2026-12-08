import type { PlacementDrive, StudentProfileInput } from "../types";

export const SAMPLE_STUDENT_PRESETS: Record<string, StudentProfileInput> = {
  sde_competitive: {
    id: "preset-aarav",
    name: "Aarav Sharma",
    email: "aarav.sharma@campus.edu",
    branch: "CSE",
    semester: 7,
    cgpa: 8.4,
    activeBacklogs: 0,
    targetRole: "sde",
    dsaLevel: 4,
    mockInterviewAvg: 78,
    resumeText: `Aarav Sharma | B.Tech CSE | CGPA: 8.4/10
GitHub: github.com/aarav-dev | LinkedIn: linkedin.com/in/aarav-sharma

SKILLS
Languages: Java, Python, SQL (PostgreSQL), C++
Core CS: Data Structures & Algorithms, OOP, DBMS, Operating Systems, Git
Backend & Tools: Spring Boot, REST API, Docker, JUnit

PROJECTS
1. Distributed Campus Queue & Slot Booking Engine (Java, PostgreSQL, Docker)
- Engineered a thread-safe slot reservation REST API handling 500+ concurrent requests with zero double-bookings.
- Reduced p95 query latency by 42% using composite B-Tree indexing and connection pooling.
- Added automated JUnit integration tests reaching 85% coverage.

2. Real-Time Code Plagiarism Detector (Python, Algorithms)
- Implemented rolling-hash tokenization across 2,000+ student submissions in under 1.8s.

EXPERIENCE
Software Engineering Intern, FinEdge Systems (May - Jul 2026)
- Built idempotent webhook handlers in Java and optimized SQL batch reconciliation jobs by 3x.`,
  },
  fullstack_developing: {
    id: "preset-diya",
    name: "Diya Nair",
    email: "diya.nair@campus.edu",
    branch: "ISE",
    semester: 7,
    cgpa: 7.5,
    activeBacklogs: 0,
    targetRole: "fullstack",
    dsaLevel: 3,
    mockInterviewAvg: null,
    resumeText: `Diya Nair | B.E. Information Science | CGPA: 7.5
Portfolio: diyanair.dev | GitHub: github.com/diyanair

SKILLS
JavaScript, HTML, CSS, Tailwind CSS, React, Node.js, MongoDB, Git, TypeScript, Docker

PROJECTS
1. Campus Club Event Hub (React, Node.js, MongoDB)
- Built responsive event discovery and RSVP portal used by 320+ students across 6 clubs.
- Implemented JWT authentication and role-based club admin dashboards.

2. Expense Split Mini-App (JavaScript, HTML, CSS)
- Created an interactive group expense splitter with local browser persistence.`,
  },
  data_intervention: {
    id: "preset-rohan",
    name: "Rohan Kulkarni",
    email: "rohan.k@campus.edu",
    branch: "ECE",
    semester: 7,
    cgpa: 6.4,
    activeBacklogs: 1,
    targetRole: "data_ml",
    dsaLevel: 2,
    mockInterviewAvg: null,
    resumeText: `Rohan Kulkarni | B.E. Electronics & Communication | CGPA: 6.4

EDUCATION
B.E. in ECE, 7th Semester

SKILLS
Python, Excel, SQL, Machine Learning

PROJECTS
1. House Price Notebook
- Loaded a CSV dataset in Python and plotted basic charts.`,
  },
};

export const SEED_COHORT_STUDENTS: StudentProfileInput[] = [
  SAMPLE_STUDENT_PRESETS.sde_competitive,
  SAMPLE_STUDENT_PRESETS.fullstack_developing,
  SAMPLE_STUDENT_PRESETS.data_intervention,
  {
    id: "stu-04",
    name: "Meera Iyer",
    branch: "CSE",
    semester: 7,
    cgpa: 9.1,
    activeBacklogs: 0,
    targetRole: "data_ml",
    dsaLevel: 4,
    mockInterviewAvg: 84,
    resumeText: `Meera Iyer | CSE | CGPA 9.1 | GitHub: github.com/meeraiyer
SKILLS: Python, SQL, Pandas, NumPy, Scikit-Learn, Statistics, Tableau, Git, FastAPI, Docker
PROJECTS:
- Student Dropout Early Warning Classifier: Trained XGBoost & Scikit-Learn pipeline on 12,000 records achieving 0.89 ROC-AUC; served predictions via FastAPI & Docker.
- Placement Funnel BI Dashboard: Built Tableau + PostgreSQL analytics cutting manual reporting time by 60%.`,
  },
  {
    id: "stu-05",
    name: "Kabir Verma",
    branch: "CSE",
    semester: 7,
    cgpa: 7.8,
    activeBacklogs: 0,
    targetRole: "cloud_devops",
    dsaLevel: 3,
    mockInterviewAvg: 75,
    resumeText: `Kabir Verma | CSE | CGPA 7.8
SKILLS: Linux, Bash, Docker, GitHub Actions, AWS, Git, Python, Computer Networks, Kubernetes
PROJECTS:
- Zero-Downtime Campus Wiki Deployment: Containerized app with multi-stage Docker builds, deployed to AWS EC2 via GitHub Actions CI/CD, reducing deploy time by 55%.`,
  },
  {
    id: "stu-06",
    name: "Ananya Rao",
    branch: "AI&DS",
    semester: 7,
    cgpa: 8.2,
    activeBacklogs: 0,
    targetRole: "data_ml",
    dsaLevel: 3,
    mockInterviewAvg: 72,
    resumeText: `Ananya Rao | AI & Data Science | CGPA 8.2
SKILLS: Python, SQL, Pandas, NumPy, Scikit-Learn, PyTorch, LangChain, RAG, Git
PROJECTS:
- Campus Syllabus RAG Assistant: Built embedding search & citation pipeline over 400 PDFs improving retrieval precision by 28%.
- Demand Forecasting Model: Engineered time-series features in Pandas.`,
  },
  {
    id: "stu-07",
    name: "Vikram Joshi",
    branch: "ISE",
    semester: 7,
    cgpa: 7.1,
    activeBacklogs: 0,
    targetRole: "sde",
    dsaLevel: 3,
    mockInterviewAvg: 68,
    resumeText: `Vikram Joshi | ISE | CGPA 7.1
SKILLS: Java, Data Structures, Algorithms, OOP, SQL, Git, HTML, CSS
PROJECTS:
- Library Inventory CLI: Implemented BST & hash indexing in Java handling 5,000 book records.`,
  },
  {
    id: "stu-08",
    name: "Sneha Patil",
    branch: "CSE",
    semester: 7,
    cgpa: 8.6,
    activeBacklogs: 0,
    targetRole: "fullstack",
    dsaLevel: 4,
    mockInterviewAvg: 82,
    resumeText: `Sneha Patil | CSE | CGPA 8.6 | github.com/snehapatil
SKILLS: JavaScript, TypeScript, React, Next.js, Node.js, PostgreSQL, REST API, Git, Vitest, Docker, Redis
PROJECTS:
- Peer Mentorship Marketplace (Next.js, TypeScript, PostgreSQL, Redis): Shipped SSR booking platform with 99.9% uptime, automated Vitest suite (88% coverage), and Redis rate limiting.
- Internship at CloudNest: Built TypeScript REST API endpoints reducing payload size by 35%.`,
  },
  {
    id: "stu-09",
    name: "Aditya Menon",
    branch: "ECE",
    semester: 7,
    cgpa: 7.4,
    activeBacklogs: 0,
    targetRole: "product_analyst",
    dsaLevel: 2,
    mockInterviewAvg: 71,
    resumeText: `Aditya Menon | ECE | CGPA 7.4
SKILLS: SQL, Excel, Power BI, Statistics, Python, Product Analytics, Funnel Analysis
PROJECTS:
- Hostel Mess Waste Reduction Study: Analyzed 90-day consumption logs in SQL & Power BI, identifying 18% peak over-prep savings.`,
  },
  {
    id: "stu-10",
    name: "Priya Deshmukh",
    branch: "ISE",
    semester: 7,
    cgpa: 6.9,
    activeBacklogs: 0,
    targetRole: "fullstack",
    dsaLevel: 2,
    mockInterviewAvg: 64,
    resumeText: `Priya Deshmukh | ISE | CGPA 6.9
SKILLS: HTML, CSS, JavaScript, React, Git, Node.js
PROJECTS:
- Weather & Transit Widget: Built React UI consuming public REST APIs.`,
  },
  {
    id: "stu-11",
    name: "Siddharth Hegde",
    branch: "CSE",
    semester: 7,
    cgpa: 7.7,
    activeBacklogs: 0,
    targetRole: "sde",
    dsaLevel: 4,
    mockInterviewAvg: 74,
    resumeText: `Siddharth Hegde | CSE | CGPA 7.7
SKILLS: C++, Data Structures, Algorithms, OOP, Operating Systems, DBMS, Computer Networks, Git
PROJECTS:
- Multithreaded HTTP Server in C++: Built thread-pool request dispatcher serving 1,200 req/s locally.`,
  },
  {
    id: "stu-12",
    name: "Neha Gupta",
    branch: "AI&DS",
    semester: 7,
    cgpa: 7.9,
    activeBacklogs: 0,
    targetRole: "product_analyst",
    dsaLevel: 3,
    mockInterviewAvg: 77,
    resumeText: `Neha Gupta | AI&DS | CGPA 7.9
SKILLS: SQL, Statistics, A/B Testing, Tableau, Excel, Python, Pandas, Cohort Analysis, Git
PROJECTS:
- EdTech Funnel & Retention Analysis: Queried 250k clickstream rows in PostgreSQL, designed A/B onboarding experiment lifting day-7 retention by 11%.`,
  },
  {
    id: "stu-13",
    name: "Karan Malhotra",
    branch: "CSE",
    semester: 7,
    cgpa: 6.2,
    activeBacklogs: 2,
    targetRole: "sde",
    dsaLevel: 2,
    mockInterviewAvg: 50,
    resumeText: `Karan Malhotra | CSE | CGPA 6.2
SKILLS: Python, Java, HTML, CSS
PROJECTS:
- Simple Calculator App in Java.`,
  },
  {
    id: "stu-14",
    name: "Ishita Bose",
    branch: "ISE",
    semester: 7,
    cgpa: 8.0,
    activeBacklogs: 0,
    targetRole: "cloud_devops",
    dsaLevel: 3,
    mockInterviewAvg: 70,
    resumeText: `Ishita Bose | ISE | CGPA 8.0
SKILLS: Linux, Docker, Git, GitHub Actions, Computer Networks, Python, Terraform
PROJECTS:
- Automated Lab Environment Provisioner: Wrote Terraform + Docker scripts spinning up reproducible student sandboxes in 45s.`,
  },
  {
    id: "stu-15",
    name: "Devansh Jain",
    branch: "CSE",
    semester: 7,
    cgpa: 7.3,
    activeBacklogs: 0,
    targetRole: "data_ml",
    dsaLevel: 3,
    mockInterviewAvg: 65,
    resumeText: `Devansh Jain | CSE | CGPA 7.3
SKILLS: Python, Pandas, NumPy, Machine Learning, Git, Matplotlib
PROJECTS:
- Credit Risk Notebook: Trained logistic regression and random forest models achieving 81% accuracy on 5,000 rows.`,
  },
  {
    id: "stu-16",
    name: "Tanvi Reddy",
    branch: "ECE",
    semester: 7,
    cgpa: 8.5,
    activeBacklogs: 0,
    targetRole: "sde",
    dsaLevel: 3,
    mockInterviewAvg: 73,
    resumeText: `Tanvi Reddy | ECE | CGPA 8.5
SKILLS: C++, Python, Data Structures, Algorithms, OOP, SQL, Git, Operating Systems
PROJECTS:
- Smart Energy Telemetry Logger: Built Python + SQLite ingestion service reducing sensor packet loss by 25%.`,
  },
];

export const SEED_PLACEMENT_DRIVES: PlacementDrive[] = [
  {
    id: "drive-01",
    companyName: "NovaScale Systems",
    roleTitle: "Associate Software Engineer (SDE)",
    roleId: "sde",
    packageLpa: 12.5,
    minCgpa: 7.5,
    maxBacklogs: 0,
    minReadiness: 72,
    allowedBranches: ["CSE", "ISE", "AI&DS", "ECE"],
    driveDate: "2026-12-18",
    location: "Bengaluru",
  },
  {
    id: "drive-02",
    companyName: "PixelCraft Cloud",
    roleTitle: "Full-Stack Product Engineer",
    roleId: "fullstack",
    packageLpa: 10.0,
    minCgpa: 7.0,
    maxBacklogs: 0,
    minReadiness: 68,
    allowedBranches: ["CSE", "ISE", "AI&DS"],
    driveDate: "2026-12-22",
    location: "Bengaluru / Hybrid",
  },
  {
    id: "drive-03",
    companyName: "QuantMesh AI",
    roleTitle: "Junior Data & ML Engineer",
    roleId: "data_ml",
    packageLpa: 14.0,
    minCgpa: 7.5,
    maxBacklogs: 0,
    minReadiness: 70,
    allowedBranches: ["CSE", "ISE", "AI&DS"],
    driveDate: "2027-01-06",
    location: "Hyderabad",
  },
  {
    id: "drive-04",
    companyName: "InfraGrid Technologies",
    roleTitle: "Cloud Reliability Associate",
    roleId: "cloud_devops",
    packageLpa: 9.5,
    minCgpa: 6.8,
    maxBacklogs: 0,
    minReadiness: 65,
    allowedBranches: ["CSE", "ISE", "ECE", "AI&DS"],
    driveDate: "2027-01-11",
    location: "Pune",
  },
  {
    id: "drive-05",
    companyName: "FinPulse Analytics",
    roleTitle: "Business & Product Analyst",
    roleId: "product_analyst",
    packageLpa: 8.5,
    minCgpa: 6.5,
    maxBacklogs: 1,
    minReadiness: 64,
    allowedBranches: ["CSE", "ISE", "ECE", "AI&DS"],
    driveDate: "2027-01-16",
    location: "Bengaluru",
  },
];
