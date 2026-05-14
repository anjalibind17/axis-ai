const Roadmap = require('../models/Roadmap');
const { generateText } = require('./geminiService');

function createAppError(message, statusCode = 500) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.userMessage = message;
  return error;
}

function getPhaseCount(input) {
  const base =
    input.durationInMonths <= 1 ? 3 : input.durationInMonths <= 3 ? 4 : input.durationInMonths <= 6 ? 5 : 6;

  if (input.experienceLevel === 'Beginner') return Math.min(base + 1, 7);
  if (input.experienceLevel === 'Advanced') return Math.max(base - 1, 3);
  return base;
}

function getRoleTrack(input) {
  const role = String(input.targetRole || '').toLowerCase();

  if (role.includes('python')) return 'python';
  if (role.includes('frontend') || role.includes('react') || role.includes('ui')) return 'frontend';
  if (role.includes('backend') || role.includes('node') || role.includes('api')) return 'backend';
  if (role.includes('full stack') || role.includes('fullstack')) return 'fullstack';
  if (role.includes('data analyst') || role.includes('business analyst')) return 'data-analyst';
  if (role.includes('data scientist') || role.includes('ai') || role.includes('ml') || role.includes('machine learning')) return 'aiml';

  return 'general';
}

function getClusterLibrary(track) {
  const libraries = {
    python: [
      ['Python Foundations', ['Syntax and Variables', 'Conditions and Loops', 'Functions', 'Modules and Imports']],
      ['Core Data Handling', ['Strings and Lists', 'Tuples and Sets', 'Dictionaries', 'File Handling']],
      ['Problem Solving', ['Patterns Practice', 'Functions Practice', 'Error Handling', 'Debugging']],
      ['Object-Oriented Python', ['Classes and Objects', 'Methods', 'Inheritance', 'Encapsulation']],
      ['Environment and Packages', ['pip', 'virtualenv', 'requirements.txt', 'Project Structure']],
      ['Backend or Automation Path', ['FastAPI or Django Basics', 'Routing', 'Validation', 'API Testing']],
      ['Portfolio and Interview Prep', ['Mini Project', 'GitHub README', 'Resume Points', 'Python Interview Questions']],
    ],
    frontend: [
      ['HTML and Page Structure', ['HTML Tags', 'Semantic HTML', 'Forms and Inputs', 'Accessibility Basics']],
      ['CSS and Responsive Design', ['Selectors', 'Box Model', 'Flexbox', 'Grid', 'Media Queries']],
      ['JavaScript Fundamentals', ['Variables', 'Functions', 'Arrays and Objects', 'DOM Manipulation', 'Events']],
      ['Modern Frontend JavaScript', ['ES6+ Syntax', 'Async/Await', 'Fetch API', 'Browser Storage']],
      ['React Development Workflow', ['Components', 'Props', 'State', 'Hooks', 'Conditional Rendering']],
      ['Frontend Project Building', ['Routing', 'Forms', 'API Integration', 'State Management', 'Deployment']],
      ['Portfolio and Interview Readiness', ['Portfolio Project', 'Resume Keywords', 'Frontend Interview Questions', 'GitHub Cleanup']],
    ],
    backend: [
      ['Programming and Runtime Basics', ['JavaScript or Python', 'Functions', 'Async Concepts', 'Error Handling']],
      ['HTTP and API Workflow', ['HTTP Methods', 'REST API Design', 'Status Codes', 'JSON Requests']],
      ['Server Development', ['Express or FastAPI Setup', 'Routing', 'Middleware', 'Validation']],
      ['Authentication and Business Logic', ['JWT Auth', 'Password Hashing', 'Service Layer', 'Authorization']],
      ['Database Workflow', ['SQL or MongoDB', 'Schema Design', 'CRUD Queries', 'Relationships']],
      ['Deployment and Production Basics', ['Environment Variables', 'Logging', 'Security', 'Deployment']],
      ['Projects and Interviews', ['Backend Project', 'API Documentation', 'Resume Bullet Points', 'Backend Interview Prep']],
    ],
    fullstack: [
      ['Frontend Foundations', ['HTML', 'CSS', 'JavaScript', 'Responsive Design']],
      ['Interactive UI Development', ['DOM', 'ES6+', 'API Calls', 'Component Thinking']],
      ['React Application Building', ['Components', 'Hooks', 'Routing', 'Forms', 'State']],
      ['Backend API Development', ['Node and Express', 'REST APIs', 'Validation', 'Authentication']],
      ['Database and Integration', ['MongoDB or SQL', 'CRUD', 'Frontend-Backend Integration', 'Debugging']],
      ['Capstone Product Workflow', ['Dashboard App', 'Deployment', 'Testing', 'Documentation']],
      ['Placement Preparation', ['Portfolio', 'Resume Keywords', 'Interview Questions', 'Applications']],
    ],
    'data-analyst': [
      ['Analyst Foundations', ['Excel', 'Basic Statistics', 'Business Questions', 'KPI Thinking']],
      ['SQL Analysis Workflow', ['SELECT Queries', 'Joins', 'GROUP BY', 'Window Functions']],
      ['Python for Analysis', ['Pandas', 'NumPy', 'Data Cleaning', 'EDA']],
      ['Visualization and Storytelling', ['Power BI or Tableau', 'Charts', 'Dashboards', 'Insights']],
      ['Case Study Execution', ['Dataset Selection', 'Cleaning Workflow', 'Analysis Summary', 'Presentation']],
      ['Job Readiness', ['Portfolio', 'SQL Practice', 'Resume Keywords', 'Data Analyst Interviews']],
    ],
    aiml: [
      ['Math and Python Basics', ['Python', 'NumPy', 'Statistics', 'Linear Algebra']],
      ['Data Preparation Workflow', ['Pandas', 'Cleaning', 'EDA', 'Visualization']],
      ['Machine Learning Fundamentals', ['Regression', 'Classification', 'Metrics', 'Validation']],
      ['Model Development', ['Feature Engineering', 'Scikit-learn', 'Pipelines', 'Hyperparameter Tuning']],
      ['Deep Learning and Deployment', ['Neural Networks', 'PyTorch or TensorFlow', 'Inference', 'Deployment']],
      ['Projects and Placement Prep', ['ML Project', 'Model Report', 'Resume Keywords', 'ML Interview Questions']],
    ],
    general: [
      ['Foundations', ['Core Concepts', 'Tools', 'Terminology', 'Workflow Basics']],
      ['Practice Workflow', ['Hands-on Tasks', 'Mini Project', 'Revision', 'Debugging']],
      ['Projects and Showcase', ['Portfolio Project', 'Documentation', 'Demo', 'GitHub Cleanup']],
      ['Career Prep', ['Resume Keywords', 'Interview Prep', 'Applications', 'Improvement Plan']],
    ],
  };

  return libraries[track] || libraries.general;
}

function getCuratedMapSections(track) {
  const curated = {
    frontend: [
      {
        title: 'Internet',
        priority: 'essential',
        leftItems: [
          { label: 'How does the Internet work?', priority: 'essential', children: [] },
          { label: 'What is HTTP?', priority: 'essential', children: [] },
          { label: 'Browsers and how they work', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'DNS and how it works', priority: 'essential', children: [] },
          { label: 'What is Domain Name?', priority: 'essential', children: [] },
          { label: 'What is Hosting?', priority: 'alternative', children: [] },
        ],
      },
      {
        title: 'HTML',
        priority: 'essential',
        leftItems: [
          { label: 'Learn the basics', priority: 'essential', children: [] },
          { label: 'Writing Semantic HTML', priority: 'essential', children: [] },
          { label: 'Forms and Validations', priority: 'essential', children: [] },
          { label: 'Conventions and Best Practices', priority: 'alternative', children: [] },
        ],
        rightItems: [
          { label: 'Accessibility', priority: 'alternative', children: [] },
          { label: 'SEO Basics', priority: 'optional', children: [] },
        ],
      },
      {
        title: 'CSS',
        priority: 'essential',
        leftItems: [
          { label: 'Learn the basics', priority: 'essential', children: [] },
          { label: 'Making Layouts', priority: 'essential', children: [] },
          { label: 'Responsive Design', priority: 'essential', children: [] },
        ],
        rightItems: [
          {
            label: 'Layout Topics',
            priority: 'alternative',
            children: [
              { label: 'Display', priority: 'alternative' },
              { label: 'Positioning', priority: 'alternative' },
              { label: 'Box Model', priority: 'alternative' },
            ],
          },
          {
            label: 'Modern Layout',
            priority: 'essential',
            children: [
              { label: 'Flexbox', priority: 'essential' },
              { label: 'CSS Grid', priority: 'essential' },
              { label: 'Media Queries', priority: 'essential' },
            ],
          },
        ],
      },
      {
        title: 'JavaScript',
        priority: 'essential',
        leftItems: [
          { label: 'Syntax and Basic Constructs', priority: 'essential', children: [] },
          { label: 'Learn DOM Manipulation', priority: 'essential', children: [] },
          { label: 'Learn Fetch API / Ajax (XHR)', priority: 'essential', children: [] },
          { label: 'ES6+ and Modular JavaScript', priority: 'essential', children: [] },
        ],
        rightItems: [
          {
            label: 'Important Concepts',
            priority: 'essential',
            children: [
              { label: 'Scope', priority: 'essential' },
              { label: 'Hoisting', priority: 'alternative' },
              { label: 'Event Bubbling', priority: 'alternative' },
            ],
          },
          {
            label: 'Browser Concepts',
            priority: 'optional',
            children: [
              { label: 'Prototype', priority: 'optional' },
              { label: 'Shadow DOM', priority: 'optional' },
              { label: 'strict mode', priority: 'optional' },
            ],
          },
        ],
      },
      {
        title: 'Version Control Systems',
        priority: 'essential',
        leftItems: [
          { label: 'Basic Usage of Git', priority: 'essential', children: [] },
        ],
        rightItems: [
          {
            label: 'Repo Hosting Services',
            priority: 'essential',
            children: [
              { label: 'GitHub', priority: 'essential' },
              { label: 'GitLab', priority: 'alternative' },
              { label: 'Bitbucket', priority: 'optional' },
            ],
          },
        ],
      },
      {
        title: 'Web Security',
        priority: 'alternative',
        leftItems: [
          {
            label: 'Core Security Topics',
            priority: 'alternative',
            children: [
              { label: 'HTTPS', priority: 'alternative' },
              { label: 'CORS', priority: 'alternative' },
              { label: 'Content Security Policy', priority: 'optional' },
            ],
          },
        ],
        rightItems: [],
      },
      {
        title: 'Package Managers',
        priority: 'essential',
        leftItems: [],
        rightItems: [
          {
            label: 'Package Tools',
            priority: 'essential',
            children: [
              { label: 'npm', priority: 'essential' },
              { label: 'yarn', priority: 'alternative' },
            ],
          },
        ],
      },
      {
        title: 'CSS Architecture',
        priority: 'alternative',
        leftItems: [
          { label: 'BEM CSS Architecture', priority: 'alternative', children: [] },
        ],
        rightItems: [],
      },
      {
        title: 'CSS Preprocessors',
        priority: 'alternative',
        leftItems: [
          {
            label: 'Preprocessor Options',
            priority: 'alternative',
            children: [
              { label: 'Sass', priority: 'essential' },
              { label: 'Less', priority: 'optional' },
              { label: 'PostCSS', priority: 'alternative' },
            ],
          },
        ],
        rightItems: [],
      },
      {
        title: 'Linters and Formatters',
        priority: 'alternative',
        leftItems: [],
        rightItems: [
          {
            label: 'Code Quality Tools',
            priority: 'alternative',
            children: [
              { label: 'Prettier', priority: 'essential' },
              { label: 'ESLint', priority: 'essential' },
            ],
          },
        ],
      },
      {
        title: 'Build Tools',
        priority: 'alternative',
        leftItems: [
          {
            label: 'Task Runners',
            priority: 'optional',
            children: [
              { label: 'npm scripts', priority: 'essential' },
            ],
          },
          {
            label: 'Module Bundlers',
            priority: 'alternative',
            children: [
              { label: 'Webpack', priority: 'alternative' },
              { label: 'Parcel', priority: 'optional' },
              { label: 'Rollup', priority: 'optional' },
            ],
          },
        ],
        rightItems: [],
      },
      {
        title: 'JavaScript Frameworks',
        priority: 'essential',
        leftItems: [
          { label: 'React', priority: 'essential', children: [] },
          { label: 'Vue.js', priority: 'alternative', children: [] },
          { label: 'Angular', priority: 'optional', children: [] },
        ],
        rightItems: [
          { label: 'Hooks', priority: 'essential', children: [] },
          { label: 'Redux / Context', priority: 'alternative', children: [] },
          { label: 'Axios / Fetch', priority: 'essential', children: [] },
        ],
      },
      {
        title: 'Modern CSS',
        priority: 'alternative',
        leftItems: [
          { label: 'Styled Components', priority: 'alternative', children: [] },
          { label: 'CSS Modules', priority: 'alternative', children: [] },
          { label: 'Styled JSX', priority: 'optional', children: [] },
        ],
        rightItems: [],
      },
      {
        title: 'CSS Frameworks',
        priority: 'alternative',
        leftItems: [],
        rightItems: [
          { label: 'Bootstrap', priority: 'alternative', children: [] },
          { label: 'Materialize CSS', priority: 'optional', children: [] },
          { label: 'Bulma', priority: 'optional', children: [] },
          { label: 'Tailwind CSS', priority: 'essential', children: [] },
        ],
      },
      {
        title: 'Server Side Rendering',
        priority: 'alternative',
        leftItems: [
          {
            label: 'Framework Choices',
            priority: 'alternative',
            children: [
              { label: 'Next.js', priority: 'essential' },
              { label: 'Nuxt.js', priority: 'optional' },
            ],
          },
        ],
        rightItems: [
          {
            label: 'SSR with Frameworks',
            priority: 'optional',
            children: [
              { label: 'React', priority: 'alternative' },
              { label: 'Vue.js', priority: 'optional' },
              { label: 'Angular Universal', priority: 'optional' },
            ],
          },
        ],
      },
    ],
    backend: [
      {
        title: 'Internet and APIs',
        priority: 'essential',
        leftItems: [
          { label: 'How the Internet works', priority: 'essential', children: [] },
          { label: 'HTTP Methods', priority: 'essential', children: [] },
          { label: 'Request / Response Cycle', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'REST API Design', priority: 'essential', children: [] },
          { label: 'Status Codes', priority: 'essential', children: [] },
          { label: 'JSON and Headers', priority: 'alternative', children: [] },
        ],
      },
      {
        title: 'Programming Language',
        priority: 'essential',
        leftItems: [
          { label: 'JavaScript or Python Basics', priority: 'essential', children: [] },
          { label: 'Functions and Modules', priority: 'essential', children: [] },
          { label: 'Async Programming', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'Error Handling', priority: 'essential', children: [] },
          { label: 'OOP Concepts', priority: 'alternative', children: [] },
        ],
      },
      {
        title: 'Backend Framework',
        priority: 'essential',
        leftItems: [
          { label: 'Express.js / FastAPI Setup', priority: 'essential', children: [] },
          { label: 'Routing', priority: 'essential', children: [] },
          { label: 'Middleware', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'Validation', priority: 'essential', children: [] },
          { label: 'Controllers and Services', priority: 'alternative', children: [] },
        ],
      },
      {
        title: 'Authentication',
        priority: 'essential',
        leftItems: [
          { label: 'Sessions and Cookies', priority: 'alternative', children: [] },
          { label: 'JWT Authentication', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'Password Hashing', priority: 'essential', children: [] },
          { label: 'Authorization', priority: 'essential', children: [] },
        ],
      },
      {
        title: 'Databases',
        priority: 'essential',
        leftItems: [
          { label: 'SQL Basics', priority: 'essential', children: [] },
          { label: 'MongoDB Basics', priority: 'alternative', children: [] },
          { label: 'Schema Design', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'CRUD Operations', priority: 'essential', children: [] },
          { label: 'Indexing and Relations', priority: 'alternative', children: [] },
        ],
      },
      {
        title: 'Production Skills',
        priority: 'alternative',
        leftItems: [
          { label: 'Environment Variables', priority: 'essential', children: [] },
          { label: 'Logging', priority: 'alternative', children: [] },
          { label: 'Caching', priority: 'optional', children: [] },
        ],
        rightItems: [
          { label: 'Security Basics', priority: 'essential', children: [] },
          { label: 'Deployment', priority: 'essential', children: [] },
        ],
      },
    ],
    fullstack: [
      {
        title: 'Web Foundations',
        priority: 'essential',
        leftItems: [
          { label: 'HTML', priority: 'essential', children: [] },
          { label: 'CSS', priority: 'essential', children: [] },
          { label: 'JavaScript', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'Responsive Design', priority: 'essential', children: [] },
          { label: 'DOM and Events', priority: 'essential', children: [] },
        ],
      },
      {
        title: 'Frontend Development',
        priority: 'essential',
        leftItems: [
          { label: 'React', priority: 'essential', children: [] },
          { label: 'Routing', priority: 'essential', children: [] },
          { label: 'Forms', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'State Management', priority: 'alternative', children: [] },
          { label: 'API Integration', priority: 'essential', children: [] },
        ],
      },
      {
        title: 'Backend Development',
        priority: 'essential',
        leftItems: [
          { label: 'Node.js', priority: 'essential', children: [] },
          { label: 'Express', priority: 'essential', children: [] },
          { label: 'REST APIs', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'Authentication', priority: 'essential', children: [] },
          { label: 'Validation', priority: 'alternative', children: [] },
        ],
      },
      {
        title: 'Databases',
        priority: 'essential',
        leftItems: [
          { label: 'MongoDB', priority: 'essential', children: [] },
          { label: 'SQL Basics', priority: 'alternative', children: [] },
        ],
        rightItems: [
          { label: 'Schema Design', priority: 'essential', children: [] },
          { label: 'CRUD Workflows', priority: 'essential', children: [] },
        ],
      },
      {
        title: 'Fullstack Projects',
        priority: 'alternative',
        leftItems: [
          { label: 'Dashboard App', priority: 'essential', children: [] },
          { label: 'Auth App', priority: 'alternative', children: [] },
        ],
        rightItems: [
          { label: 'Deployment', priority: 'essential', children: [] },
          { label: 'Documentation', priority: 'optional', children: [] },
        ],
      },
    ],
    'data-analyst': [
      {
        title: 'Foundations',
        priority: 'essential',
        leftItems: [
          { label: 'Excel', priority: 'essential', children: [] },
          { label: 'Statistics Basics', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'Business Thinking', priority: 'essential', children: [] },
          { label: 'KPIs', priority: 'alternative', children: [] },
        ],
      },
      {
        title: 'SQL',
        priority: 'essential',
        leftItems: [
          { label: 'SELECT and WHERE', priority: 'essential', children: [] },
          { label: 'GROUP BY', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'Joins', priority: 'essential', children: [] },
          { label: 'Window Functions', priority: 'alternative', children: [] },
        ],
      },
      {
        title: 'Python Analysis',
        priority: 'essential',
        leftItems: [
          { label: 'Pandas', priority: 'essential', children: [] },
          { label: 'NumPy', priority: 'alternative', children: [] },
        ],
        rightItems: [
          { label: 'Data Cleaning', priority: 'essential', children: [] },
          { label: 'EDA', priority: 'essential', children: [] },
        ],
      },
      {
        title: 'Visualization',
        priority: 'essential',
        leftItems: [
          { label: 'Power BI', priority: 'essential', children: [] },
          { label: 'Tableau', priority: 'alternative', children: [] },
        ],
        rightItems: [
          { label: 'Dashboards', priority: 'essential', children: [] },
          { label: 'Storytelling', priority: 'alternative', children: [] },
        ],
      },
      {
        title: 'Portfolio and Interviews',
        priority: 'alternative',
        leftItems: [
          { label: 'Case Study', priority: 'essential', children: [] },
          { label: 'Resume Keywords', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'SQL Interview Practice', priority: 'essential', children: [] },
          { label: 'Presentation Skills', priority: 'optional', children: [] },
        ],
      },
    ],
    aiml: [
      {
        title: 'Math and Python',
        priority: 'essential',
        leftItems: [
          { label: 'Python', priority: 'essential', children: [] },
          { label: 'NumPy', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'Statistics', priority: 'essential', children: [] },
          { label: 'Linear Algebra', priority: 'alternative', children: [] },
        ],
      },
      {
        title: 'Data Preparation',
        priority: 'essential',
        leftItems: [
          { label: 'Pandas', priority: 'essential', children: [] },
          { label: 'Data Cleaning', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'EDA', priority: 'essential', children: [] },
          { label: 'Visualization', priority: 'alternative', children: [] },
        ],
      },
      {
        title: 'Machine Learning',
        priority: 'essential',
        leftItems: [
          { label: 'Regression', priority: 'essential', children: [] },
          { label: 'Classification', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'Metrics', priority: 'essential', children: [] },
          { label: 'Validation', priority: 'essential', children: [] },
        ],
      },
      {
        title: 'Model Building',
        priority: 'essential',
        leftItems: [
          { label: 'Feature Engineering', priority: 'alternative', children: [] },
          { label: 'Scikit-learn', priority: 'essential', children: [] },
        ],
        rightItems: [
          { label: 'Pipelines', priority: 'alternative', children: [] },
          { label: 'Hyperparameter Tuning', priority: 'alternative', children: [] },
        ],
      },
      {
        title: 'Deep Learning and Deployment',
        priority: 'alternative',
        leftItems: [
          { label: 'PyTorch / TensorFlow', priority: 'alternative', children: [] },
          { label: 'Neural Networks', priority: 'alternative', children: [] },
        ],
        rightItems: [
          { label: 'Inference', priority: 'optional', children: [] },
          { label: 'Deployment', priority: 'optional', children: [] },
        ],
      },
    ],
  };

  return curated[track] || null;
}

function getCuratedMapSectionsForRole(targetRole = '') {
  const track = getRoleTrack({ targetRole });
  return getCuratedMapSections(track) || [];
}

function selectClusters(input) {
  const track = getRoleTrack(input);
  const phaseCount = getPhaseCount(input);
  return getClusterLibrary(track).slice(0, phaseCount);
}

function buildFallbackRoadmap(input) {
  const clusters = selectClusters(input);
  const phaseSpan = Math.max(1, Math.ceil((input.durationInMonths * 4) / clusters.length));

  const phases = clusters.map(([clusterTitle, taskTitles], index) => ({
    phaseTitle: `Phase ${index + 1}: ${clusterTitle}`,
    duration: phaseSpan === 1 ? '1 Week' : `${phaseSpan} Weeks`,
    objective:
      index === clusters.length - 1
        ? `Convert ${input.targetRole} skills into ${input.goalType.toLowerCase()} readiness with visible proof of work.`
        : `Build mastery in ${clusterTitle.toLowerCase()} for ${input.targetRole}.`,
    tasks: taskTitles.map((taskTitle, taskIndex) => ({
      title: taskTitle,
      description:
        taskIndex === 0
          ? `Start with ${taskTitle}. Understand the basics, key terms, and why this topic matters in ${input.targetRole}.`
          : taskIndex === taskTitles.length - 1
            ? `Use ${taskTitle} in a practical workflow, revise weak points, and connect it with earlier topics from this phase.`
            : `Practice ${taskTitle} step by step with examples, small exercises, and one use case connected to ${clusterTitle.toLowerCase()}.`,
      resources: ['Official docs', 'YouTube tutorial', 'Practice exercises'],
      deliverable:
        taskIndex === taskTitles.length - 1
          ? `${clusterTitle} mini workflow completed`
          : `${taskTitle} notes, examples, and practice output`,
      status: false,
    })),
  }));

  return {
    title: `${input.targetRole} Roadmap`,
    targetRole: input.targetRole,
    summary: `Structured visual roadmap for ${input.targetRole} with concise learning clusters, practical checkpoints, and ${input.goalType.toLowerCase()} readiness goals.`,
    estimatedDuration: `${input.durationInMonths} month(s)`,
    phases,
    roadmapMapSections: buildFallbackMapSections(input, clusters),
    finalOutcome: `You will have a role-focused progression plan, practical projects, and clearer readiness for ${input.goalType.toLowerCase()} goals.`,
    recommendations: [
      'Follow the roadmap in order and finish each cluster before moving ahead.',
      'Keep all major deliverables on GitHub or in a visible portfolio.',
      'Use the final phase for resume, interview practice, and targeted applications.',
    ],
  };
}

function buildFallbackMapSections(input, clusters) {
  const track = getRoleTrack(input);
  const curatedSections = getCuratedMapSections(track);

  if (curatedSections?.length) {
    return curatedSections;
  }

  return clusters.map(([clusterTitle, taskTitles], index) => {
    const half = Math.ceil(taskTitles.length / 2);
    const toItem = (label, itemIndex) => ({
      label,
      priority: itemIndex % 3 === 0 ? 'essential' : itemIndex % 3 === 1 ? 'alternative' : 'optional',
      children: [],
    });

    return {
      title: clusterTitle,
      priority: index === 0 || index === 1 ? 'essential' : index === clusters.length - 1 ? 'optional' : 'alternative',
      leftItems: taskTitles.slice(0, half).map(toItem),
      rightItems: taskTitles.slice(half).map(toItem),
    };
  });
}

function getRoleCoverageRules(track) {
  const coverage = {
    frontend: ['Internet', 'HTML', 'CSS', 'JavaScript', 'Version Control Systems', 'JavaScript Frameworks'],
    backend: ['Internet and APIs', 'Programming Language', 'Backend Framework', 'Authentication', 'Databases'],
    fullstack: ['Web Foundations', 'Frontend Development', 'Backend Development', 'Databases', 'Fullstack Projects'],
    'data-analyst': ['Foundations', 'SQL', 'Python Analysis', 'Visualization'],
    aiml: ['Math and Python', 'Data Preparation', 'Machine Learning', 'Model Building'],
  };

  return coverage[track] || [];
}

function hasAdequateCoverage(roadmapMapSections = [], track) {
  const required = getRoleCoverageRules(track);
  if (!required.length) return true;

  const titles = roadmapMapSections.map((section) => cleanString(section.title).toLowerCase());
  const matched = required.filter((item) => titles.some((title) => title.includes(item.toLowerCase())));

  return matched.length >= Math.max(3, Math.ceil(required.length * 0.6));
}

function hasWeakMapContent(roadmapMapSections = []) {
  if (!Array.isArray(roadmapMapSections) || !roadmapMapSections.length) return true;

  const allLabels = roadmapMapSections.flatMap((section) => [
    cleanString(section.title),
    ...(section.leftItems || []).map((item) => cleanString(item.label)),
    ...(section.rightItems || []).map((item) => cleanString(item.label)),
  ]).filter(Boolean);

  if (!allLabels.length) return true;

  const genericPatterns = [
    /^learn the basics$/i,
    /^learn key .* concepts$/i,
    /^build one practical milestone$/i,
    /^review and improve output$/i,
    /^projects?$/i,
    /^career prep$/i,
  ];

  const genericCount = allLabels.filter((label) => genericPatterns.some((pattern) => pattern.test(label))).length;
  return genericCount >= Math.ceil(allLabels.length / 4);
}

function getMapDepthStats(roadmapMapSections = []) {
  const sections = Array.isArray(roadmapMapSections) ? roadmapMapSections : [];

  return sections.reduce(
    (stats, section) => {
      const leftItems = Array.isArray(section.leftItems) ? section.leftItems : [];
      const rightItems = Array.isArray(section.rightItems) ? section.rightItems : [];
      const branchItems = [...leftItems, ...rightItems];
      const childCount = branchItems.reduce(
        (count, item) => count + (Array.isArray(item.children) ? item.children.length : 0),
        0
      );

      return {
        sections: stats.sections + 1,
        branchItems: stats.branchItems + branchItems.length,
        childItems: stats.childItems + childCount,
      };
    },
    { sections: 0, branchItems: 0, childItems: 0 }
  );
}

function hasAdequateDepth(roadmapMapSections = [], track) {
  const stats = getMapDepthStats(roadmapMapSections);

  if (track === 'frontend' || track === 'backend' || track === 'fullstack') {
    return stats.sections >= 5 && stats.branchItems >= 12 && stats.childItems >= 6;
  }

  if (track === 'data-analyst' || track === 'aiml') {
    return stats.sections >= 4 && stats.branchItems >= 8;
  }

  return stats.sections >= 3 && stats.branchItems >= 6;
}

function stripCodeFences(text = '') {
  return text.replace(/```json\s*|```/gi, '').trim();
}

function extractFirstJsonObject(text = '') {
  const cleaned = stripCodeFences(text);
  const first = cleaned.indexOf('{');
  const last = cleaned.lastIndexOf('}');

  if (first === -1 || last === -1 || last <= first) {
    throw createAppError('AI response did not contain valid JSON.', 502);
  }

  return cleaned.slice(first, last + 1);
}

function parseRoadmapJson(text = '') {
  try {
    return JSON.parse(extractFirstJsonObject(text));
  } catch (_error) {
    throw createAppError('AI returned malformed roadmap JSON.', 502);
  }
}

function cleanString(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback;
}

function cleanStringList(value, minItems = 0) {
  const list = Array.isArray(value)
    ? value.map((item) => cleanString(item)).filter(Boolean)
    : [];

  return list.length >= minItems ? list : [];
}

function normalizeTask(task, phaseTitle, taskIndex) {
  if (!task || typeof task !== 'object' || Array.isArray(task)) {
    throw createAppError(`Task ${taskIndex + 1} in ${phaseTitle} is invalid.`, 502);
  }

  const title = cleanString(task.title);
  const description = cleanString(task.description);
  const deliverable = cleanString(task.deliverable);
  const resources = cleanStringList(task.resources);

  if (!title || !description || !deliverable) {
    throw createAppError(`Task ${taskIndex + 1} in ${phaseTitle} is missing required fields.`, 502);
  }

  return {
    title,
    description,
    resources,
    deliverable,
    status: Boolean(task.status),
  };
}

function cleanPriority(value, fallback = 'essential') {
  const normalized = cleanString(value).toLowerCase();
  return ['essential', 'alternative', 'optional'].includes(normalized) ? normalized : fallback;
}

function normalizeMapItem(item, contextLabel, index) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw createAppError(`Map item ${index + 1} in ${contextLabel} is invalid.`, 502);
  }

  const label = cleanString(item.label);
  if (!label) {
    throw createAppError(`Map item ${index + 1} in ${contextLabel} is missing label.`, 502);
  }

  const children = Array.isArray(item.children)
    ? item.children
        .map((child, childIndex) => {
          if (!child || typeof child !== 'object' || Array.isArray(child)) {
            return null;
          }

          const childLabel = cleanString(child.label);
          if (!childLabel) return null;

          return {
            label: childLabel,
            priority: cleanPriority(child.priority, 'optional'),
          };
        })
        .filter(Boolean)
    : [];

  return {
    label,
    priority: cleanPriority(item.priority),
    children,
  };
}

function normalizeMapSection(section, index) {
  if (!section || typeof section !== 'object' || Array.isArray(section)) {
    throw createAppError(`Roadmap map section ${index + 1} is invalid.`, 502);
  }

  const title = cleanString(section.title);
  const leftItems = Array.isArray(section.leftItems)
    ? section.leftItems.map((item, itemIndex) => normalizeMapItem(item, title || `Section ${index + 1}`, itemIndex))
    : [];
  const rightItems = Array.isArray(section.rightItems)
    ? section.rightItems.map((item, itemIndex) => normalizeMapItem(item, title || `Section ${index + 1}`, itemIndex))
    : [];

  if (!title || (!leftItems.length && !rightItems.length)) {
    throw createAppError(`Roadmap map section ${index + 1} is missing title or items.`, 502);
  }

  return {
    title,
    priority: cleanPriority(section.priority),
    leftItems,
    rightItems,
  };
}

function isGenericTaskTitle(title = '') {
  const normalized = String(title).trim().toLowerCase();

  if (!normalized) return true;

  const genericPatterns = [
    /^learn key .+ concepts$/,
    /^build one practical milestone$/,
    /^review and improve output$/,
    /^learn the basics$/,
    /^core concepts$/,
    /^projects?$/,
    /^career prep$/,
    /^skill building$/,
  ];

  return genericPatterns.some((pattern) => pattern.test(normalized));
}

function normalizePhase(phase, index) {
  if (!phase || typeof phase !== 'object' || Array.isArray(phase)) {
    throw createAppError(`Phase ${index + 1} is invalid.`, 502);
  }

  const phaseTitle = cleanString(phase.phaseTitle);
  const duration = cleanString(phase.duration);
  const objective = cleanString(phase.objective);
  const tasks = Array.isArray(phase.tasks)
    ? phase.tasks.map((task, taskIndex) => normalizeTask(task, phaseTitle || `Phase ${index + 1}`, taskIndex))
    : [];

  if (!phaseTitle || !duration || !objective || !tasks.length) {
    throw createAppError(`Phase ${index + 1} is missing required roadmap structure.`, 502);
  }

  return {
    phaseTitle,
    duration,
    objective,
    tasks,
  };
}

function normalizeRoadmapPayload(payload, input) {
  const track = getRoleTrack(input);
  const title = cleanString(payload.title);
  const summary = cleanString(payload.summary);
  const estimatedDuration = cleanString(payload.estimatedDuration);
  const finalOutcome = cleanString(payload.finalOutcome);
  const targetRole = cleanString(payload.targetRole || input.targetRole);
  const recommendations = cleanStringList(payload.recommendations);
  const phases = Array.isArray(payload.phases)
    ? payload.phases.map((phase, index) => normalizePhase(phase, index))
    : [];
  let roadmapMapSections = Array.isArray(payload.roadmapMapSections)
    ? payload.roadmapMapSections.map((section, index) => normalizeMapSection(section, index))
    : [];

  if (!title || !summary || !estimatedDuration || !finalOutcome || !phases.length) {
    throw createAppError('AI response is missing required roadmap fields.', 502);
  }

  const allTaskTitles = phases.flatMap((phase) => (phase.tasks || []).map((task) => task.title));
  const genericTaskCount = allTaskTitles.filter((taskTitle) => isGenericTaskTitle(taskTitle)).length;

  if (allTaskTitles.length > 0 && genericTaskCount >= Math.ceil(allTaskTitles.length / 3)) {
    throw createAppError('AI returned generic roadmap tasks instead of workflow steps.', 502);
  }

  if (
    !roadmapMapSections.length ||
    hasWeakMapContent(roadmapMapSections) ||
    !hasAdequateCoverage(roadmapMapSections, track) ||
    !hasAdequateDepth(roadmapMapSections, track)
  ) {
    roadmapMapSections = buildFallbackMapSections(input, selectClusters(input));
  }

  return {
    title,
    targetRole,
    summary,
    estimatedDuration,
    phases,
    roadmapMapSections,
    finalOutcome,
    recommendations,
  };
}

function buildRoadmapPrompt(input) {
  return [
    'Generate a professional, practical, industry-aligned career roadmap in strict JSON format for the following user.',
    '',
    `Target role: ${input.targetRole}`,
    `Current skills: ${input.currentSkills.join(', ')}`,
    `Experience level: ${input.experienceLevel}`,
    `Weekly study hours: ${input.weeklyHours}`,
    `Duration in months: ${input.durationInMonths}`,
    `Goal type: ${input.goalType}`,
    `Additional notes: ${input.notes || 'None'}`,
    '',
    'Rules:',
    '- Return only valid JSON',
    '- No markdown',
    '- No code fences',
    '- Make roadmap role-specific, actionable, and roadmap.sh-style in structure',
    '- Break roadmap into logical phases that feel like major learning clusters and workflow stages',
    '- Each phase must include duration, objective, and actionable tasks',
    '- Each task must include title, description, resources, deliverable, and status=false',
    '- Include projects, revision, resume/portfolio, and interview preparation where relevant',
    '- Keep the roadmap realistic according to available weekly hours and timeline',
    '- Use concise, box-ready task titles such as "Semantic HTML", "Flexbox Layout", "React Hooks", "REST API Design", "SQL Joins"',
    '- Avoid long sentence-style task titles',
    '- Avoid generic repeated task titles like "Learn key concepts", "Build one practical milestone", or "Review and improve output"',
    '- Show dependency order clearly: fundamentals -> implementation -> practice -> project -> revision/interview',
    '- Include important keywords for the role inside task titles and descriptions',
    '- Every phase should feel like a real step-by-step workflow, not a motivational checklist',
    '- Also generate roadmapMapSections for rendering a roadmap.sh-style branch map',
    '- roadmapMapSections should contain central categories and left/right relevant subtopics',
    '- Use priority values: essential, alternative, optional',
    '- For tools and ecosystem choices, alternatives should appear as siblings or child nodes',
    '- Write all content in English only',
    '- Task descriptions must contain real learning actions, not generic phrases like "focus on" or "work on"',
    '- Prefer 4 to 8 tasks per phase depending on depth',
    '- Order topics by dependency, from fundamentals to advanced work',
    '- Make phases suitable for rendering as connected roadmap blocks',
    '',
    'Output JSON schema:',
    '{',
    '  "title": "string",',
    '  "targetRole": "string",',
    '  "summary": "string",',
    '  "estimatedDuration": "string",',
    '  "phases": [',
    '    {',
    '      "phaseTitle": "string",',
    '      "duration": "string",',
    '      "objective": "string",',
    '      "tasks": [',
    '        {',
    '          "title": "string",',
    '          "description": "string",',
    '          "resources": ["string"],',
    '          "deliverable": "string",',
    '          "status": false',
    '        }',
    '      ]',
    '    }',
    '  ],',
    '  "roadmapMapSections": [',
    '    {',
    '      "title": "string",',
    '      "priority": "essential|alternative|optional",',
    '      "leftItems": [',
    '        {',
    '          "label": "string",',
    '          "priority": "essential|alternative|optional",',
    '          "children": [',
    '            { "label": "string", "priority": "essential|alternative|optional" }',
    '          ]',
    '        }',
    '      ],',
    '      "rightItems": [',
    '        {',
    '          "label": "string",',
    '          "priority": "essential|alternative|optional",',
    '          "children": [',
    '            { "label": "string", "priority": "essential|alternative|optional" }',
    '          ]',
    '        }',
    '      ]',
    '    }',
    '  ],',
    '  "finalOutcome": "string",',
    '  "recommendations": ["string"]',
    '}',
  ].join('\n');
}

async function generateStructuredRoadmap(input) {
  const prompt = buildRoadmapPrompt(input);
  let rawText;

  try {
    rawText = await generateText(prompt);
  } catch (error) {
    if (error?.statusCode === 429) {
      return buildFallbackRoadmap(input);
    }
    throw error;
  }

  try {
    const parsed = parseRoadmapJson(rawText);
    return normalizeRoadmapPayload(parsed, input);
  } catch (firstError) {
    try {
      const repairPrompt = [
        'Convert the following content into STRICT valid JSON using the required roadmap schema.',
        'Return only JSON with no markdown fences or explanation.',
        '',
        rawText,
      ].join('\n');

      const repairedText = await generateText(repairPrompt);
      const repairedPayload = parseRoadmapJson(repairedText);
      return normalizeRoadmapPayload(repairedPayload, input);
    } catch (repairError) {
      if (repairError?.statusCode === 429 || firstError?.statusCode === 502) {
        return buildFallbackRoadmap(input);
      }
      throw repairError;
    }
  }
}

async function createRoadmap({ createdBy, input }) {
  const roadmapPayload = await generateStructuredRoadmap(input);

  return Roadmap.create({
    createdBy,
    input,
    ...roadmapPayload,
    provider: 'gemini',
  });
}

async function getRoadmapHistory(createdBy) {
  return Roadmap.find({
    $or: [{ createdBy }, { userId: createdBy }],
  }).sort({ createdAt: -1 });
}

async function getRoadmapById({ roadmapId, createdBy }) {
  const roadmap = await Roadmap.findOne({
    _id: roadmapId,
    $or: [{ createdBy }, { userId: createdBy }],
  });
  if (!roadmap) {
    throw createAppError('Roadmap not found.', 404);
  }

  return roadmap;
}

async function toggleRoadmapTask({ roadmapId, createdBy, phaseIndex, taskIndex }) {
  const roadmap = await getRoadmapById({ roadmapId, createdBy });

  const phase = roadmap.phases[phaseIndex];
  if (!phase) {
    throw createAppError('Invalid phaseIndex.', 400);
  }

  const task = phase.tasks[taskIndex];
  if (!task) {
    throw createAppError('Invalid taskIndex.', 400);
  }

  task.status = !task.status;
  await roadmap.save();

  return roadmap;
}

module.exports = {
  buildRoadmapPrompt,
  createRoadmap,
  generateStructuredRoadmap,
  getCuratedMapSectionsForRole,
  getRoadmapById,
  getRoadmapHistory,
  toggleRoadmapTask,
};
