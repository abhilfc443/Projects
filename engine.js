const terms='JavaScript|TypeScript|Java|Python|C++|C#|HTML|CSS|React|Node.js|Express.js|Angular|Vue|SQL|MySQL|MongoDB|Git|GitHub|Agile|Cloud computing|REST APIs|Data structures|Algorithms|Object-oriented programming|Debugging|Testing|AWS|Azure|Docker|Kubernetes|Linux|Spring|Django|FastAPI|PostgreSQL|Redis|Rust|Go|Swift|Kotlin|Figma|Tableau|Excel|Power BI|Salesforce|Analytics|SEO|Project management|Communication|Leadership|Research|Marketing|Machine learning|TensorFlow|Pandas|NumPy|CI/CD|Next.js|Tailwind|Scrum|Jira|Product design|Customer service|Accounting|Finance|Budgeting|Copywriting|Negotiation|Data analysis|UX|UI'.split('|')
const aliases={'React':'react(?:[.]?js)?','Node.js':'node(?:[.]?js)?','Express.js':'express(?:[.]?js)?','REST APIs':'rest(?:ful)?(?: apis?)?',JavaScript:'javascript|js','Object-oriented programming':'object.oriented programming|oop','PostgreSQL':'postgres(?:ql)?','Next.js':'next[.]?js'}
function has(text,term){
 const pattern=aliases[term]||term.replace(/[.+]/g,'\\$&')
 return new RegExp('(?:^|[^a-z0-9])(?:'+pattern+')(?![a-z0-9])','i').test(text)
}
function tokens(s){
 return s.toLowerCase().match(/[a-z]{3,}/g)?.filter(x=>!('and are for with the you our this will have from your that job may can who not years looking into about they should required skills preferred experience role work team'.split(' ').includes(x)))||[]
}
export function analyze(cv,jd){
 const seen=new Set(tokens(cv)),words=[...new Set(tokens(jd))]
 const common=words.filter(x=>seen.has(x))
 const skills=terms.filter(t=>has(jd,t))
 const optional=jd.split(/preferred(?: skills| qualifications)?|nice to have/i)
 const found=skills.filter(t=>has(cv,t))
 const alternatives=jd.match(/\b[\w+#.]+\s+or\s+[\w+#.]+/gi)||[]
 const missing=skills.filter(t=>!found.includes(t)&&!alternatives.some(pair=>has(pair,t)&&found.some(f=>has(pair,f))))
 const preferred=missing.filter(t=>!has(optional[0],t))
 const gaps=missing.filter(t=>!preferred.includes(t))
 const ratio=common.length/Math.max(1,words.length)
 const n=found.length+missing.length
 const score=Math.round(100*(n?0.7*found.length/n+0.3*ratio:ratio))
 const checks=[
 ['Contact email',/\S+@\S+\.\w+/.test(cv),'Include an email address recruiters can use.'],
 ['Experience or projects',/\b(experience|projects?|employment)\b/i.test(cv),'Add a clear Experience or Projects heading.'],
 ['Education or training',/education|training|certifications?/i.test(cv),'Label education or relevant training.'],
 ['Action verbs',/\b(built|led|designed|created|managed|improved|reduced|increased|delivered|developed|implemented|launched|analyzed)\b/i.test(cv),'Start a bullet with a specific action you took.'],
 ['Measurable impact',/\d+(?:\.\d+)?\s*(?:%|users|customers|hours|clients|requests|days|teams)|[$₹€]\d/i.test(cv),'Quantify an outcome if you can verify it.']]
 return {score,checks,found,gaps,preferred,coverage:Math.round(ratio*100),absent:words.filter(x=>!seen.has(x)).slice(0,12),ats:checks.filter(x=>x[1]).length*20}
}
