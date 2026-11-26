import { google } from 'googleapis';
import { YoutubeTranscript } from 'youtube-transcript';
import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

const youtube = google.youtube({
  version: 'v3',
  auth: YOUTUBE_API_KEY
});

const openai = new OpenAI({
  apiKey: OPENAI_API_KEY
});

const channels = {
  hitesh: 'UCNQ6FEtztATuaVhZKCY28Yw', // @chaiaurcode channel ID
  piyush: 'UCf9T51_FmMlfhiGpoes0yFA'  // @piyushgargdev channel ID
};

const dataDir = path.resolve(process.cwd(), 'data');
const rawDir = path.join(dataDir, 'raw_transcripts');

if (!fs.existsSync(rawDir)) {
  fs.mkdirSync(rawDir, { recursive: true });
}

/**
 * 
 * @param {string} channelId Id's of hitesh and piuysh's channels
 * @param {Number} maxResults limit to show how many results 
 * @returns list of objects contaning information about recent video
 */

async function fetchRecentVideo(channelId, maxResults = 15) {
  try {
    let res = await youtube.search.list({
      part: 'snippet',
      channelId: channelId,
      order: 'date',
      eventType: 'completed', // Focus on unscripted LIVE streams
      maxResults: maxResults,
      type: 'video'
    });

    if (!res.data.items || res.data.items.length === 0) {
      console.log(`No live streams found for ${channelId}. Falling back to standard videos...`);
      res = await youtube.search.list({
        part: 'snippet',
        channelId: channelId,
        order: 'date',
        maxResults: maxResults,
        type: 'video'
      });
    }

    if (res.data.items && res.data.items.length > 0) {
      return res.data.items.map(item => item.id.videoId);
    }
    return null;
  } catch (error) {
    console.error(`Error fetching video for channel ${channelId}:`, error.message);
    return null;
  }
}
/**
 * 
 * @param {Number} videoIds id's of videos whose transcript to fetch
 * @param {Number} maxVideosToFetch maximum number of videos to fetch
 * @returns fetched transcripts 
 */
async function fetchTranscriptWithFallback(videoIds, maxVideosToFetch = 3) {
  let combinedTranscripts = [];
  let fetchedCount = 0;

  for (const videoId of videoIds) {
    if (fetchedCount >= maxVideosToFetch) break;
    console.log(`Attempting to fetch transcript for video: ${videoId}`);
    try {
      let transcriptList;
      try {
        transcriptList = await YoutubeTranscript.fetchTranscript(videoId, { lang: 'hi' });
      } catch (err) {
        try {
          transcriptList = await YoutubeTranscript.fetchTranscript(videoId, { lang: 'en' });
        } catch (err2) {
          transcriptList = await YoutubeTranscript.fetchTranscript(videoId);
        }
      }

      if (transcriptList && transcriptList.length > 0) {
        const text = transcriptList.map(t => t.text).join(' ');
        combinedTranscripts.push({ videoId, text });
        fetchedCount++;
      }
    } catch (error) {
      console.log(`Could not fetch transcript for ${videoId}: ${error.message}. Trying next video...`);
    }
  }
  return combinedTranscripts.length > 0 ? combinedTranscripts : null;
}

/**
 * 
 * @param {string} transcript fetched transcript from youtube videos
 * @param {string} personaName which person's transcript they were
 * @returns string of answer given by our agent 
 */

async function summarizeTranscript(transcript, personaName) {
  if (!transcript) return '';

  // Cut transcript to avoid token limits if it's crazy long (e.g., max 25000 chars total for 3 videos)
  const safeTranscript = transcript.substring(0, 25000);

  const prompt = `You are an expert Indian linguistic assistant. Read these combined YouTube transcripts from ${personaName}.

[START OF TRANSCRIPT]
${safeTranscript}
[END OF TRANSCRIPT]

CRITICAL INSTRUCTION: You MUST write the ENTIRE FINAL OUTPUT strictly in "Hinglish" (Hindi written in English alphabet). DO NOT use pure English. DO NOT use Devanagari script. Use conversational Hinglish only!

Format your response EXACTLY like this template, extracting exactly 10 concepts and 10 phrases to build a comprehensive cheat sheet:
- Tech Concepts (Hinglish me): 
  1. [Concept 1 in Hinglish, e.g., "Bhai Next.js ka app router aise kaam karta hai"]
  ... (go up to 10)

- Signature Style/Phrases (Hinglish me):
  1. [Phrase 1, e.g., "Under the hood kya chal raha hai dekhte hain"]
  ... (go up to 10)

Remember: If I see any pure English sentences, you fail. Your entire response must sound like a friendly Indian tech bro explaining it in Hinglish. Extract as much detailed technical value as possible.`;

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'You only speak and write in Hinglish. Never write pure English.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.2,
      max_tokens: 700
    });
    return completion.choices[0].message.content;
  } catch (error) {
    console.error(`Error summarizing for ${personaName}:`, error.message);
    return 'Summary generation failed due to token or API error.';
  }
}

async function processPersona(personaKey, channelId) {
  console.log(`Processing YouTube data for: ${personaKey}...`);

  if (!YOUTUBE_API_KEY) {
    console.log('No YOUTUBE_API_KEY found. Skipping real fetch and writing mock context.');
    const mockSummary = `- Tech Concepts (Hinglish me):\n  1. MERN/Next.js ke baare mein baat ki\n- Signature Style/Phrases (Hinglish me):\n  1. "Hey dosto, chalo shuru karte hain!"`;
    fs.writeFileSync(path.join(dataDir, `${personaKey}_context.txt`), mockSummary);
    return;
  }

  const videoIds = await fetchRecentVideo(channelId, 15);
  if (!videoIds || videoIds.length === 0) {
    console.log(`No videos found for ${personaKey}.`);
    return;
  }

  const results = await fetchTranscriptWithFallback(videoIds, 3);
  if (!results) {
    console.log(`No captions available for any recent videos for ${personaKey}.`);
    return;
  }

  let combinedText = '';
  for (let i = 0; i < results.length; i++) {
    fs.writeFileSync(path.join(rawDir, `${personaKey}_${results[i].videoId}.txt`), results[i].text);
    combinedText += `\n--- Video ${i + 1} ---\n` + results[i].text;
  }
  console.log(`Saved ${results.length} raw transcripts for ${personaKey}. Summarizing into extended Hinglish cheat sheet...`);

  const summary = await summarizeTranscript(combinedText, personaKey);
  fs.writeFileSync(path.join(dataDir, `${personaKey}_context.txt`), summary);
  console.log(`Extended Hinglish cheat sheet saved for ${personaKey}.\n`);
}

async function main() {
  await processPersona('hitesh', channels.hitesh);
  await processPersona('piyush', channels.piyush);
  console.log('YouTube fetching and token-optimization complete!');
}

main();
