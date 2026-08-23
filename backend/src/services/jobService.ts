const knownSkills = [
  "Java",
  "Python",
  "C",
  "C++",
  "JavaScript",
  "TypeScript",
  "HTML",
  "CSS",
  "Node.js",
  "React.js",
  "Angular",
  "Vue.js",
  "Express.js",
  "MongoDB",
  "MySQL",
  "PostgreSQL",
  "Redis",
  "Neo4j",
  "AWS",
  "Azure",
  "Docker",
  "Kubernetes",
  "TensorFlow",
  "Git",
  "Linux",
  "MATLAB",
  "R",
];

const escapeRegex = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

export const extractSkillsFromJobDescription = (
  jobDescription: string
): string[] => {
  const normalizedDescription = jobDescription.toLowerCase();

  return knownSkills.filter((skill) => {
    const normalizedSkill = skill.toLowerCase();
    const escapedSkill = escapeRegex(normalizedSkill);

    const skillRegex = new RegExp(
      `(?<![a-z0-9])${escapedSkill}(?![a-z0-9])`,
      "i"
    );

    return skillRegex.test(normalizedDescription);
  });
};