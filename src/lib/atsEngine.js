/**
 * simulateAtsAnalysis
 * Performs a deep simulation of how enterprise ATS systems (Workday, etc.)
 * would process the given CV against a Job Description.
 */
export const simulateAtsAnalysis = (cvText, jdText) => {
    const issues = [];
    const suggestions = [];

    // 1. Detect Parsing Breaking Elements (Look for common symbols that break or confuse parsers)
    const breakingPattern = /[\u2700-\u27bf\u1f600-\u1f64f\u1f300-\u1f5ff]/g; // Simple emoji/icon check
    if (breakingPattern.test(cvText)) {
        issues.push({
            type: 'BREAKING',
            message: 'Iconography/Emojis detected in text stream.',
            detail: 'Traditional ATS like Workday often fails to parse lines containing non-standard Unicode icons, leading to garbled text in the recruiter view.',
            fix: 'Remove all icons and replace with standard text headers.'
        });
    }

    // Check for column-like structures (simple heuristic)
    if (cvText.split('\n').some(line => line.includes('    ') && line.length > 50)) {
        issues.push({
            type: 'RANKING',
            message: 'Multi-column layout detected.',
            detail: 'Many ATS systems read top-to-bottom, left-to-right. Multi-column CVs often cause experience dates to be associated with the wrong company.',
            fix: 'Use a single-column, top-down layout for maximum compatibility.'
        });
    }

    // 2. Keyword Matching Logic
    const jdKeywords = extractKeywords(jdText);
    const cvKeywords = extractKeywords(cvText);
    const matches = jdKeywords.filter(k => cvKeywords.includes(k));
    const missing = jdKeywords.filter(k => !cvKeywords.includes(k));

    const keywordScore = Math.round((matches.length / (jdKeywords.length || 1)) * 100);

    // 3. Experience & Impact Analysis
    const weakBullets = cvText.split('\n').filter(line =>
        line.trim().startsWith('-') &&
        !/\d+%|\$\d+|[0-9]+ (users|clients|projects)/.test(line)
    );

    if (weakBullets.length > 3) {
        issues.push({
            type: 'IMPACT',
            message: 'Low Measurable Impact.',
            detail: 'Recruiters look for numbers. Bullet points without metrics are seen as tasks, not achievements.',
            fix: 'Use the XYZ formula: Accomplished [X] as measured by [Y], by doing [Z].'
        });
    }

    // 4. Role Specific Adjustments (Simplified for simulation)
    const roleType = detectRole(cvText);

    return {
        atsScore: calculateFinalAtsScore(keywordScore, issues),
        recruiterScore: calculateHumanScore(cvText, issues),
        parsingConfidence: issues.some(i => i.type === 'BREAKING') ? 'LOW' : 'HIGH',
        keywordAnalysis: {
            matches,
            missing: missing.slice(0, 8),
            overused: [] // Could add logic for "stuffing"
        },
        issues,
        roleType,
        actionPlan: generateActionPlan(issues, missing)
    };
};

const extractKeywords = (text) => {
    if (!text) return [];
    // Basic simulation of tech keyword extraction
    const techKeywords = ['react', 'node', 'python', 'javascript', 'typescript', 'aws', 'docker', 'kubernetes', 'java', 'sql', 'nosql', 'agile', 'scrum', 'cloud', 'ci/cd', 'backend', 'frontend', 'rest', 'api'];
    const words = text.toLowerCase().match(/\b(\w+)\b/g) || [];
    return techKeywords.filter(k => words.includes(k));
};

const detectRole = (text) => {
    if (text.toLowerCase().includes('frontend')) return 'Frontend Engineer';
    if (text.toLowerCase().includes('backend')) return 'Backend Engineer';
    return 'Software Engineer';
};

const calculateFinalAtsScore = (keywordScore, issues) => {
    let score = keywordScore;
    issues.forEach(i => {
        if (i.type === 'BREAKING') score -= 20;
        if (i.type === 'RANKING') score -= 10;
    });
    return Math.max(0, Math.min(100, score));
};

const calculateHumanScore = (text, issues) => {
    // Humans like clarity. Breaking ATS things (like columns) might actually LOOK good to humans.
    let score = 80;
    if (issues.some(i => i.type === 'IMPACT')) score -= 20;
    if (text.length > 5000) score -= 10; // Too long
    return score;
};

const generateActionPlan = (issues, missing) => {
    const plan = issues.map(i => ({ task: i.message, priority: 'HIGH', fix: i.fix }));
    if (missing.length > 0) {
        plan.push({
            task: `Integrate missing keywords: ${missing.slice(0, 3).join(', ')}`,
            priority: 'MEDIUM',
            fix: 'Incorporate these naturally into your project descriptions or skills section.'
        });
    }
    return plan;
};
