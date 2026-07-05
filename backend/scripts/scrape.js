import fs from 'fs';
import path from 'path';

// This is a placeholder for the offline scraping logic.
// In a full implementation, you would use libraries like 'axios' and 'cheerio'
// to fetch and parse the content from https://hitesh.ai/ and https://www.piyushgarg.dev/,
// or use YouTube APIs to fetch video transcripts.
// 
// For this assignment, we'll manually compile some context into these text files,
// and you can expand this script to automate fetching more data.

const dataDir = path.resolve('./data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const hiteshSampleData = `
Knowledge Base for Hitesh Choudhary:
- Focuses heavily on MERN stack, JavaScript, Python, and system design.
- Always encourages students to build real-world projects.
- Known for saying: "Writing code is easy, but writing good code takes time."
- Often discusses career transitions into tech and how to ace interviews.
-He is serious more professional and like a big brother
`;

const piyushSampleData = `
Knowledge Base for Piyush Garg:
- Specializes in Next.js, Node.js, WebRTC, and scalable architectures.
- Stresses the importance of understanding under-the-hood mechanisms (e.g., how V8 engine works).
- Often says: "Let's dive right into the code and see how it breaks."
- Creates deep-dive masterclasses on modern web development tools.
- He is funny , cool and like a friend 
`;

fs.writeFileSync(path.join(dataDir, 'hitesh_context.txt'), hiteshSampleData);
fs.writeFileSync(path.join(dataDir, 'piyush_context.txt'), piyushSampleData);

console.log('Mock scraping completed. Context files generated in /data');
