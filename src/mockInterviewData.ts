export interface MockQuestion {
  id: number;
  category: string;
  question: string;
  keywords: string[];
}

export interface QuestionEvaluation {
  id: number;
  question: string;
  answer: string;
  score: number;
  maxMarks: number;
  feedback: 'Good answer' | 'Partially correct' | 'Needs improvement';
  feedbackDetail: string;
  matchedKeywords: string[];
  missingKeywords: string[];
}

export interface InterviewRecord {
  id: number;
  userId: number;
  interviewType: string;
  topic: string;
  score: number;
  totalQuestions: number;
  totalScore: number;
  maxTotalScore: number;
  overallMessage: string;
  questionResults: QuestionEvaluation[];
  createdAt: string;
}

export const INTERVIEW_CATEGORIES: string[] = [
  'Python Programming',
  'Database Management System',
  'SQL',
  'Web Development',
  'Computer Fundamentals',
  'HR Interview',
];

export const QUESTION_BANK: Record<string, MockQuestion[]> = {
  'Python Programming': [
    {
      id: 1,
      category: 'Python Programming',
      question: 'What is the difference between a list and a tuple in Python?',
      keywords: ['mutable', 'immutable', 'square brackets', 'parentheses', 'change'],
    },
    {
      id: 2,
      category: 'Python Programming',
      question: 'Explain how Python dictionaries store data and why key lookup is fast.',
      keywords: ['key', 'value', 'hash', 'unique', 'mapping'],
    },
    {
      id: 3,
      category: 'Python Programming',
      question: 'What is the purpose of the __init__ method in a Python class?',
      keywords: ['constructor', 'object', 'initialize', 'attributes', 'self'],
    },
    {
      id: 4,
      category: 'Python Programming',
      question: 'How do try, except, and finally blocks work in Python exception handling?',
      keywords: ['error', 'exception', 'catch', 'always', 'cleanup'],
    },
    {
      id: 5,
      category: 'Python Programming',
      question: 'What is a Python virtual environment and why should developers use it?',
      keywords: ['isolated', 'dependencies', 'packages', 'versions', 'project'],
    },
  ],
  'Database Management System': [
    {
      id: 6,
      category: 'Database Management System',
      question: 'What is normalization in a DBMS, and why is it important?',
      keywords: ['redundancy', 'duplicate', 'tables', 'integrity', 'dependency'],
    },
    {
      id: 7,
      category: 'Database Management System',
      question: 'Explain the difference between a Primary Key and a Foreign Key.',
      keywords: ['unique', 'null', 'reference', 'relationship', 'table'],
    },
    {
      id: 8,
      category: 'Database Management System',
      question: 'What are the ACID properties of a database transaction?',
      keywords: ['atomicity', 'consistency', 'isolation', 'durability', 'transaction'],
    },
    {
      id: 9,
      category: 'Database Management System',
      question: 'What is the difference between DBMS and RDBMS?',
      keywords: ['relational', 'tables', 'rows', 'columns', 'foreign key'],
    },
    {
      id: 10,
      category: 'Database Management System',
      question: 'What is database indexing and what trade-off does it introduce?',
      keywords: ['search', 'faster', 'lookup', 'storage', 'insert'],
    },
  ],
  SQL: [
    {
      id: 11,
      category: 'SQL',
      question: 'What is the difference between the WHERE and HAVING clauses in SQL?',
      keywords: ['rows', 'group by', 'aggregate', 'filter', 'before'],
    },
    {
      id: 12,
      category: 'SQL',
      question: 'Explain the difference between INNER JOIN and LEFT JOIN.',
      keywords: ['matching', 'left', 'null', 'unmatched', 'tables'],
    },
    {
      id: 13,
      category: 'SQL',
      question: 'What is the difference between DELETE, TRUNCATE, and DROP commands?',
      keywords: ['rows', 'where', 'rollback', 'structure', 'table'],
    },
    {
      id: 14,
      category: 'SQL',
      question: 'What are SQL aggregate functions? Give at least three examples.',
      keywords: ['count', 'sum', 'avg', 'min', 'max'],
    },
    {
      id: 15,
      category: 'SQL',
      question: 'Why should parameterized queries be used instead of string concatenation in SQL?',
      keywords: ['sql injection', 'security', 'placeholder', 'input', 'safe'],
    },
  ],
  'Web Development': [
    {
      id: 16,
      category: 'Web Development',
      question: 'What is the difference between HTTP GET and POST requests?',
      keywords: ['url', 'body', 'data', 'submit', 'sensitive'],
    },
    {
      id: 17,
      category: 'Web Development',
      question: 'Explain the roles of HTML, CSS, and JavaScript in a web application.',
      keywords: ['structure', 'style', 'layout', 'behavior', 'interactive'],
    },
    {
      id: 18,
      category: 'Web Development',
      question: 'What is a session in web development, and how does Flask use cookies for sessions?',
      keywords: ['user', 'state', 'cookie', 'server', 'signed'],
    },
    {
      id: 19,
      category: 'Web Development',
      question: 'What is responsive web design and how do CSS media queries help achieve it?',
      keywords: ['screen', 'mobile', 'breakpoint', 'layout', 'viewport'],
    },
    {
      id: 20,
      category: 'Web Development',
      question: 'What do HTTP status codes 200, 302, 404, and 500 mean?',
      keywords: ['ok', 'redirect', 'not found', 'server error', 'response'],
    },
  ],
  'Computer Fundamentals': [
    {
      id: 21,
      category: 'Computer Fundamentals',
      question: 'What is the difference between a process and a thread in an operating system?',
      keywords: ['memory', 'independent', 'lightweight', 'shared', 'execution'],
    },
    {
      id: 22,
      category: 'Computer Fundamentals',
      question: 'Explain the four main pillars of Object-Oriented Programming (OOP).',
      keywords: ['encapsulation', 'inheritance', 'polymorphism', 'abstraction', 'class'],
    },
    {
      id: 23,
      category: 'Computer Fundamentals',
      question: 'What is the difference between RAM and ROM?',
      keywords: ['volatile', 'temporary', 'permanent', 'read', 'boot'],
    },
    {
      id: 24,
      category: 'Computer Fundamentals',
      question: 'What is the difference between a stack and a queue data structure?',
      keywords: ['lifo', 'fifo', 'push', 'pop', 'order'],
    },
    {
      id: 25,
      category: 'Computer Fundamentals',
      question: 'What happens when you type a URL into a browser and press Enter (DNS and TCP/IP)?',
      keywords: ['dns', 'ip address', 'server', 'http', 'response'],
    },
  ],
  'HR Interview': [
    {
      id: 26,
      category: 'HR Interview',
      question: 'How would you introduce yourself effectively in a campus placement interview?',
      keywords: ['education', 'skills', 'project', 'strength', 'goal'],
    },
    {
      id: 27,
      category: 'HR Interview',
      question: 'Describe a technical challenge you faced in a college project and how you solved it.',
      keywords: ['problem', 'solution', 'debug', 'learned', 'team'],
    },
    {
      id: 28,
      category: 'HR Interview',
      question: 'What are your key strengths and one area you are actively improving?',
      keywords: ['strength', 'example', 'improve', 'learning', 'practice'],
    },
    {
      id: 29,
      category: 'HR Interview',
      question: 'Why do you want to join our company and start your career in this role?',
      keywords: ['company', 'growth', 'skills', 'contribute', 'learn'],
    },
    {
      id: 30,
      category: 'HR Interview',
      question: 'How do you handle tight deadlines or disagreements when working in a team?',
      keywords: ['communication', 'prioritize', 'listen', 'collaborate', 'deadline'],
    },
  ],
};

export function evaluateAnswerText(answerText: string, keywords: string[]) {
  const cleaned = answerText.trim().toLowerCase();
  const totalKeywords = keywords.length;
  const maxMarks = 10;

  if (!cleaned) {
    return {
      score: 0,
      maxMarks,
      matchedKeywords: [] as string[],
      missingKeywords: [...keywords],
      feedback: 'Needs improvement' as const,
      feedbackDetail: 'No answer was entered. Review the suggested keywords to structure a response.',
    };
  }

  const matched = keywords.filter((kw) => cleaned.includes(kw.toLowerCase()));
  const missing = keywords.filter((kw) => !cleaned.includes(kw.toLowerCase()));
  const ratio = totalKeywords > 0 ? matched.length / totalKeywords : 0;
  const marks = Math.round(ratio * maxMarks);

  let feedback: 'Good answer' | 'Partially correct' | 'Needs improvement';
  let feedbackDetail: string;

  if (ratio >= 0.6) {
    feedback = 'Good answer';
    feedbackDetail = `Covered ${matched.length} of ${totalKeywords} expected key points.`;
  } else if (ratio >= 0.25 || matched.length >= 1) {
    feedback = 'Partially correct';
    feedbackDetail = `Mentioned ${matched.length} of ${totalKeywords} key points. Try including missing concepts.`;
  } else {
    feedback = 'Needs improvement';
    feedbackDetail = 'Expected technical or structured keywords were missing from this response.';
  }

  return {
    score: marks,
    maxMarks,
    matchedKeywords: matched,
    missingKeywords: missing,
    feedback,
    feedbackDetail,
  };
}
