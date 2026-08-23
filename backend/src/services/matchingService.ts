interface MatchResult {
  matchedSkills: string[];
  missingSkills: string[];
  matchPercentage: number;
}

export const calculateMatch = (
  resumeSkills: string[],
  requiredSkills: string[]
): MatchResult => {
  const resumeSkillSet = new Set(
    resumeSkills.map((skill) => skill.toLowerCase().trim())
  );

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  requiredSkills.forEach((skill) => {
    const normalizedSkill = skill.toLowerCase().trim();

    if (resumeSkillSet.has(normalizedSkill)) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  });

  const matchPercentage =
    requiredSkills.length === 0
      ? 0
      : Math.round((matchedSkills.length / requiredSkills.length) * 100);

  return {
    matchedSkills,
    missingSkills,
    matchPercentage,
  };
};