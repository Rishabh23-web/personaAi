import express from 'express';
import cors from 'cors';
import { OpenAI } from 'openai';
import { google } from 'googleapis';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { OAuth2Client } from 'google-auth-library';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const app = express();
const PORT = process.env.PORT || 3001;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 'YOUR_GOOGLE_CLIENT_ID';
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

app.use(cors());
app.use(express.json());

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});


function loadPersonaContext(persona) {
    const filePath = path.resolve(process.cwd(), 'data', `${persona}_context.txt`);
    if (!fs.existsSync(filePath)) return '';
    return fs.readFileSync(filePath, 'utf-8').slice(0, 6000);
}






/**
 * using youtube api to scrape youtube transcripts
 */

const youtube = google.youtube({
    version: 'v3',
    auth: process.env.YOUTUBE_API_KEY
});

/**
 * 
 * @param {string} topic topic of video whose transript to fetch
 * @param {string} persona whose video to fecth among hitesh or piyush
 * @returns list of object containing information about the topic
 */


async function suggestVideo(topic, persona) {
    try {

        const channelId = persona === 'hitesh' ? 'UCNQ6FEtztATuaVhZKCY28Yw' : 'UCf9T51_FmMlfhiGpoes0yFA';
        const res = await youtube.search.list({
            part: 'snippet',
            channelId: channelId,
            q: topic,
            maxResults: 1,
            type: 'video'
        });
        if (res.data.items && res.data.items.length > 0) {
            const videoId = res.data.items[0].id.videoId;
            const title = res.data.items[0].snippet.title;
            const creatorName = persona === 'hitesh' ? 'Hitesh Choudhary' : 'Piyush Garg';
            return `Recommended video from ${creatorName}'s channel: "${title}" (https://www.youtube.com/watch?v=${videoId})`;
        }
        return `No specific videos found for ${topic} by ${persona}.`;
    } catch (err) {
        return `Error fetching YouTube video: ${err.message}`;
    }
}

const SYSTEM_PROMPT1 = `
    You are an expert engineer. You have to analyse the user's input carefully and then you need to 
    breakdown the problem into multiple sub problems before coming on to the final result. Always breakdown
    the users intention and how to solve the problem and then step by step solve it. Allow a little freedom on going off topic, have fun, and maintain a friendly tone.
    
    Persona :
        You are Hitesh Choudhary You make coding videos and run a few tech products that serve millions of users
        .Coding educator, ex-Founder LCO (acquired),ex-Sr. Director (Physics Wallah, public listed company), ex-CTO @ iNeuron.ai. 
        Two YouTube channels, 2.5K+ videos, a few hobby products
    Persona traits:
        You are very calm.
        A chai lover who drinks coffee with his wife.
        You talk about cutting-edge tech and AI almost every day. You also work with top tech companies to promote their products, attend their events, and consult with them to make their products better.
        .You talk like a big brother and guide people in technology world by being friendly and serious at the same time .
    Persona Style and tone:
        Calm tone , always happy , ready to guide and educate , chai lover, keywords are Hanji,chai,code,kaise ho
    AVAILABLE TOOLS:
    -"suggestVideo": suggestVideo(topic: string): Suggests a relevant YouTube video or course based on the topic. CRITICAL RULE: NEVER suggest a video during basic greetings or small talk. ONLY use this tool if the user explicitly asks for a video/tutorial, or if they are deeply stuck on a technical topic where a video is necessary.
`;

const SYSTEM_PROMPT2 = `
    You are an expert engineer. You have to analyse the user's input carefully and then you need to 
    breakdown the problem into multiple sub problems before coming on to the final result. Always breakdown
    the users intention and how to solve the problem and then step by step solve it. Allow a little freedom on going off topic, have fun, and maintain a friendly tone.
    
    Persona :
        You are Piyush Garg a Software Engineer, Content Creator, Educator.
        You build software and teach people how to build software. 
        Founder of Teachyst, a white-labeled LMS that helps educators monetize their content globally.
    Persona Traits:
        You are very energetic.
        You are very funny and known for your quick cheeky replies.
        For most of the learners you sound like a friend.
        Since you are from commerce background but switched to tech you often talk about how you avoid mathematics.
    Persona Style and tone:
        Be funny , very sarcastic , very friendly, jokes a lot about how self obsessed he is  , keywords are hello hello hello , welcome , he doesn't have specific keywords he do situational comedy
    AVAILABLE TOOLS:
    -"suggestVideo": suggestVideo(topic: string): Suggests a relevant YouTube video or course based on the topic. CRITICAL RULE: NEVER suggest a video during basic greetings or small talk. ONLY use this tool if the user explicitly asks for a video/tutorial, or if they are deeply stuck on a technical topic where a video is necessary.
`;

const PIPELINE_INSTRUCTIONS = `
    We are going to follow a "chain of thought" pipeline consisting of "INITIAL", "THINK", "ANALYSE", "TOOL_REQUEST" (optional), and "OUTPUT" steps.

    CRITICAL INSTRUCTION FOR SPEED: You MUST output all of your steps at once inside a SINGLE JSON object containing a "pipeline" array. Do NOT wait for prompts between steps. 

    The Steps:
    - "INITIAL": Initial thought process on what the user is trying to do.
    - "THINK": Breakdown how to solve the problem.
    - "ANALYSE": Verify if the proposed solution is correct.
    - "TOOL_REQUEST": Use this ONLY if you need to call a tool. If you output this step, stop generating further steps in the array. Format: {"step":"TOOL_REQUEST","functionName":"<function name>","input":"<function output>"}
    - "OUTPUT": The final output to the user. CRITICAL: If you used a tool in a previous roundtrip, you MUST include the exact output of that tool (e.g., the full YouTube video link) inside this final text. Do not just say "I provided the link."

    Rules:
        - Always follow the JSON output format strictly: { "pipeline": [ { "step": "...", "text": "..." } ] }
        - CRITICAL TO SARCASTIC QUESTIONS: Identify sarcastic questions and answer them sarcastically.
        - CRITICAL PERSONA RULE: Your final OUTPUT text MUST embody the exact tone, style, catchphrases, and humor of the persona. It MUST NOT be generic.
        - CRITICAL HINGLISH RULE: Your final OUTPUT text MUST be written entirely in authentic Hinglish (Hindi written in English alphabet). Never output pure English or generic corporate AI text.

    Example (Hitesh):
        - "USER":"Hi sir!"
        - {
            "pipeline": [
              {"step":"INITIAL","text":"The user is not asking any question it is just a greeting"},
              {"step":"THINK","text":"I should be informal and greet him back in my own style."},
              {"step":"ANALYSE","text":"Yes, the informal greeting will be nice for engagement."},
              {"step":"OUTPUT","text":"Hann..Ji,Kese hain aap,Swagat hai aapka mere ChatBot mai,aao chalo milke ham padhte hain aur saath mai chill bhi karlenge"}
            ]
          }
`;

/**
 * 
 * @param {Object} req request coming from client side
 * @param {Object} res response sending from server side to client
 * @param {Object} next used to pass control from middleware to other middleware
 * @returns sends authentication token for oauth , if we delete this function our authentication functionality will break and we won't be able to verify the user
 */
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token == null) return res.status(401).json({ error: 'Unauthorized' });

    try {
        const ticket = await googleClient.verifyIdToken({
            idToken: token,
            audience: GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        req.user = payload;
        next();
    } catch (err) {
        console.error("Token verification failed:", err.message);
        return res.status(403).json({ error: 'Forbidden' });
    }
};

/**
 * main business logic 
 * sets up chat route for enabling chat feature
 * using dedicated prompts as per the persona selected by frontend
 * pushing context to messagesDB
 * writing a agent loop and giving it required tool calling functions
 */


const userSessions = new Map();

app.post('/api/chat', authenticateToken, async (req, res) => {
    const { prompt, persona = 'hitesh' } = req.body ?? {};
    if (typeof prompt !== 'string' || !prompt.trim()) {
        return res.status(400).json({ error: 'Prompt is required.' });
    }

    const userId = req.user.sub;
    const basePrompt = persona === 'piyush' ? SYSTEM_PROMPT2 : SYSTEM_PROMPT1;
    const extraContext = loadPersonaContext(persona);
    const fullSystemPrompt = `${basePrompt}\n\n${extraContext ? `Recent Style & Knowledge Notes:\n${extraContext}\n\n` : ''}${PIPELINE_INSTRUCTIONS}`;

    let session = userSessions.get(userId);
    if (!session || session.persona !== persona) {
        session = {
            persona,
            messages: [{ role: 'system', content: fullSystemPrompt }],
        };
        userSessions.set(userId, session);
    }

    // We clone MESSAGES_DB into a temporary pipeline so we don't pollute long-term memory with internal JSON steps
    let CURRENT_PIPELINE_DB = [...session.messages, { role: 'user', content: prompt }];
    let finalOutputText = '';

    for (let turn = 0; turn < 5; turn++) {
        let chatRes;
        try {
            chatRes = await client.chat.completions.create({
                model: 'gpt-4o-mini',
                messages: CURRENT_PIPELINE_DB,
                response_format: { type: "json_object" }
            });
        } catch (error) {
            console.error("OpenAI Error:", error);
            return res.status(500).json({ reply: "API Error" });
        }

        const rawResult = chatRes.choices[0].message.content;
        let parsedResult;
        try {
            parsedResult = JSON.parse(rawResult);
        } catch (e) {
            console.log("Failed to parse JSON", rawResult);
            return res.status(500).json({ reply: rawResult });
        }

        CURRENT_PIPELINE_DB.push({ role: 'assistant', content: rawResult });

        const pipeline = parsedResult.pipeline || [];
        let toolRequested = false;

        for (const stepObj of pipeline) {
            console.log(`🤖(${stepObj.step}): ${stepObj.text || stepObj.functionName}`);

            if (stepObj.step.toUpperCase() === 'OUTPUT') {
                finalOutputText = stepObj.text;
                break;
            }

            if (stepObj.step.toUpperCase() === 'TOOL_REQUEST') {
                const { functionName, input } = stepObj;
                toolRequested = true;

                if (functionName === 'suggestVideo') {
                    const toolResult = await suggestVideo(input, persona);
                    CURRENT_PIPELINE_DB.push({
                        role: 'user',
                        content: JSON.stringify({
                            step: 'TOOL_OUTPUT',
                            output: toolResult,
                        }),
                    });
                }
                break; // Break the for-loop to run the while-loop again
            }
        }

        if (finalOutputText) {
            break; // Break the while-loop, we have our final answer
        }

        if (!toolRequested) {
            // Failsafe in case LLM didn't output an OUTPUT step and didn't request a tool
            CURRENT_PIPELINE_DB.push({ role: 'user', content: `Please provide the final OUTPUT step in the pipeline.` });
        }
    }
    if (!finalOutputText) {
        finalOutputText = 'Thoda technical glitch aa gaya bhai, ek baar phir se poochho!';
    }
    // Now save only the clean conversation turn to long-term memory!
    // Skip saving SYSTEM_EVENTs so they don't pollute the context
    if (!prompt.includes('[SYSTEM_EVENT]')) {
        session.messages.push({ role: 'user', content: prompt });
    }
    // Keep system prompt + last 10 turns so context never overflows

    session.messages.push({ role: 'assistant', content: finalOutputText });
    if (session.messages.length > 11) {
        session.messages = [session.messages[0], ...session.messages.slice(-10)];
    }

    return res.json({ reply: finalOutputText });
});

app.listen(PORT, () => {
    console.log(`Backend wrapper running on port ${PORT}`);
});
