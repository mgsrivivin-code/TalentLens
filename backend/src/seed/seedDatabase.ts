import "dotenv/config";
import mongoose from "mongoose";
import { Skill } from "../models/Skill.js";
import { Job } from "../models/Job.js";

const skills = [
  // Programming
  { name: "C", category: "Programming", domains: ["CSE", "ECE", "EEE", "Embedded"] },
  { name: "C++", category: "Programming", domains: ["CSE", "ECE", "EEE", "Embedded"] },
  { name: "Java", category: "Programming", domains: ["CSE", "IT", "Backend"] },
  { name: "Python", category: "Programming", domains: ["CSE", "AI", "ML", "Data Science"] },
  { name: "JavaScript", category: "Programming", domains: ["CSE", "IT", "Web"] },
  { name: "TypeScript", category: "Programming", domains: ["CSE", "IT", "Web"] },
  { name: "SQL", category: "Database", domains: ["CSE", "IT", "Data"] },

  // Frontend
  { name: "HTML", category: "Frontend", domains: ["CSE", "IT", "Web"] },
  { name: "CSS", category: "Frontend", domains: ["CSE", "IT", "Web"] },
  { name: "React", category: "Frontend", domains: ["CSE", "IT", "Web"] },
  { name: "Angular", category: "Frontend", domains: ["CSE", "IT", "Web"] },
  { name: "Vue.js", category: "Frontend", domains: ["CSE", "IT", "Web"] },

  // Backend
  { name: "Node.js", category: "Backend", domains: ["CSE", "IT", "Web"] },
  { name: "Express.js", category: "Backend", domains: ["CSE", "IT", "Web"] },
  { name: "Spring Boot", category: "Backend", domains: ["CSE", "Java"] },
  { name: "REST API", category: "Backend", domains: ["CSE", "IT"] },

  // Databases
  { name: "MongoDB", category: "Database", domains: ["CSE", "IT", "Backend"] },
  { name: "PostgreSQL", category: "Database", domains: ["CSE", "IT", "Backend"] },
  { name: "MySQL", category: "Database", domains: ["CSE", "IT", "Backend"] },
  { name: "Redis", category: "Database", domains: ["CSE", "IT", "Backend"] },

  // AI / ML
  { name: "Machine Learning", category: "AI/ML", domains: ["CSE", "AI", "Data Science"] },
  { name: "Deep Learning", category: "AI/ML", domains: ["CSE", "AI", "Data Science"] },
  { name: "Natural Language Processing", category: "AI/ML", domains: ["CSE", "AI"] },
  { name: "Generative AI", category: "AI/ML", domains: ["CSE", "AI"] },
  { name: "TensorFlow", category: "AI/ML", domains: ["AI", "ML"] },
  { name: "PyTorch", category: "AI/ML", domains: ["AI", "ML"] },
  { name: "Scikit-learn", category: "AI/ML", domains: ["AI", "ML", "Data Science"] },

  // Data
  { name: "Pandas", category: "Data Science", domains: ["Data Science", "AI"] },
  { name: "NumPy", category: "Data Science", domains: ["Data Science", "AI"] },
  { name: "Matplotlib", category: "Data Science", domains: ["Data Science"] },
  { name: "Power BI", category: "Analytics", domains: ["Data", "MBA", "Business"] },
  { name: "Tableau", category: "Analytics", domains: ["Data", "MBA", "Business"] },
  { name: "Excel", category: "Analytics", domains: ["MBA", "Finance", "Business"] },

  // Cloud / DevOps
  { name: "AWS", category: "Cloud", domains: ["CSE", "IT", "Cloud"] },
  { name: "Microsoft Azure", category: "Cloud", domains: ["CSE", "IT", "Cloud"] },
  { name: "Google Cloud", category: "Cloud", domains: ["CSE", "IT", "Cloud"] },
  { name: "Docker", category: "DevOps", domains: ["CSE", "IT", "Cloud"] },
  { name: "Kubernetes", category: "DevOps", domains: ["CSE", "IT", "Cloud"] },
  { name: "Git", category: "Development Tools", domains: ["CSE", "IT", "All Engineering"] },
  { name: "GitHub", category: "Development Tools", domains: ["CSE", "IT", "All Engineering"] },
  { name: "Linux", category: "Operating Systems", domains: ["CSE", "IT", "Embedded"] },

  // Cybersecurity
  { name: "Cybersecurity", category: "Security", domains: ["CSE", "IT"] },
  { name: "Network Security", category: "Security", domains: ["CSE", "IT"] },
  { name: "Ethical Hacking", category: "Security", domains: ["CSE", "IT"] },
  { name: "Computer Networks", category: "Networking", domains: ["CSE", "IT", "ECE"] },

  // ECE
  { name: "Embedded Systems", category: "Electronics", domains: ["ECE", "EEE", "Embedded"] },
  { name: "Microcontrollers", category: "Electronics", domains: ["ECE", "EEE", "Embedded"] },
  { name: "Arduino", category: "Electronics", domains: ["ECE", "EEE", "Embedded"] },
  { name: "Raspberry Pi", category: "Electronics", domains: ["ECE", "Embedded"] },
  { name: "ARM", category: "Electronics", domains: ["ECE", "Embedded"] },
  { name: "UART", category: "Communication Protocols", domains: ["ECE", "Embedded"] },
  { name: "SPI", category: "Communication Protocols", domains: ["ECE", "Embedded"] },
  { name: "I2C", category: "Communication Protocols", domains: ["ECE", "Embedded"] },
  { name: "MATLAB", category: "Engineering Software", domains: ["ECE", "EEE"] },
  { name: "Simulink", category: "Engineering Software", domains: ["ECE", "EEE"] },

  // VLSI
  { name: "VLSI", category: "Electronics", domains: ["ECE", "VLSI"] },
  { name: "Verilog", category: "HDL", domains: ["ECE", "VLSI"] },
  { name: "SystemVerilog", category: "HDL", domains: ["ECE", "VLSI"] },
  { name: "VHDL", category: "HDL", domains: ["ECE", "VLSI"] },
  { name: "Digital Electronics", category: "Electronics", domains: ["ECE", "VLSI"] },
  { name: "Analog Electronics", category: "Electronics", domains: ["ECE", "VLSI"] },
  { name: "FPGA", category: "Electronics", domains: ["ECE", "VLSI"] },

  // EEE
  { name: "Electrical Machines", category: "Electrical", domains: ["EEE"] },
  { name: "Power Systems", category: "Electrical", domains: ["EEE"] },
  { name: "Power Electronics", category: "Electrical", domains: ["EEE", "Electronics"] },
  { name: "PLC", category: "Automation", domains: ["EEE", "Industrial"] },
  { name: "SCADA", category: "Automation", domains: ["EEE", "Industrial"] },
  { name: "AutoCAD Electrical", category: "Engineering Software", domains: ["EEE"] },

  // Mechanical
  { name: "AutoCAD", category: "Mechanical Design", domains: ["Mechanical", "Civil"] },
  { name: "SolidWorks", category: "Mechanical Design", domains: ["Mechanical"] },
  { name: "CATIA", category: "Mechanical Design", domains: ["Mechanical"] },
  { name: "Creo", category: "Mechanical Design", domains: ["Mechanical"] },
  { name: "ANSYS", category: "Simulation", domains: ["Mechanical", "Civil"] },
  { name: "Thermodynamics", category: "Mechanical Engineering", domains: ["Mechanical"] },
  { name: "Fluid Mechanics", category: "Mechanical Engineering", domains: ["Mechanical", "Civil"] },
  { name: "Manufacturing", category: "Mechanical Engineering", domains: ["Mechanical"] },
  { name: "GD&T", category: "Mechanical Design", domains: ["Mechanical"] },

  // Civil
  { name: "Civil 3D", category: "Civil Engineering", domains: ["Civil"] },
  { name: "Revit", category: "Civil Engineering", domains: ["Civil", "Architecture"] },
  { name: "STAAD Pro", category: "Structural Engineering", domains: ["Civil"] },
  { name: "Structural Analysis", category: "Civil Engineering", domains: ["Civil"] },
  { name: "Surveying", category: "Civil Engineering", domains: ["Civil"] },
  { name: "Construction Management", category: "Civil Engineering", domains: ["Civil"] },

  // MBA / Business
  { name: "Business Analysis", category: "Business", domains: ["MBA", "Business"] },
  { name: "Business Strategy", category: "Business", domains: ["MBA", "Management"] },
  { name: "Project Management", category: "Management", domains: ["MBA", "Management", "Engineering"] },
  { name: "Marketing", category: "Business", domains: ["MBA", "Marketing"] },
  { name: "Digital Marketing", category: "Marketing", domains: ["MBA", "Marketing"] },
  { name: "SEO", category: "Marketing", domains: ["Marketing"] },
  { name: "Sales", category: "Business", domains: ["MBA", "Sales"] },
  { name: "Human Resources", category: "HR", domains: ["MBA", "HR"] },
  { name: "Recruitment", category: "HR", domains: ["MBA", "HR"] },
  { name: "Financial Analysis", category: "Finance", domains: ["MBA", "Finance"] },
  { name: "Accounting", category: "Finance", domains: ["MBA", "Finance"] },
  { name: "Operations Management", category: "Operations", domains: ["MBA", "Operations"] },
];

const jobs = [
  {
    title: "Software Engineer",
    domain: "CSE/IT",
    description:
      "Develop, test, maintain and improve software applications and backend services.",
    education: ["B.Tech", "B.E.", "M.Tech", "MCA", "B.Sc Computer Science"],
    experience: ["0-2 years"],
    requiredSkills: ["Java", "Python", "SQL", "Git"],
    preferredSkills: ["JavaScript", "Node.js", "MongoDB", "REST API"],
    responsibilities: [
      "Develop software applications",
      "Write clean and maintainable code",
      "Debug and test applications",
      "Work with development teams",
    ],
  },

  {
    title: "Frontend Developer",
    domain: "CSE/IT",
    description:
      "Build responsive and interactive web applications using modern frontend technologies.",
    education: ["B.Tech", "B.E.", "MCA", "B.Sc Computer Science"],
    experience: ["0-2 years"],
    requiredSkills: ["HTML", "CSS", "JavaScript", "React"],
    preferredSkills: ["TypeScript", "Git", "REST API"],
    responsibilities: [
      "Build responsive interfaces",
      "Develop reusable components",
      "Integrate APIs",
      "Optimize frontend performance",
    ],
  },

  {
    title: "Backend Developer",
    domain: "CSE/IT",
    description:
      "Develop scalable APIs, backend services and database integrations.",
    education: ["B.Tech", "B.E.", "MCA", "M.Tech"],
    experience: ["0-3 years"],
    requiredSkills: ["Node.js", "Express.js", "REST API", "SQL"],
    preferredSkills: ["MongoDB", "PostgreSQL", "Docker", "Git"],
    responsibilities: [
      "Develop REST APIs",
      "Design backend services",
      "Integrate databases",
      "Implement authentication and authorization",
    ],
  },

  {
    title: "Data Analyst",
    domain: "Data Science",
    description:
      "Analyze business data and create dashboards and reports to support decision making.",
    education: ["B.Tech", "B.Sc", "BCA", "MBA", "MCA"],
    experience: ["0-2 years"],
    requiredSkills: ["SQL", "Excel", "Power BI", "Python"],
    preferredSkills: ["Pandas", "NumPy", "Tableau"],
    responsibilities: [
      "Analyze datasets",
      "Create dashboards",
      "Generate business reports",
      "Identify trends and insights",
    ],
  },

  {
    title: "Machine Learning Engineer",
    domain: "AI/ML",
    description:
      "Develop machine learning models and deploy intelligent applications.",
    education: ["B.Tech", "B.E.", "M.Tech", "M.Sc"],
    experience: ["0-3 years"],
    requiredSkills: ["Python", "Machine Learning", "Scikit-learn", "NumPy"],
    preferredSkills: ["TensorFlow", "PyTorch", "Deep Learning", "Pandas"],
    responsibilities: [
      "Build machine learning models",
      "Prepare datasets",
      "Evaluate model performance",
      "Deploy ML solutions",
    ],
  },

  {
    title: "AI Engineer",
    domain: "Artificial Intelligence",
    description:
      "Develop AI-powered applications using machine learning, deep learning and generative AI.",
    education: ["B.Tech", "B.E.", "M.Tech", "M.Sc"],
    experience: ["0-3 years"],
    requiredSkills: ["Python", "Machine Learning", "Deep Learning", "Generative AI"],
    preferredSkills: ["NLP", "TensorFlow", "PyTorch"],
    responsibilities: [
      "Develop AI applications",
      "Build intelligent systems",
      "Integrate AI models",
      "Evaluate AI outputs",
    ],
  },

  {
    title: "Embedded Systems Engineer",
    domain: "ECE/EEE",
    description:
      "Develop firmware and embedded systems for electronic and industrial products.",
    education: ["B.Tech ECE", "B.Tech EEE", "B.E. ECE", "M.Tech"],
    experience: ["0-3 years"],
    requiredSkills: ["C", "C++", "Embedded Systems", "Microcontrollers"],
    preferredSkills: ["ARM", "UART", "SPI", "I2C", "Arduino"],
    responsibilities: [
      "Develop embedded firmware",
      "Interface microcontrollers",
      "Debug hardware and software",
      "Implement communication protocols",
    ],
  },

  {
    title: "VLSI Design Engineer",
    domain: "ECE/VLSI",
    description:
      "Design and verify digital circuits and semiconductor systems.",
    education: ["B.Tech ECE", "B.E. ECE", "M.Tech VLSI"],
    experience: ["0-3 years"],
    requiredSkills: ["VLSI", "Verilog", "Digital Electronics"],
    preferredSkills: ["SystemVerilog", "FPGA", "VHDL"],
    responsibilities: [
      "Design digital circuits",
      "Write HDL code",
      "Verify designs",
      "Debug RTL implementations",
    ],
  },

  {
    title: "Electrical Engineer",
    domain: "EEE",
    description:
      "Design, maintain and analyze electrical systems and industrial equipment.",
    education: ["B.Tech EEE", "B.E. EEE", "M.Tech"],
    experience: ["0-3 years"],
    requiredSkills: ["Electrical Machines", "Power Systems", "Power Electronics"],
    preferredSkills: ["MATLAB", "PLC", "SCADA"],
    responsibilities: [
      "Analyze electrical systems",
      "Maintain electrical equipment",
      "Prepare technical documentation",
      "Support industrial projects",
    ],
  },

  {
    title: "Mechanical Design Engineer",
    domain: "Mechanical",
    description:
      "Create mechanical designs, drawings and engineering models for products and components.",
    education: ["B.Tech Mechanical", "B.E. Mechanical", "M.Tech"],
    experience: ["0-3 years"],
    requiredSkills: ["AutoCAD", "SolidWorks", "GD&T"],
    preferredSkills: ["CATIA", "Creo", "ANSYS", "Manufacturing"],
    responsibilities: [
      "Create mechanical drawings",
      "Develop 3D models",
      "Perform design modifications",
      "Support manufacturing teams",
    ],
  },

  {
    title: "Civil Engineer",
    domain: "Civil",
    description:
      "Support planning, design and execution of construction and infrastructure projects.",
    education: ["B.Tech Civil", "B.E. Civil", "M.Tech"],
    experience: ["0-3 years"],
    requiredSkills: ["AutoCAD", "Structural Analysis", "Surveying"],
    preferredSkills: ["STAAD Pro", "Revit", "Civil 3D", "Construction Management"],
    responsibilities: [
      "Prepare engineering drawings",
      "Support site activities",
      "Perform engineering calculations",
      "Coordinate construction work",
    ],
  },

  {
    title: "Business Analyst",
    domain: "MBA/Business",
    description:
      "Analyze business requirements, processes and data to support organizational decisions.",
    education: ["MBA", "B.Tech", "B.E.", "BBA"],
    experience: ["0-3 years"],
    requiredSkills: ["Business Analysis", "Excel", "SQL"],
    preferredSkills: ["Power BI", "Project Management", "Business Strategy"],
    responsibilities: [
      "Gather business requirements",
      "Analyze processes",
      "Prepare reports",
      "Support business decisions",
    ],
  },

  {
    title: "Digital Marketing Specialist",
    domain: "MBA/Marketing",
    description:
      "Plan and execute digital marketing campaigns across search, social and online channels.",
    education: ["MBA Marketing", "BBA", "Any Graduate"],
    experience: ["0-2 years"],
    requiredSkills: ["Digital Marketing", "SEO", "Marketing"],
    preferredSkills: ["Sales", "Business Strategy"],
    responsibilities: [
      "Plan digital campaigns",
      "Optimize online presence",
      "Analyze campaign performance",
      "Create marketing strategies",
    ],
  },

  {
    title: "HR Executive",
    domain: "MBA/HR",
    description:
      "Support recruitment, employee engagement and human resource operations.",
    education: ["MBA HR", "BBA", "Any Graduate"],
    experience: ["0-2 years"],
    requiredSkills: ["Human Resources", "Recruitment", "Excel"],
    preferredSkills: ["Project Management", "Business Analysis"],
    responsibilities: [
      "Manage recruitment activities",
      "Coordinate interviews",
      "Maintain employee records",
      "Support HR operations",
    ],
  },

  {
    title: "Financial Analyst",
    domain: "MBA/Finance",
    description:
      "Analyze financial information and prepare reports to support financial decisions.",
    education: ["MBA Finance", "B.Com", "M.Com", "Any Finance Graduate"],
    experience: ["0-3 years"],
    requiredSkills: ["Financial Analysis", "Excel", "Accounting"],
    preferredSkills: ["Power BI", "SQL"],
    responsibilities: [
      "Analyze financial data",
      "Prepare financial reports",
      "Support budgeting",
      "Track financial performance",
    ],
  },

  {
    title: "Operations Executive",
    domain: "MBA/Operations",
    description:
      "Coordinate business operations, process improvement and operational reporting.",
    education: ["MBA Operations", "BBA", "B.Tech"],
    experience: ["0-3 years"],
    requiredSkills: ["Operations Management", "Excel", "Project Management"],
    preferredSkills: ["Business Analysis", "Business Strategy"],
    responsibilities: [
      "Monitor operations",
      "Improve processes",
      "Prepare operational reports",
      "Coordinate teams",
    ],
  },
];

async function seedDatabase(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error(
      "MONGODB_URI is not defined in the .env file."
    );
  }

  try {
    await mongoose.connect(mongoUri);

    console.log("Connected to MongoDB.");

    // Adds only what is missing. Existing jobs and skills are never deleted or changed.
    let addedSkills = 0;
    for (const skill of skills) {
      const result = await Skill.updateOne({ name: skill.name }, { $setOnInsert: skill }, { upsert: true });
      addedSkills += result.upsertedCount;
    }

    let addedJobs = 0;
    for (const job of jobs) {
      const result = await Job.updateOne(
        { title: job.title, domain: job.domain },
        {
          $setOnInsert: {
            ...job,
            skills: [
              ...job.requiredSkills.map((name) => ({ name, required: true })),
              ...job.preferredSkills.map((name) => ({ name, required: false })),
            ],
          },
        },
        { upsert: true },
      );
      addedJobs += result.upsertedCount;
    }

    console.log(`Added ${addedSkills} skills and ${addedJobs} jobs.`);
    console.log("Database seeding completed successfully.");
  } catch (error) {
    console.error("Database seeding failed.");

    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(error);
    }

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
}

seedDatabase();