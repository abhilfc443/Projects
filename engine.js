const terms =
  'Ruby|PHP|Scala|Dart|Bash|Shell|PowerShell|Svelte|Redux|Bootstrap|Sass|Flask|GraphQL|Prisma|Keras|PyTorch|scikit-learn|NumPy|SQLite|Cassandra|Oracle|Firebase|DynamoDB|Elasticsearch|Supabase|Snowflake|GCP|Terraform|Jenkins|Ansible|Kafka|RabbitMQ|Spark|Hadoop|Airflow|PowerPoint|Jupyter|GitLab|Bitbucket|Postman|Jest|Cypress|Selenium|Playwright|pytest|Figma|Sketch|Canva|Microservices|DevOps|Kotlin|Flutter|Android|iOS|Pandas|NLP|Deep learning|Data science|Data visualization|Data modeling|Statistics|Business analysis|CapCut|Sales|Recruiting|Auditing|Forecasting|B2B|Strategy|Stakeholder management|Problem-solving|Collaboration|JavaScript|TypeScript|Java|Python|C++|C#|HTML|CSS|React|Node.js|Express.js|Angular|Vue|SQL|MySQL|MongoDB|Git|GitHub|Agile|Cloud computing|REST APIs|Data structures|Algorithms|Object-oriented programming|Debugging|Testing|AWS|Azure|Docker|Kubernetes|Linux|Spring|Django|FastAPI|PostgreSQL|Redis|Rust|Go|Swift|Tableau|Excel|Power BI|Salesforce|Analytics|SEO|Project management|Communication|Leadership|Research|Marketing|Machine learning|TensorFlow|CI/CD|Next.js|Tailwind|Scrum|Jira|Product design|Customer service|Accounting|Finance|Budgeting|Copywriting|Negotiation|Data analysis|UX|UI|Accessibility|Vite|Redux Toolkit|React Native|Unit testing|Integration testing|A/B testing|User research|Data engineering|ETL|BigQuery|dbt|Looker|Power Query|Excel VBA|Data cleaning|Visualization|CRM|Content marketing|Email marketing|Google Analytics|Business development|Client relations|Social media|Executive communication|Operations|Financial modeling|Financial reporting|Risk management|Product management|Roadmapping|Usability testing|Interaction design|Wireframing|Prototyping|Design systems|Docker Compose|Spring Boot|JWT|Apache Spark|React Testing Library|Confluence|Azure DevOps|API integration|Version control|Technical writing|Quality assurance|Laravel|SwiftUI|Nuxt.js|SvelteKit|NestJS|Graph databases|Ruby on Rails|AngularJS|CMake|Elixir|.NET|AWS Lambda|CloudFormation|Amazon S3|Amazon EC2|NoSQL|gRPC|TypeORM|Matplotlib|Seaborn|XGBoost|Regression|Clustering|Computer vision|Large language models|Hugging Face|Model evaluation|GitHub Actions|WebSockets|Web development|Web design|UX research|Customer support|Market research|Content writing|Supply chain|Inventory management|Time management|Mentoring|Public speaking|Teamwork'.split(
    '|',
  )
const aliases = {
  Go: 'Golang|Go(?= programming| language| developer|,|$)',
  NLP: 'NLP|natural language processing',
  'Large language models': 'LLMs?|large language models?',
  'Amazon S3': 'AWS S3|Amazon S3|S3',
  'Amazon EC2': 'AWS EC2|Amazon EC2|EC2',
  'Problem-solving': 'problem[ -]solving',
  'C++': 'c[+][+](?:11|14|17|20|23)?',
  'C#': 'c#|c sharp',
  Kubernetes: 'kubernetes|k8s',
  TypeScript: 'typescript|(?<![.])ts',
  'Machine learning': 'machine learning|ML',
  AWS: 'AWS|Amazon Web Services',
  GCP: 'GCP|Google Cloud(?: Platform)?',
  Vue: 'vue(?:[.]?js)?',
  'Power BI': 'power ?bi',
  UI: 'ui|user interface',
  UX: 'ux|user experience',
  Tailwind: 'tailwind(?: ?css)?',
  'CI/CD': 'ci[ /-]cd',
  React: 'react(?:[.]?js)?',
  'Node.js': 'node(?:[.]?js)?',
  'Express.js': 'express(?:[.]?js)?',
  'REST APIs': 'rest(?:ful)?(?: apis?)?',
  JavaScript: 'javascript|(?<![.])js',
  'Object-oriented programming': 'object.oriented programming|oop',
  PostgreSQL: 'postgres(?:ql)?',
  'Next.js': 'next[.]?js',
}
function has(text, term) {
  const pattern =
    (Object.hasOwn(aliases, term) && aliases[term]) ||
    term.replace(/[.+]/g, '\\$&')
  return new RegExp('(?:^|[^a-z0-9])(?:' + pattern + ')(?![a-z0-9])', 'i').test(
    text,
  )
}
function tokens(s) {
  return (
    s
      .toLowerCase()
      .match(/[a-z]{3,}/g)
      ?.filter(
        (x) =>
          !'and are for with the you our this will have from your that job may can who not years looking into about they should required skills preferred experience role work team'
            .split(' ')
            .includes(x),
      ) || []
  )
}
// Keep explicit requirement sections authoritative, including when a skill
// also appears in the introductory description or the responsibilities.
function classify(jd, skills) {
  let area = 'general'
  const levels = new Map(),
    pairs = []
  const source = jd.replace(
    /\b((?:required|preferred)(?: skills| qualifications| requirements)?|must[ -]haves?|nice[ -]to[ -]haves?|bonus skills|desirable skills)\b/gi,
    '\n$1',
  )
  for (const line of source.split(/\r?\n/)) {
    const t = line.trim().replace(/^[#*• -]+/, '')
    if (!t) continue
    if (/^(preferred|nice[ -]to[ -]have|bonus|desirable)/i.test(t))
      area = 'bonus'
    else if (
      /^(required|must[ -]have|minimum qualifications|requirements\b)/i.test(t)
    )
      area = 'required'
    else if (
      /^(education|experience|responsibilities|about|what you.ll do|expected outcomes|benefits)\s*:?$/i.test(
        t,
      )
    )
      area = 'general'
    const rank = area === 'required' ? 3 : area === 'bonus' ? 2 : 1
    for (const k of skills)
      if (has(t, k)) levels.set(k, Math.max(rank, levels.get(k) || 0))
    for (const pair of t.match(/(?:[\w+#.]+\s+or\s+)+[\w+#.]+/gi) || []) {
      const group = skills.filter((k) => has(pair, k))
      if (group.length > 1) pairs.push(group)
    }
  }
  return { levels, pairs }
}
export function evidence(text, term) {
  const block = text.split(/\n|(?<=[.!?])\s+/).find((t) => has(t, term)) || ''
  if (!block) return ''
  const at = block.search(
    new RegExp(
      Object.hasOwn(aliases, term)
        ? aliases[term]
        : term.replace(/[.+]/g, '\\$&'),
      'i',
    ),
  )
  const start = Math.max(0, at - 85)
  return (
    (start ? '…' : '') +
    block.slice(start, start + 230).trim() +
    (block.length > start + 230 ? '…' : '')
  )
}
export function analyze(cv, jd) {
  const seen = new Set(tokens(cv)),
    words = [...new Set(tokens(jd))]
  const common = words.filter((x) => seen.has(x))
  const unique = [...new Set(terms)]
  const detected = unique.filter((t) => has(jd, t))
  const { levels, pairs } = classify(jd, detected)
  const explicit = detected.some((t) => levels.get(t) === 3)
  const context = explicit ? detected.filter((t) => levels.get(t) === 1) : []
  const skills = detected.filter((t) => !context.includes(t))
  const optional = (t) => levels.get(t) === 2
  const found = skills.filter((t) => has(cv, t))
  const groups = []
  const covered = new Set()
  for (const skill of skills) {
    if (covered.has(skill)) continue
    const group = (pairs.find((g) => g.includes(skill)) || [skill]).filter(
      (k) => !covered.has(k),
    )
    group.forEach((k) => covered.add(k))
    groups.push({
      names: group,
      matched: group.some((k) => found.includes(k)),
      bonus: group.every(optional),
    })
  }
  const missing = groups.filter((g) => !g.matched)
  const preferred = missing
    .filter((g) => g.bonus)
    .map((g) => g.names.join(' or '))
  const gaps = missing.filter((g) => !g.bonus).map((g) => g.names.join(' or '))
  const ratio = common.length / Math.max(1, words.length)
  const available = unique.filter((t) => has(cv, t))
  const needed = groups.filter((g) => !g.bonus && g.matched).length
  const other = groups.filter((g) => g.bonus && g.matched).length
  const core = needed + gaps.length,
    bonus = other + preferred.length
  const skillScore = core
    ? (needed / core) * (bonus ? 0.85 : 1) +
      (bonus ? (0.15 * other) / bonus : 0)
    : bonus
      ? other / bonus
      : null
  const years = (s) =>
    Number(
      s.match(/\b(\d{1,2})(?:\s*[-–—]\s*\d+|\+)?\s*(?:years?|yrs?)\b/i)?.[1] ||
        0,
    )
  const target = years(jd)
  let section = 'other'
  const work = cv
    .split(/\n/)
    .filter((line) => {
      const head = line.trim().replace(/[:#*]/g, '').trim()
      if (
        /^(?:professional |work |relevant |employment |internship |industry )?(?:experience|history|employment|internships?|work)$/i.test(
          head,
        )
      )
        section = 'work'
      else if (
        /^(?:education|certifications?|skills|projects?|awards|interests|summary|profile|training)$/i.test(
          head,
        )
      )
        section = 'other'
      return (
        section === 'work' ||
        /\b(?:engineer|developer|intern|manager|analyst|consultant|designer|specialist)\b/i.test(
          head,
        )
      )
    })
    .join('\n')
  const periods = new Set()
  const now = new Date().getFullYear()
  for (const [, start, end] of work.matchAll(
    /\b((?:19|20)\d\d)\s*[-–—]\s*(?:[a-z]{3,9}\s+)?(20\d\d|present|current)\b/gi,
  )) {
    for (let i = +start; i < Math.min(Number(end) || now, now); i++)
      periods.add(i)
  }
  const declared = cv
    .split(/\n|(?<=\.)\s+/)
    .filter(
      (line) =>
        /\b(?:experience|worked|professional|employment|industry)\b/i.test(
          line,
        ) && !/\b(?:degree|course|study|education)\b/i.test(line),
    )
    .join('\n')
  const experience = years(declared) || years(work) || periods.size
  const degree = (s) =>
    /ph\.?d|doctorate/i.test(s)
      ? 4
      : /master|\bm\.?sc\b|m\.?tech/i.test(s)
        ? 3
        : /bachelor|b\.?tech|\bb\.?sc\b|\bbs\b|undergraduate/i.test(s)
          ? 2
          : /diploma|associate.s degree/i.test(s)
            ? 1
            : 0
  const education = degree(cv),
    minimum = degree(jd)
  const names = [
    'Not detected',
    'Diploma',
    'Bachelor’s',
    'Master’s',
    'Doctorate',
  ]
  const parts = [
    [
      'Skills',
      40,
      skillScore,
      found.length +
        ' matched · ' +
        gaps.length +
        ' core gaps · ' +
        preferred.length +
        ' preferred gaps',
    ],
    [
      'Experience',
      20,
      target ? Math.min(1, experience / target) : null,
      target
        ? experience +
          ' years estimated against ' +
          target +
          ' requested. Review any date estimates.'
        : 'No positive minimum detected.',
    ],
    [
      'Keywords',
      15,
      words.length ? ratio : null,
      common.length + ' of ' + words.length + ' distinct terms',
    ],
    [
      'Education',
      10,
      minimum ? Number(education >= minimum) : null,
      minimum
        ? names[education] + ' · target ' + names[minimum]
        : 'No degree specified.',
    ],
    [
      'Text similarity',
      15,
      words.length ? cosine(tokens(cv), tokens(jd)) : null,
      'TF-IDF cosine similarity across the two documents.',
    ],
  ]
  const weight = parts.reduce((a, [, w, v]) => a + (v === null ? 0 : w), 0)
  const score = weight
    ? Math.round((parts.reduce((a, [, w, v]) => a + w * v, 0) * 100) / weight)
    : 0
  const lines = cv
    .split(/\n|(?<=\.)\s+/)
    .map((s) => s.replace(/^[•*\s-]+/, '').trim())
    .filter((s) => s.length > 18)
  const action =
    /^(built|led|designed|created|managed|improved|reduced|increased|delivered|developed|implemented|launched|analyzed|deployed|engineered|optimized|tested|wrote|maintained|automated|resolved|supported|collaborated)\b/i
  const metric =
    /\d+(?:\.\d+)?\s*(?:%|users|customers|hours|clients|requests|days|teams|ms|seconds)|[$₹€]\d/i
  const sections = [
    /experience|employment|internships?/i,
    /projects?/i,
    /education|training|certifications?/i,
    /skills|technologies/i,
    /summary|profile|objective/i,
  ]
  const email = cv.match(/[^\s@]+@[^\s@]+\.\w+/)?.[0]
  const phone = cv.match(/(?:\+?\d[(). -]*){10,15}/)?.[0]
  const count = cv.trim().split(/\s+/).length
  const checks = [
    [
      'Section structure',
      sections.filter((re) => re.test(cv)).length * 5,
      25,
      'Use standard headings for experience, projects, education, skills and summary.',
    ],
    [
      'Contact details',
      (email ? 7 : 0) +
        (phone ? 5 : 0) +
        (/linkedin|github|https?:/i.test(cv) ? 3 : 0),
      15,
      'Include an email, a phone number and a professional link.',
    ],
    [
      'Action verbs',
      Math.min(20, lines.filter((s) => action.test(s)).length * 5),
      20,
      'Start relevant bullets with precise action verbs.',
    ],
    [
      'Measured outcomes',
      Math.min(20, lines.filter((s) => metric.test(s)).length * 10),
      20,
      'Add verifiable results or scale to two accomplishments.',
    ],
    [
      'Text readability',
      (count >= 150 && count <= 1100 ? 10 : 0) +
        (cv.includes('\n') ? 5 : 0) +
        (!/[�]|\S{100}/.test(cv) ? 5 : 0),
      20,
      'Check for broken characters, long blocks and unusual length. Review the original layout separately.',
    ],
  ]
  const edits = lines
    .filter(
      (s) =>
        !s.includes('@') &&
        !metric.test(s) &&
        s.length < 300 &&
        (/^(worked on|responsible for|helped|assisted|participated)/i.test(s) ||
          action.test(s)),
    )
    .slice(0, 4)
    .map((s) => [
      s,
      s.replace(/^responsible for /i, '[Your action] ').replace(/\.$/, '') +
        ' — [add verified impact or scope].',
    ])
  return {
    score,
    context,
    groups,
    parts,
    checks,
    found,
    gaps,
    preferred,
    available,
    experience,
    degree: names[education],
    edits,
    common,
    coverage: Math.round(ratio * 100),
    absent: words.filter((x) => !seen.has(x)),
    ats: checks.reduce((a, c) => a + c[1], 0),
  }
}
function cosine(a, b) {
  const freq = (arr) => {
    const m = new Map()
    for (const t of arr) m.set(t, (m.get(t) || 0) + 1)
    return m
  }
  const x = freq(a),
    y = freq(b)
  let dot = 0,
    left = 0,
    right = 0
  for (const t of new Set([...x.keys(), ...y.keys()])) {
    const idf = x.has(t) && y.has(t) ? 1 : 1 + Math.log(1.5)
    const u = (x.get(t) || 0) * idf,
      v = (y.get(t) || 0) * idf
    dot += u * v
    left += u * u
    right += v * v
  }
  return Math.min(1, dot / Math.sqrt(left * right) || 0)
}
