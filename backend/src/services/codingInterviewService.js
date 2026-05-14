const fetch = require("node-fetch");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { generateText } = require("./geminiService");

const languageIds = {
  cpp: 54,
  java: 62,
  python: 71,
  javascript: 63,
  sql: 82,
};

const executionTimeoutMs = Number(process.env.CODE_RUN_TIMEOUT_MS || 10000);
const judge0DefaultUrl = "https://ce.judge0.com";
const fallbackRotation = new Map();

function parseJsonObject(text) {
  const value = String(text || "");
  const first = value.indexOf("{");
  const last = value.lastIndexOf("}");
  if (first === -1 || last === -1) throw new Error("AI did not return JSON");
  return JSON.parse(value.slice(first, last + 1));
}

function normalizeList(value, fallback = []) {
  return Array.isArray(value) ? value.map((item) => String(item).trim()).filter(Boolean) : fallback;
}

function normalizeScore(value, fallback = 0) {
  const score = Number(value);
  if (Number.isNaN(score)) return fallback;
  return Math.max(0, Math.min(100, score <= 10 ? Math.round(score * 10) : Math.round(score)));
}

function removeTempDir(tempDir) {
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch (_error) {
    setTimeout(() => fs.rm(tempDir, { recursive: true, force: true }, () => {}), 1000).unref?.();
  }
}

function starterCode() {
  return {
    cpp: "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  ios::sync_with_stdio(false);\n  cin.tie(nullptr);\n\n  // write your solution\n  return 0;\n}\n",
    java: "import java.util.*;\n\nclass Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    // write your solution\n  }\n}\n",
    python: "def solve():\n    # write your solution\n    pass\n\nsolve()\n",
    javascript: "const fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim();\n\nfunction solve(input) {\n  // write your solution\n  return '';\n}\n\nconsole.log(solve(input));\n",
    sql: "-- Input lines are available in input_lines(line_no, line).\n-- Helper functions: token(line, n) and token_int(line, n) use 1-based token indexes.\n-- Return the answer with a final SELECT.\n\nSELECT line FROM input_lines ORDER BY line_no;\n",
  };
}

function withStarterCode(problem) {
  return { ...problem, starterCode: starterCode() };
}

function pickFallback(topicKey, problems) {
  const current = fallbackRotation.get(topicKey) || 0;
  fallbackRotation.set(topicKey, current + 1);
  return withStarterCode(problems[current % problems.length]);
}

function normalizeDifficulty(value) {
  const normalized = String(value || "").toLowerCase();
  if (normalized.includes("hard")) return "hard";
  if (normalized.includes("medium") || normalized.includes("mid")) return "medium";
  return "easy";
}

function normalizeTopic(value) {
  const normalized = String(value || "array").toLowerCase().replace(/[^a-z0-9+# ]/g, " ");
  const aliases = [
    ["graph", ["graph", "bfs", "dfs", "dijkstra", "topological", "topo"]],
    ["array", ["array", "arrays", "sliding window", "two pointer", "prefix sum"]],
    ["string", ["string", "strings", "palindrome", "anagram"]],
    ["dp", ["dp", "dynamic programming", "dynamic"]],
    ["tree", ["tree", "binary tree", "bst"]],
    ["stack", ["stack", "queue", "monotonic"]],
    ["linked-list", ["linked list", "linked-list", "list"]],
    ["binary-search", ["binary search", "search"]],
    ["sql", ["sql", "dbms", "database"]],
  ];

  return aliases.find(([_key, values]) => values.some((alias) => normalized.includes(alias)))?.[0] || normalized.trim() || "array";
}

const problemBank = {
  graph: {
    easy: [
      {
        title: "Number of Connected Components",
        description: "You are given an undirected graph with n nodes numbered from 1 to n and m edges. Print the number of connected components in the graph.",
        constraints: ["1 <= n <= 10^5", "0 <= m <= 2 * 10^5", "1 <= u, v <= n"],
        examples: [
          { input: "5 3\n1 2\n2 3\n4 5", expectedOutput: "2", explanation: "Nodes {1,2,3} form one component and nodes {4,5} form another." },
          { input: "4 0", expectedOutput: "4", explanation: "With no edges, every node is its own component." },
        ],
        inputFormat: "First line contains n and m. The next m lines contain an undirected edge u v.",
        outputFormat: "Print a single integer: the number of connected components.",
        hiddenTestCases: [
          { input: "1 0", expectedOutput: "1", hidden: true },
          { input: "6 4\n1 2\n2 3\n3 1\n5 6", expectedOutput: "3", hidden: true },
          { input: "3 2\n1 2\n2 3", expectedOutput: "1", hidden: true },
        ],
        expectedSolutionApproach: "Build an adjacency list and run BFS or DFS from every unvisited node.",
        timeComplexity: "O(n + m)",
        spaceComplexity: "O(n + m)",
      },
      {
        title: "Reachable Cities",
        description: "A road map has n cities and m bidirectional roads. Starting from city 1, print how many cities can be visited including city 1.",
        constraints: ["1 <= n <= 10^5", "0 <= m <= 2 * 10^5"],
        examples: [
          { input: "5 3\n1 2\n2 3\n4 5", expectedOutput: "3", explanation: "Cities 1, 2, and 3 are reachable from city 1." },
          { input: "3 1\n2 3", expectedOutput: "1", explanation: "City 1 has no road connected to it." },
        ],
        inputFormat: "First line contains n and m. The next m lines contain u v.",
        outputFormat: "Print the count of cities reachable from city 1.",
        hiddenTestCases: [
          { input: "4 3\n1 2\n2 4\n1 3", expectedOutput: "4", hidden: true },
          { input: "2 0", expectedOutput: "1", hidden: true },
          { input: "6 3\n2 3\n3 4\n5 6", expectedOutput: "1", hidden: true },
        ],
        expectedSolutionApproach: "Run BFS or DFS from node 1 and count visited nodes.",
        timeComplexity: "O(n + m)",
        spaceComplexity: "O(n + m)",
      },
    ],
    medium: [
      {
        title: "Shortest Path in an Unweighted Graph",
        description: "Given an undirected unweighted graph, print the minimum number of edges needed to go from node 1 to node n. If node n is not reachable, print -1.",
        constraints: ["1 <= n <= 10^5", "0 <= m <= 2 * 10^5"],
        examples: [
          { input: "5 5\n1 2\n2 5\n1 3\n3 4\n4 5", expectedOutput: "2", explanation: "The shortest path is 1 -> 2 -> 5." },
          { input: "4 1\n1 2", expectedOutput: "-1", explanation: "Node 4 is not reachable from node 1." },
        ],
        inputFormat: "First line contains n and m. The next m lines contain u v.",
        outputFormat: "Print the shortest distance from node 1 to node n, or -1.",
        hiddenTestCases: [
          { input: "3 2\n1 2\n2 3", expectedOutput: "2", hidden: true },
          { input: "6 4\n1 2\n2 3\n4 5\n5 6", expectedOutput: "-1", hidden: true },
          { input: "1 0", expectedOutput: "0", hidden: true },
        ],
        expectedSolutionApproach: "Use BFS from node 1 because every edge has equal weight.",
        timeComplexity: "O(n + m)",
        spaceComplexity: "O(n + m)",
      },
      {
        title: "Cycle Detection in Undirected Graph",
        description: "You are given an undirected graph. Print YES if the graph contains at least one cycle, otherwise print NO.",
        constraints: ["1 <= n <= 10^5", "0 <= m <= 2 * 10^5"],
        examples: [
          { input: "3 3\n1 2\n2 3\n3 1", expectedOutput: "YES", explanation: "The three edges form a cycle." },
          { input: "4 2\n1 2\n3 4", expectedOutput: "NO", explanation: "Both components are simple chains." },
        ],
        inputFormat: "First line contains n and m. The next m lines contain u v.",
        outputFormat: "Print YES or NO.",
        hiddenTestCases: [
          { input: "5 4\n1 2\n2 3\n3 4\n4 5", expectedOutput: "NO", hidden: true },
          { input: "5 5\n1 2\n2 3\n3 1\n4 5\n2 4", expectedOutput: "YES", hidden: true },
          { input: "2 1\n1 2", expectedOutput: "NO", hidden: true },
        ],
        expectedSolutionApproach: "Run DFS with parent tracking or use DSU to detect an edge joining nodes already in the same set.",
        timeComplexity: "O(n + m)",
        spaceComplexity: "O(n + m)",
      },
    ],
    hard: [
      {
        title: "Count Shortest Paths",
        description: "Given an undirected unweighted graph, count how many shortest paths exist from node 1 to node n. Print the answer modulo 1000000007. If node n is unreachable, print 0.",
        constraints: ["1 <= n <= 10^5", "0 <= m <= 2 * 10^5"],
        examples: [
          { input: "4 4\n1 2\n1 3\n2 4\n3 4", expectedOutput: "2", explanation: "The shortest paths are 1-2-4 and 1-3-4." },
          { input: "3 1\n1 2", expectedOutput: "0", explanation: "Node 3 cannot be reached." },
        ],
        inputFormat: "First line contains n and m. The next m lines contain u v.",
        outputFormat: "Print the count of shortest paths from node 1 to node n modulo 1000000007.",
        hiddenTestCases: [
          { input: "5 6\n1 2\n1 3\n2 4\n3 4\n4 5\n2 5", expectedOutput: "1", hidden: true },
          { input: "5 5\n1 2\n1 3\n2 5\n3 5\n4 5", expectedOutput: "2", hidden: true },
          { input: "1 0", expectedOutput: "1", hidden: true },
        ],
        expectedSolutionApproach: "Run BFS and maintain both distance and number of ways for each node.",
        timeComplexity: "O(n + m)",
        spaceComplexity: "O(n + m)",
      },
    ],
  },
  array: {
    easy: [
      {
        title: "Pair Sum Exists",
        description: "Given n integers and a target k, print YES if any two different elements have sum k, otherwise print NO.",
        constraints: ["2 <= n <= 10^5", "-10^9 <= value, k <= 10^9"],
        examples: [
          { input: "5 9\n2 7 11 15 1", expectedOutput: "YES", explanation: "2 + 7 = 9." },
          { input: "4 8\n1 2 3 4", expectedOutput: "NO", explanation: "No pair sums to 8." },
        ],
        inputFormat: "First line contains n and k. Second line contains n integers.",
        outputFormat: "Print YES or NO.",
        hiddenTestCases: [
          { input: "2 6\n3 3", expectedOutput: "YES", hidden: true },
          { input: "3 10\n5 1 4", expectedOutput: "NO", hidden: true },
          { input: "6 0\n-1 2 1 4 -2 8", expectedOutput: "YES", hidden: true },
        ],
        expectedSolutionApproach: "Use a hash set while scanning values.",
        timeComplexity: "O(n)",
        spaceComplexity: "O(n)",
      },
    ],
    medium: [
      {
        title: "Minimum Size Subarray Sum",
        description: "Given n positive integers and a target k, print the length of the smallest contiguous subarray whose sum is at least k. If no such subarray exists, print -1.",
        constraints: ["1 <= n <= 10^5", "1 <= k <= 10^12", "All array values are positive"],
        examples: [
          { input: "6 11\n1 2 3 4 5 6", expectedOutput: "2", explanation: "The subarray [5, 6] has sum 11." },
          { input: "3 20\n5 5 5", expectedOutput: "-1", explanation: "Total sum is less than 20." },
        ],
        inputFormat: "First line contains n and k. Second line contains n positive integers.",
        outputFormat: "Print the minimum length or -1.",
        hiddenTestCases: [
          { input: "5 7\n2 1 5 2 3", expectedOutput: "2", hidden: true },
          { input: "1 4\n4", expectedOutput: "1", hidden: true },
          { input: "4 100\n1 2 3 4", expectedOutput: "-1", hidden: true },
        ],
        expectedSolutionApproach: "Use a sliding window and shrink while the sum is at least k.",
        timeComplexity: "O(n)",
        spaceComplexity: "O(1)",
      },
    ],
    hard: [
      {
        title: "Subarrays With Sum K",
        description: "Given n integers and a target k, count how many contiguous subarrays have sum exactly k.",
        constraints: ["1 <= n <= 2 * 10^5", "-10^9 <= value, k <= 10^9"],
        examples: [
          { input: "5 3\n1 2 1 2 1", expectedOutput: "4", explanation: "There are four subarrays with sum 3." },
          { input: "3 0\n0 0 0", expectedOutput: "6", explanation: "Every non-empty subarray has sum 0." },
        ],
        inputFormat: "First line contains n and k. Second line contains n integers.",
        outputFormat: "Print the count of subarrays with sum k.",
        hiddenTestCases: [
          { input: "4 2\n1 1 1 1", expectedOutput: "3", hidden: true },
          { input: "5 -1\n-1 0 1 -1 1", expectedOutput: "5", hidden: true },
          { input: "1 5\n5", expectedOutput: "1", hidden: true },
        ],
        expectedSolutionApproach: "Maintain prefix sums and count previous prefixes equal to currentSum - k.",
        timeComplexity: "O(n)",
        spaceComplexity: "O(n)",
      },
    ],
  },
  string: {
    easy: [
      {
        title: "First Non-Repeating Character",
        description: "Given a lowercase string s, print the first character that appears exactly once. If every character repeats, print -1.",
        constraints: ["1 <= |s| <= 10^5", "s contains lowercase English letters"],
        examples: [
          { input: "leetcode", expectedOutput: "l", explanation: "l is the first character with frequency 1." },
          { input: "aabb", expectedOutput: "-1", explanation: "Every character appears more than once." },
        ],
        inputFormat: "One line contains string s.",
        outputFormat: "Print the first non-repeating character or -1.",
        hiddenTestCases: [
          { input: "swiss", expectedOutput: "w", hidden: true },
          { input: "zz", expectedOutput: "-1", hidden: true },
          { input: "a", expectedOutput: "a", hidden: true },
        ],
        expectedSolutionApproach: "Count character frequencies, then scan the string from left to right.",
        timeComplexity: "O(n)",
        spaceComplexity: "O(1)",
      },
    ],
    medium: [
      {
        title: "Longest Substring Without Repeating Characters",
        description: "Given a string s, print the length of the longest substring with all distinct characters.",
        constraints: ["1 <= |s| <= 10^5"],
        examples: [
          { input: "abcabcbb", expectedOutput: "3", explanation: "abc is the longest distinct substring." },
          { input: "bbbbb", expectedOutput: "1", explanation: "Only one distinct character can be taken." },
        ],
        inputFormat: "One line contains string s.",
        outputFormat: "Print the maximum length.",
        hiddenTestCases: [
          { input: "pwwkew", expectedOutput: "3", hidden: true },
          { input: "abcdef", expectedOutput: "6", hidden: true },
          { input: "abba", expectedOutput: "2", hidden: true },
        ],
        expectedSolutionApproach: "Use a sliding window with last seen positions.",
        timeComplexity: "O(n)",
        spaceComplexity: "O(min(n, alphabet))",
      },
    ],
    hard: [
      {
        title: "Minimum Window Substring",
        description: "Given strings s and t, print the length of the smallest substring of s that contains every character of t with required frequency. If no such window exists, print -1.",
        constraints: ["1 <= |s|, |t| <= 10^5"],
        examples: [
          { input: "ADOBECODEBANC\nABC", expectedOutput: "4", explanation: "BANC is the minimum window." },
          { input: "a\naa", expectedOutput: "-1", explanation: "s does not contain two a characters." },
        ],
        inputFormat: "First line contains s. Second line contains t.",
        outputFormat: "Print the length of the minimum valid window, or -1.",
        hiddenTestCases: [
          { input: "aaabcbc\nabc", expectedOutput: "3", hidden: true },
          { input: "abc\nz", expectedOutput: "-1", hidden: true },
          { input: "ab\nb", expectedOutput: "1", hidden: true },
        ],
        expectedSolutionApproach: "Use a sliding window with required and current frequency maps.",
        timeComplexity: "O(|s| + |t|)",
        spaceComplexity: "O(alphabet)",
      },
    ],
  },
  dp: {
    easy: [
      {
        title: "Climbing Stairs",
        description: "You can climb either 1 or 2 steps at a time. Given n, print the number of distinct ways to reach the nth step modulo 1000000007.",
        constraints: ["1 <= n <= 10^6"],
        examples: [
          { input: "2", expectedOutput: "2", explanation: "The ways are 1+1 and 2." },
          { input: "3", expectedOutput: "3", explanation: "The ways are 1+1+1, 1+2, and 2+1." },
        ],
        inputFormat: "One line contains n.",
        outputFormat: "Print the number of ways modulo 1000000007.",
        hiddenTestCases: [
          { input: "1", expectedOutput: "1", hidden: true },
          { input: "5", expectedOutput: "8", hidden: true },
          { input: "10", expectedOutput: "89", hidden: true },
        ],
        expectedSolutionApproach: "Use Fibonacci-style DP with two rolling variables.",
        timeComplexity: "O(n)",
        spaceComplexity: "O(1)",
      },
    ],
    medium: [
      {
        title: "Minimum Coins",
        description: "Given n coin denominations and an amount x, print the minimum number of coins needed to make x. If it is impossible, print -1.",
        constraints: ["1 <= n <= 100", "1 <= x <= 10^5"],
        examples: [
          { input: "3 11\n1 2 5", expectedOutput: "3", explanation: "5 + 5 + 1 uses three coins." },
          { input: "1 3\n2", expectedOutput: "-1", explanation: "Amount 3 cannot be made with only coin 2." },
        ],
        inputFormat: "First line contains n and x. Second line contains n coin values.",
        outputFormat: "Print the minimum number of coins or -1.",
        hiddenTestCases: [
          { input: "3 6\n1 3 4", expectedOutput: "2", hidden: true },
          { input: "2 7\n2 4", expectedOutput: "-1", hidden: true },
          { input: "4 0\n1 2 3 4", expectedOutput: "0", hidden: true },
        ],
        expectedSolutionApproach: "Use one-dimensional DP where dp[sum] stores minimum coins.",
        timeComplexity: "O(n * x)",
        spaceComplexity: "O(x)",
      },
    ],
    hard: [
      {
        title: "Longest Increasing Subsequence",
        description: "Given n integers, print the length of the longest strictly increasing subsequence.",
        constraints: ["1 <= n <= 2 * 10^5"],
        examples: [
          { input: "6\n10 9 2 5 3 7", expectedOutput: "3", explanation: "One LIS is 2, 3, 7." },
          { input: "5\n5 4 3 2 1", expectedOutput: "1", explanation: "Any single element is valid." },
        ],
        inputFormat: "First line contains n. Second line contains n integers.",
        outputFormat: "Print the LIS length.",
        hiddenTestCases: [
          { input: "8\n10 9 2 5 3 7 101 18", expectedOutput: "4", hidden: true },
          { input: "4\n1 2 3 4", expectedOutput: "4", hidden: true },
          { input: "3\n2 2 2", expectedOutput: "1", hidden: true },
        ],
        expectedSolutionApproach: "Use patience sorting with binary search over tail values.",
        timeComplexity: "O(n log n)",
        spaceComplexity: "O(n)",
      },
    ],
  },
};

function dbmsFallbackProblem({ company, role }) {
  return pickFallback("dbms", [
    {
      title: "Department Salary Aggregation",
    description: `You are given rows from an Employees table for a ${role} interview at ${company}. Each row contains employee_id, department_name, and salary. Simulate a DBMS GROUP BY query and print the department with the highest average salary. If two departments have the same average, print the lexicographically smaller department name.`,
    constraints: ["1 <= n <= 10^5", "1 <= salary <= 10^9", "department_name contains no spaces"],
    examples: [
      {
        input: "5\n101 Engineering 90000\n102 HR 50000\n103 Engineering 70000\n104 Sales 60000\n105 HR 70000",
        expectedOutput: "Engineering",
        explanation: "Engineering average is 80000, HR average is 60000, and Sales average is 60000.",
        hidden: false,
      },
      {
        input: "4\n1 DB 100\n2 API 200\n3 DB 300\n4 API 200",
        expectedOutput: "API",
        explanation: "API and DB both average 200, so the lexicographically smaller department is printed.",
        hidden: false,
      },
    ],
    inputFormat: "First line contains n. The next n lines contain employee_id department_name salary.",
    outputFormat: "Print the department_name with the highest average salary.",
    hiddenTestCases: [
      { input: "3\n1 A 10\n2 B 20\n3 B 40", expectedOutput: "B", hidden: true },
      { input: "2\n11 Z 50\n12 A 50", expectedOutput: "A", hidden: true },
      { input: "1\n7 Infra 999", expectedOutput: "Infra", hidden: true },
    ],
    expectedSolutionApproach: "Use a hash map keyed by department to store salary sum and row count, then scan departments to compare average values by cross multiplication and apply lexicographic tie-breaking.",
    timeComplexity: "O(n + d)",
    spaceComplexity: "O(d)",
    },
    {
      title: "Primary Key Duplicate Detector",
      description: `You are validating imported rows for a Users table in a ${role} interview at ${company}. Each row has user_id and email. A DBMS primary key must be unique, so print the first user_id that appears more than once. If every user_id is unique, print UNIQUE.`,
      constraints: ["1 <= n <= 10^5", "1 <= user_id <= 10^9", "email contains no spaces"],
      examples: [
        {
          input: "5\n10 a@x.com\n20 b@x.com\n30 c@x.com\n20 d@x.com\n40 e@x.com",
          expectedOutput: "20",
          explanation: "user_id 20 appears twice, so it violates the primary key constraint.",
          hidden: false,
        },
        {
          input: "3\n1 a@x.com\n2 b@x.com\n3 c@x.com",
          expectedOutput: "UNIQUE",
          explanation: "No duplicate primary key exists.",
          hidden: false,
        },
      ],
      inputFormat: "First line contains n. The next n lines contain user_id email.",
      outputFormat: "Print the first duplicate user_id, otherwise print UNIQUE.",
      hiddenTestCases: [
        { input: "4\n5 a\n6 b\n5 c\n6 d", expectedOutput: "5", hidden: true },
        { input: "2\n100 x\n200 y", expectedOutput: "UNIQUE", hidden: true },
        { input: "6\n1 a\n2 b\n3 c\n4 d\n3 e\n2 f", expectedOutput: "3", hidden: true },
      ],
      expectedSolutionApproach: "Use a hash set of seen primary keys and stop at the first repeated user_id.",
      timeComplexity: "O(n)",
      spaceComplexity: "O(n)",
    },
    {
      title: "Inner Join Match Count",
      description: `You are given two simplified DBMS tables: Orders(order_id, customer_id) and Customers(customer_id). Count how many order rows survive an INNER JOIN with Customers on customer_id.`,
      constraints: ["1 <= orders, customers <= 10^5", "1 <= id <= 10^9"],
      examples: [
        {
          input: "5 3\n1 10\n2 20\n3 10\n4 40\n5 30\n10\n30\n50",
          expectedOutput: "3",
          explanation: "Orders with customer_id 10, 10, and 30 match Customers.",
          hidden: false,
        },
        {
          input: "3 2\n1 7\n2 8\n3 9\n1\n2",
          expectedOutput: "0",
          explanation: "No order has a customer_id present in Customers.",
          hidden: false,
        },
      ],
      inputFormat: "First line contains o c. Next o lines contain order_id customer_id. Next c lines contain customer_id.",
      outputFormat: "Print the number of Orders rows that match a Customers row.",
      hiddenTestCases: [
        { input: "2 1\n11 5\n12 5\n5", expectedOutput: "2", hidden: true },
        { input: "4 2\n1 1\n2 2\n3 3\n4 4\n2\n4", expectedOutput: "2", hidden: true },
        { input: "1 1\n99 100\n200", expectedOutput: "0", hidden: true },
      ],
      expectedSolutionApproach: "Store customer ids in a hash set, then count order rows whose customer_id exists in the set.",
      timeComplexity: "O(o + c)",
      spaceComplexity: "O(c)",
    },
  ]);
}

function fallbackProblem({ company, role, difficulty, topic }) {
  const topicKey = normalizeTopic(topic);
  const difficultyKey = normalizeDifficulty(difficulty);

  if (topicKey === "sql") {
    return dbmsFallbackProblem({ company, role });
  }

  const topicProblems = problemBank[topicKey];
  if (topicProblems) {
    const levelProblems = topicProblems[difficultyKey] || topicProblems.medium || topicProblems.easy || topicProblems.hard;
    return pickFallback(`${topicKey}:${difficultyKey}`, levelProblems);
  }

  return pickFallback(`${topicKey || "general"}:${difficultyKey}`, [
    {
      title: `${topic} Practice Challenge`,
      description: `Solve a ${String(difficulty || "easy").toLowerCase()} ${topic} problem for a ${role} interview at ${company}. Given n task scores, print how many scores are strictly greater than the average score.`,
      constraints: ["1 <= n <= 10^5", "0 <= score <= 10^9"],
      examples: [
        {
          input: "5\n1 2 3 4 5",
          expectedOutput: "2",
          explanation: "The average is 3, and scores 4 and 5 are strictly greater than it.",
          hidden: false,
        },
      ],
      inputFormat: "First line contains n. Second line contains n integers.",
      outputFormat: "Print the number of values strictly greater than the average.",
      hiddenTestCases: [
        { input: "3\n10 10 10", expectedOutput: "0", hidden: true },
        { input: "4\n1 1 1 10", expectedOutput: "1", hidden: true },
      ],
      expectedSolutionApproach: "Compute the sum once, then compare each value using value * n > sum to avoid floating point precision.",
      timeComplexity: "O(n)",
      spaceComplexity: "O(1)",
    },
  ]);
}

function looksGenericPlaceholder(problem, topic) {
  const normalizedTopic = String(topic || "").toLowerCase();
  const searchable = `${problem?.title || ""}\n${problem?.description || ""}\n${problem?.examples?.[0]?.explanation || ""}`.toLowerCase();
  const firstInput = String(problem?.examples?.[0]?.input || "");
  const firstOutput = String(problem?.examples?.[0]?.expectedOutput || "");

  return (
    searchable.includes("sample placeholder") ||
    searchable.includes("process all values") ||
    (normalizedTopic.includes("dbms") && firstInput.trim() === "5\n1 2 3 4 5" && firstOutput.trim() === "15")
  );
}

async function generateCodingProblem(input) {
  const topicKey = normalizeTopic(input.topic);
  if (problemBank[topicKey] || topicKey === "sql") {
    return fallbackProblem(input);
  }

  const prompt = `Create one coding interview problem.

Candidate setup:
- Company: ${input.company}
- Role: ${input.role}
- Difficulty: ${input.difficulty}
- Topic: ${input.topic}

Return valid JSON only with this schema:
{
  "title": "string",
  "description": "string",
  "constraints": ["string"],
  "examples": [{"input":"string","expectedOutput":"string","explanation":"string"}],
  "inputFormat": "string",
  "outputFormat": "string",
  "hiddenTestCases": [{"input":"string","expectedOutput":"string"}],
  "expectedSolutionApproach": "string",
  "timeComplexity": "string",
  "spaceComplexity": "string",
  "starterCode": {
    "cpp": "string",
    "java": "string",
    "python": "string",
    "javascript": "string",
    "sql": "string"
  }
}

Rules:
- Make the problem realistic for ${input.company}.
- The problem must be strongly based on the selected topic: ${input.topic}.
- If topic is DBMS, SQL, or Database, create a database-themed executable problem using table rows encoded in stdin, such as joins, grouping, aggregation, keys, transactions, normalization, or constraints. Do not create an array-sum placeholder.
- If topic is OS, OOP, or DBMS, the problem may simulate the concept with stdin/stdout, but the statement must clearly test that subject.
- Include 2 sample examples and 3 hidden tests.
- The code must read from stdin and print to stdout.
- Keep hidden test cases deterministic and compact.`;

  try {
    const parsed = parseJsonObject(await generateText(prompt));
    const fallback = fallbackProblem(input);
    const problem = {
      ...fallback,
      ...parsed,
      constraints: normalizeList(parsed.constraints, fallback.constraints),
      examples: Array.isArray(parsed.examples) && parsed.examples.length ? parsed.examples : fallback.examples,
      hiddenTestCases:
        Array.isArray(parsed.hiddenTestCases) && parsed.hiddenTestCases.length
          ? parsed.hiddenTestCases.map((item) => ({ ...item, hidden: true }))
          : fallback.hiddenTestCases,
      starterCode: starterCode(),
    };
    return looksGenericPlaceholder(problem, input.topic) ? fallback : problem;
  } catch (_error) {
    return fallbackProblem(input);
  }
}

async function runWithJudge0({ code, language, input }) {
  const apiUrl = process.env.CODE_RUNNER_MODE === "local" ? "" : (process.env.JUDGE0_API_URL || judge0DefaultUrl);
  if (!apiUrl || language === "sql") {
    return runLocally({ code, language, input });
  }

  const headers = { "Content-Type": "application/json" };
  if (process.env.JUDGE0_API_KEY) headers["X-RapidAPI-Key"] = process.env.JUDGE0_API_KEY;
  if (process.env.JUDGE0_HOST) headers["X-RapidAPI-Host"] = process.env.JUDGE0_HOST;

  try {
    const submitResponse = await fetch(`${apiUrl.replace(/\/$/, "")}/submissions?base64_encoded=false&wait=true`, {
      method: "POST",
      headers,
      timeout: Number(process.env.JUDGE0_TIMEOUT_MS || 12000),
      body: JSON.stringify({
        source_code: code,
        language_id: languageIds[language] || languageIds.javascript,
        stdin: input || "",
      }),
    });

    const data = await submitResponse.json();
    if (!submitResponse.ok) {
      throw new Error(data?.message || "Judge0 execution failed");
    }

    return {
      configured: true,
      remote: true,
      status: data.status?.description || "Finished",
      stdout: data.stdout || "",
      stderr: data.stderr || "",
      compileOutput: data.compile_output || "",
      runtime: data.time || null,
      memory: data.memory || null,
      error: data.message || "",
    };
  } catch (_error) {
    return runLocally({ code, language, input });
  }
}

function runProcess(command, args, { input = "", cwd = process.cwd(), timeout = executionTimeoutMs } = {}) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    let stdout = "";
    let stderr = "";
    let settled = false;
    let child;

    try {
      child = spawn(command, args, {
        cwd,
        windowsHide: true,
      });
    } catch (error) {
      resolve({
        stdout,
        stderr,
        code: null,
        error: error.message,
        runtime: ((Date.now() - startedAt) / 1000).toFixed(3),
      });
      return;
    }

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill("SIGKILL");
      resolve({
        stdout,
        stderr,
        code: null,
        error: `Execution timed out after ${Math.round(timeout / 1000)} seconds.`,
        runtime: ((Date.now() - startedAt) / 1000).toFixed(3),
      });
    }, timeout);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr,
        code: null,
        error: error.message,
        runtime: ((Date.now() - startedAt) / 1000).toFixed(3),
      });
    });
    child.on("close", (codeValue) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr,
        code: codeValue,
        error: "",
        runtime: ((Date.now() - startedAt) / 1000).toFixed(3),
      });
    });

    if (input) child.stdin.write(input);
    child.stdin.end();
  });
}

async function runFirstAvailable(commands, args, options) {
  let lastResult = null;
  for (const command of commands) {
    const result = await runProcess(command, args, options);
    const missingCommand =
      result.error &&
      /not recognized|not found|ENOENT|cannot find/i.test(`${result.error}\n${result.stderr}`);
    if (!missingCommand) return result;
    lastResult = result;
  }
  return lastResult || { stdout: "", stderr: "", code: null, error: "No runtime found.", runtime: null };
}

function splitSqlStatements(sql) {
  const statements = [];
  let current = "";
  let quote = "";

  for (let index = 0; index < sql.length; index += 1) {
    const char = sql[index];
    const next = sql[index + 1];

    if (!quote && char === "-" && next === "-") {
      while (index < sql.length && sql[index] !== "\n") {
        current += sql[index];
        index += 1;
      }
      if (index < sql.length) current += sql[index];
      continue;
    }

    current += char;

    if ((char === "'" || char === '"') && sql[index - 1] !== "\\") {
      quote = quote === char ? "" : quote || char;
    }

    if (!quote && char === ";") {
      const statement = current.trim();
      if (statement) statements.push(statement);
      current = "";
    }
  }

  const tail = current.trim();
  if (tail) statements.push(tail);
  return statements;
}

function formatSqlRows(rows) {
  if (!rows.length) return "";
  const columns = Object.keys(rows[0]);
  return rows
    .map((row) => columns.map((column) => (row[column] === null || row[column] === undefined ? "" : String(row[column]))).join("\t"))
    .join("\n");
}

async function runSqlLocally({ code, input }) {
  const startedAt = Date.now();
  let db;

  try {
    const { DatabaseSync } = require("node:sqlite");
    db = new DatabaseSync(":memory:");
    db.exec("CREATE TABLE input_lines(line_no INTEGER PRIMARY KEY, line TEXT NOT NULL);");

    const insertLine = db.prepare("INSERT INTO input_lines(line_no, line) VALUES (?, ?)");
    String(input || "")
      .replace(/\r\n/g, "\n")
      .split("\n")
      .forEach((line, index) => insertLine.run(index + 1, line));

    db.function("token", { varargs: true }, (line, position) => String(line || "").trim().split(/\s+/)[Number(position) - 1] || "");
    db.function("token_int", { varargs: true }, (line, position) => Number(String(line || "").trim().split(/\s+/)[Number(position) - 1] || 0));
    db.function("line_count", () => String(input || "").replace(/\r\n/g, "\n").split("\n").filter((line) => line.length > 0).length);

    let stdout = "";
    const statements = splitSqlStatements(code);
    for (const statement of statements) {
      const normalized = statement.replace(/^\s*(--[^\n]*\n\s*)*/g, "").trim().toLowerCase();
      if (/^(select|with|pragma|explain)\b/.test(normalized)) {
        stdout = formatSqlRows(db.prepare(statement).all());
      } else {
        db.exec(statement);
        stdout = "OK";
      }
    }

    return {
      configured: true,
      local: true,
      status: "Accepted",
      stdout,
      stderr: "",
      compileOutput: "",
      runtime: ((Date.now() - startedAt) / 1000).toFixed(3),
      memory: null,
      error: "",
    };
  } catch (error) {
    return {
      configured: true,
      local: true,
      status: "Runtime Error",
      stdout: "",
      stderr: "",
      compileOutput: "",
      runtime: ((Date.now() - startedAt) / 1000).toFixed(3),
      memory: null,
      error: error.message || "SQL execution failed.",
    };
  } finally {
    try {
      db?.close?.();
    } catch (_error) {}
  }
}

async function runLocally({ code, language, input }) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "axis-code-run-"));
  try {
    let compileOutput = "";
    let result;

    if (language === "sql") {
      return runSqlLocally({ code, input });
    }

    if (language === "cpp") {
      const sourcePath = path.join(tempDir, "main.cpp");
      const binaryPath = path.join(tempDir, process.platform === "win32" ? "main.exe" : "main");
      fs.writeFileSync(sourcePath, code, "utf8");

      const compile = await runProcess("g++", [sourcePath, "-std=c++17", "-O2", "-o", binaryPath], {
        cwd: tempDir,
        timeout: executionTimeoutMs,
      });
      compileOutput = compile.stderr || compile.stdout || compile.error || "";
      if (compile.code !== 0) {
        return {
          configured: true,
          local: true,
          status: "Compilation Error",
          stdout: "",
          stderr: "",
          compileOutput,
          runtime: compile.runtime,
          memory: null,
          error: compileOutput || "C++ compilation failed. Install g++ or check your code.",
        };
      }
      result = await runProcess(binaryPath, [], { input, cwd: tempDir, timeout: executionTimeoutMs });
    } else if (language === "java") {
      const sourcePath = path.join(tempDir, "Main.java");
      fs.writeFileSync(sourcePath, code, "utf8");

      const compile = await runProcess("javac", [sourcePath], { cwd: tempDir, timeout: executionTimeoutMs });
      compileOutput = compile.stderr || compile.stdout || compile.error || "";
      if (compile.code !== 0) {
        return {
          configured: true,
          local: true,
          status: "Compilation Error",
          stdout: "",
          stderr: "",
          compileOutput,
          runtime: compile.runtime,
          memory: null,
          error: compileOutput || "Java compilation failed. Install a JDK or check your code.",
        };
      }
      result = await runProcess("java", ["Main"], { input, cwd: tempDir, timeout: executionTimeoutMs });
    } else if (language === "python") {
      const sourcePath = path.join(tempDir, "main.py");
      fs.writeFileSync(sourcePath, code, "utf8");
      result = await runFirstAvailable(["python", "py", "python3"], [sourcePath], {
        input,
        cwd: tempDir,
        timeout: executionTimeoutMs,
      });
    } else {
      const sourcePath = path.join(tempDir, "main.js");
      fs.writeFileSync(sourcePath, code, "utf8");
      result = await runProcess("node", [sourcePath], { input, cwd: tempDir, timeout: executionTimeoutMs });
    }

    const nonZeroError = result.code && result.code !== 0 ? `Process exited with code ${result.code}.` : "";
    return {
      configured: true,
      local: true,
      status: result.code === 0 ? "Accepted" : "Runtime Error",
      stdout: result.stdout || "",
      stderr: result.stderr || "",
      compileOutput,
      runtime: result.runtime || null,
      memory: null,
      error: result.error || nonZeroError,
    };
  } finally {
    removeTempDir(tempDir);
  }
}

function normalizeOutput(value) {
  return String(value || "").replace(/\r\n/g, "\n").trim();
}

async function runCodeAgainstTests({ code, language, customInput, problem }) {
  if (customInput?.trim()) {
    const custom = await runWithJudge0({ code, language, input: customInput });
    return {
      mode: "custom",
      passed: 0,
      total: 1,
      runtime: custom.runtime,
      memory: custom.memory,
      results: [{ input: customInput, expectedOutput: "", actualOutput: custom.stdout, passed: null, error: custom.error || custom.stderr || custom.compileOutput }],
      judge: custom,
    };
  }

  const tests = [...(problem.examples || []), ...(problem.hiddenTestCases || [])];
  const results = [];

  for (const test of tests) {
    const result = await runWithJudge0({ code, language, input: test.input });
    const passed = result.configured && normalizeOutput(result.stdout) === normalizeOutput(test.expectedOutput);
    results.push({
      input: test.hidden ? "Hidden test case" : test.input,
      expectedOutput: test.hidden ? "Hidden" : test.expectedOutput,
      actualOutput: test.hidden ? (passed ? "Matched hidden output" : "Did not match hidden output") : result.stdout,
      passed,
      hidden: Boolean(test.hidden),
      error: result.error || result.stderr || result.compileOutput || "",
      runtime: result.runtime,
      memory: result.memory,
      status: result.status,
    });

    if (!result.configured) break;
  }

  return {
    mode: "tests",
    passed: results.filter((item) => item.passed).length,
    total: tests.length,
    runtime: results.find((item) => item.runtime)?.runtime || null,
    memory: results.find((item) => item.memory)?.memory || null,
    results,
  };
}

async function evaluateCodingSubmission({ session, code, language, runResults, explanationAnswer }) {
  const prompt = `Evaluate this coding interview submission.

Problem:
${JSON.stringify(session.problem, null, 2)}

Language: ${language}
Candidate code:
${code}

Run results:
${JSON.stringify(runResults, null, 2)}

Candidate explanation:
${explanationAnswer || "Not provided"}

Return valid JSON only:
{
  "score": 0,
  "correctness": 0,
  "optimization": 0,
  "codeQuality": 0,
  "communication": 0,
  "strengths": [],
  "weaknesses": [],
  "improvements": [],
  "idealApproach": "",
  "timeComplexity": "",
  "spaceComplexity": ""
}`;

  try {
    const parsed = parseJsonObject(await generateText(prompt));
    return {
      score: normalizeScore(parsed.score),
      correctness: normalizeScore(parsed.correctness),
      optimization: normalizeScore(parsed.optimization),
      codeQuality: normalizeScore(parsed.codeQuality),
      communication: normalizeScore(parsed.communication),
      strengths: normalizeList(parsed.strengths),
      weaknesses: normalizeList(parsed.weaknesses),
      improvements: normalizeList(parsed.improvements),
      idealApproach: String(parsed.idealApproach || session.problem.expectedSolutionApproach || "").trim(),
      timeComplexity: String(parsed.timeComplexity || session.problem.timeComplexity || "").trim(),
      spaceComplexity: String(parsed.spaceComplexity || session.problem.spaceComplexity || "").trim(),
    };
  } catch (_error) {
    const passRate = runResults?.total ? Math.round((runResults.passed / runResults.total) * 100) : 0;
    return {
      score: passRate,
      correctness: passRate,
      optimization: 60,
      codeQuality: 60,
      communication: explanationAnswer ? 70 : 40,
      strengths: passRate ? ["Some test cases passed."] : ["You attempted the problem."],
      weaknesses: ["Review edge cases and explain complexity more clearly."],
      improvements: ["Dry-run hidden cases and simplify the approach before submitting."],
      idealApproach: session.problem.expectedSolutionApproach,
      timeComplexity: session.problem.timeComplexity,
      spaceComplexity: session.problem.spaceComplexity,
    };
  }
}

async function generateFollowUp({ session, code, explanationAnswer }) {
  const prompt = `You are an AI coding interviewer. Ask one concise follow-up question.

Company: ${session.company}
Role: ${session.role}
Topic: ${session.topic}
Problem: ${session.problem.title}
Candidate explanation: ${explanationAnswer || "Not answered yet"}
Candidate code:
${code || "No code yet"}

Ask about approach, complexity, optimization, edge cases, or data structure choice.
Return valid JSON only: {"question":"string"}`;

  try {
    const parsed = parseJsonObject(await generateText(prompt));
    return String(parsed.question || "").trim() || "Can you explain the time and space complexity of your solution?";
  } catch (_error) {
    return "Can you explain the time and space complexity of your solution?";
  }
}

module.exports = {
  generateCodingProblem,
  runCodeAgainstTests,
  evaluateCodingSubmission,
  generateFollowUp,
};
