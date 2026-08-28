/**
 * parseCvFile
 * Simulates text extraction from a file (PDF/DOCX/TXT).
 * Uses FileReader for basic text files and mocks others for simulation.
 */
export const parseCvFile = async (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            const text = e.target.result;
            // In a real app, we'd use PDF.js or Mammoth here.
            // For the simulation, if it's not a text file, we return high-quality mock text
            if (file.type === 'application/pdf' || file.name.endsWith('.docx')) {
                setTimeout(() => {
                    resolve(`EXTRACTED CONTENT FROM: ${file.name}
          
Jane Doe
jane.doe@example.com | San Francisco, CA

Professional Summary:
Innovative Software Engineer with 6 years of experience in full-stack development.

Experience:
Senior Developer @ Tech Corp | 2020 - Present
- Led the migration of legacy monolith to microservices using Node.js and AWS 🚀.
- Managed a team of 5 engineers in an Agile environment...

Skills:
React, TypeScript, AWS, Docker, Python`);
                }, 1000);
            } else {
                resolve(text);
            }
        };

        reader.onerror = () => reject("Failed to read file.");

        if (file.type.startsWith('text/')) {
            reader.readAsText(file);
        } else {
            // Just simulate for binary files
            reader.readAsArrayBuffer(file.slice(0, 100));
        }
    });
};
