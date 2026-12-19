// Skill dictionary + alias normalisation shared by the resume parser and the job matcher.
const ALIASES = {
  js: 'javascript', es6: 'javascript', ts: 'typescript',
  node: 'node.js', nodejs: 'node.js', 'node js': 'node.js',
  react: 'react', reactjs: 'react', 'react.js': 'react', 'react js': 'react',
  vue: 'vue.js', vuejs: 'vue.js', 'vue.js': 'vue.js',
  angularjs: 'angular', expressjs: 'express', 'express.js': 'express',
  mongo: 'mongodb', 'mongo db': 'mongodb', postgres: 'postgresql', mysql: 'mysql',
  'c sharp': 'c#', csharp: 'c#', golang: 'go', py: 'python',
  k8s: 'kubernetes', 'amazon web services': 'aws', 'google cloud': 'gcp',
  ml: 'machine learning', ai: 'artificial intelligence', nlp: 'natural language processing',
  'rest api': 'rest', 'rest apis': 'rest', 'restful api': 'rest', 'restful apis': 'rest',
  html5: 'html', css3: 'css', 'tailwind css': 'tailwind', 'ci/cd': 'ci/cd', cicd: 'ci/cd',
};

export const normalizeSkill = (s) => {
  const k = String(s || '').toLowerCase().trim().replace(/\s+/g, ' ');
  return ALIASES[k] || k;
};

export const SKILLS = [
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'rust', 'php', 'ruby', 'kotlin', 'swift', 'sql', 'bash',
  'react', 'angular', 'vue.js', 'next.js', 'redux', 'html', 'css', 'sass', 'tailwind', 'bootstrap', 'jquery',
  'node.js', 'express', 'nestjs', 'django', 'flask', 'fastapi', 'spring boot', 'spring', 'laravel', '.net', 'graphql', 'rest',
  'mongodb', 'mongoose', 'mysql', 'postgresql', 'redis', 'sqlite', 'firebase', 'elasticsearch', 'dynamodb',
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins', 'ci/cd', 'git', 'github', 'linux', 'nginx',
  'machine learning', 'deep learning', 'artificial intelligence', 'natural language processing', 'tensorflow', 'pytorch',
  'pandas', 'numpy', 'scikit-learn', 'data analysis', 'power bi', 'tableau', 'excel', 'spark', 'hadoop',
  'react native', 'flutter', 'android', 'ios', 'figma', 'jest', 'cypress', 'selenium', 'junit', 'postman',
  'agile', 'scrum', 'jira', 'microservices', 'system design', 'data structures', 'algorithms', 'oop',
  'communication', 'leadership', 'problem solving', 'teamwork', 'project management',
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Build one matcher per surface form (canonical names + aliases).
const FORMS = [...new Set([...SKILLS, ...Object.keys(ALIASES)])];
const MATCHERS = FORMS.map((form) => ({
  canonical: normalizeSkill(form),
  // custom boundaries: skills like "c++", "c#", ".net" contain non-word chars
  re: new RegExp(`(?<![A-Za-z0-9+#.])${escapeRe(form).replace(/\\ /g, '[\\s-]+')}(?![A-Za-z0-9+#]|\\.[A-Za-z0-9])`, 'i'),
})).filter((m) => m.canonical.length > 1 || ['c', 'r'].includes(m.canonical));

export function extractSkills(text) {
  const found = new Set();
  for (const { canonical, re } of MATCHERS) if (re.test(text)) found.add(canonical);
  return [...found].sort();
}
