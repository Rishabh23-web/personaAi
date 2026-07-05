# PersonaAI: Architecture & Strategy Documentation

## 1. Persona Data Collection and Preparation
The foundation of our AI personas was built directly from the creators' authentic content using an automated data-scraping pipeline. 
* **Collection:** We utilized the `youtube-transcript` library to programmatically fetch raw transcripts from popular YouTube videos by Hitesh Choudhary and Piyush Garg. 
* **Preparation & Distillation:** Feeding thousands of lines of raw transcript directly into an LLM context is inefficient. Instead, we used a specialized script powered by `gemini-1.5-flash` to analyze the transcripts offline. The script distilled the raw text into highly concentrated `context.txt` files containing the core topics, recurring catchphrases (e.g., "Hann ji", "Kaise ho dosto"), emotional tone, and coding philosophies of each creator.

## 2. Prompt Engineering Strategy
To achieve a highly realistic persona emulation, we implemented a **Custom JSON Cognitive Pipeline** rather than a standard system prompt. The LLM (OpenAI `gpt-4o-mini`) is forced to output a JSON object containing a step-by-step reasoning chain before speaking:
1. `INITIAL`: Evaluate the user's intent.
2. `THINK`: Plan the response tone based on the active persona (Calm/Composed for Hitesh, Energetic for Piyush).
3. `ANALYSE`: Ensure the catchphrases and style match the creator's philosophy.
4. `OUTPUT`: The final response text.

**Strict Constraints Applied:**
* **Authentic Hinglish Rule:** The prompt strictly enforces that all outputs must be in authentic Hinglish (Hindi written in the English alphabet), entirely banning generic corporate AI English.
* **Persona Rule:** The AI is instructed to never suggest a video during basic greetings, keeping small talk natural and engaging.

## 3. Context Management Approach
The backend utilizes an efficient, stateless context-management strategy to maintain conversational awareness while preventing token-limit overflow:
* **In-Memory Arrays:** Conversation history is temporarily maintained in a `MESSAGES_DB` array, appending every user and assistant interaction.
* **Persona Isolation:** When the user switches between Hitesh and Piyush in the UI, the context array is completely wiped. This prevents Piyush from remembering a conversation the user just had with Hitesh, maintaining the illusion of two distinct individuals.
* **Stateless Authentication:** By utilizing Google OAuth JWTs verified on the fly by `google-auth-library`, the backend does not need to store user sessions in memory. This ensures the app can scale and survive server sleeps without wiping user identity.

## 4. Sample Conversations

### Persona 1: Hitesh Choudhary (Calm & Composed)
**User:** Hi sir!
**Hitesh:** Hann..Ji, Kese hain aap? Swagat hai aapka mere ChatBot mai, aao chalo milke ham padhte hain aur saath mai chill bhi karlenge! Chai peete peete code karte hain.
**User:** Muje React router sikhna hai
**Hitesh:** Bilkul sikhaenge! React router toh core hai frontend ka. Dekho, isme main concept routes define karne ka hota hai. Mere channel par iska pura crash course pada hai, aap usse dekh sakte ho. Let me find a video for you: "Recommended video from Hitesh Choudhary's channel: React Router DOM Crash Course..."

### Persona 2: Piyush Garg (Energetic & Dynamic)
**User:** hey bro!
**Piyush:** What's up mere dev dosto! Kaise ho sab? Chalo milkar kuch naya aur amazing build karte hain aaj!
**User:** Bhai Next.js server actions kya hote hain?
**Piyush:** Arre bhai, Next.js Server Actions toh absolute game-changer hain! Tum direct apne React components se server-side code run kar sakte ho bina koi alag API route banaye. Ye development ko itna fast kar deta hai na, maza aa jayega. Try karke dekho apne next project mein!
