const ROLE_MAP = {
    frontend: `Position: Senior Frontend Engineer
  
Requirements:
- Expert knowledge of React, Redux, and modern CSS (Tailwind/Styled Components)
- Experience with Webpack/Vite and performance optimization
- Strong eye for design and UX consistency
- Proficiency in TypeScript and unit testing with Jest`,

    backend: `Position: Backend Systems Architect
  
Requirements:
- Deep experience with Node.js, Go, or Java
- Proficiency in PostgreSQL, Redis, and schema design
- Experience with microservices architecture and Kubernetes
- Strong understanding of API security and OAuth2`,

    data: `Position: Data Engineer / Analyst
  
Requirements:
- Proficiency in Python, SQL, and Spark
- Experience with ETL pipelines and Snowflake/BigQuery
- Knowledge of machine learning basics and data modeling
- Experience with AWS Glue or Airflow`,

    design: `Position: Senior Product Designer
  
Requirements:
- Portfolio demonstrating complex web/mobile application designs
- Proficiency in Figma and design systems
- Experience with user research and prototyping
- Basic understanding of HTML/CSS capabilities`,

    devops: `Position: Senior DevOps / SRE
  
Requirements:
- Expertise in AWS/Azure/GCP infrastructure as code (Terraform)
- Mastery of Docker, Kubernetes, and CI/CD pipelines
- Experience with monitoring (Prometheus/Grafana)
- Strong shell scripting or Go automation skills`,

    takealot: `Position: Logistics & Supply Chain Engineer @ Takealot.com
  
Requirements:
- Experience with warehouse automation and logistics software
- Proficiency in Python/Go for optimization algorithms
- Strong understanding of e-commerce supply chain flows
- Experience with real-time tracking and inventory systems
- South African e-commerce landscape knowledge preferred`
};

/**
 * simulateScrape
 * Smart-parses the URL for role keywords and returns a tailored job description.
 */
export const simulateScrape = async (url) => {
    return new Promise((resolve) => {
        setTimeout(() => {
            const lowerUrl = url.toLowerCase();

            // Look for role keywords in the URL
            let matchedRole = 'general';
            for (const role in ROLE_MAP) {
                if (lowerUrl.includes(role)) {
                    matchedRole = role;
                    break;
                }
            }

            if (matchedRole !== 'general') {
                resolve(`${ROLE_MAP[matchedRole]}\n\n[SIMULATED SCRAPE FROM ${url.toUpperCase()}]`);
            } else {
                // Fallback to sophisticated generic JD
                resolve(`Position: Full Stack Developer
        
Requirements:
- Experience with both Frontend (React) and Backend (Node.js) frameworks
- Proficiency in SQL and NoSQL databases
- Strong problem-solving skills and team collaboration
- Experience with cloud deployment and version control (Git)

[SIMULATED SCRAPE FROM ${url.toUpperCase()}]`);
            }
        }, 1200);
    });
};
