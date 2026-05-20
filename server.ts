import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

// Initialize Gemini Client as fallback or primary if Anthropic key is not provided
const hasGeminiKey = !!process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (hasGeminiKey) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Status & config check
  app.get('/api/config', (req, res) => {
    res.json({
      supabaseConfigured: !!(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY),
      anthropicConfigured: !!process.env.ANTHROPIC_API_KEY,
      geminiConfigured: hasGeminiKey,
    });
  });

  // --- AI ROUTE: GENERATE DAILY GREETING QUESTION ---
  app.post('/api/ai/greeting', async (req, res) => {
    const { name } = req.body;
    const userName = name || 'Operative';

    const systemInstruction = "You are StreakOS, a gamified AI-powered productivity advisor. You speak in a highly motivational, modern, gamer-meets-elite-hustler tone (with words like 'mission', 'crush', 'plate', 'level-up'). Keep it extremely concise and casual.";
    const userPrompt = `Generate a single short friendly check-in question for ${userName} on StreakOS, e.g. "What's our major mission today, ${userName}?" or "Ready to stack some XP today, ${userName}? What's the main goal?". Make it punchy and casual. Do not wrap in JSON and do not use quotes. Just return the raw text.`;

    // 1. Try Claude first if ANTHROPIC_API_KEY is defined
    if (process.env.ANTHROPIC_API_KEY) {
      try {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': process.env.ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-20250514', // requested model
            max_tokens: 150,
            system: systemInstruction,
            messages: [{ role: 'user', content: userPrompt }],
          }),
        });

        if (response.ok) {
          const result = await response.json();
          const text = result.content?.[0]?.text?.trim();
          if (text) {
            return res.json({ greeting: text });
          }
        } else {
          console.warn('Anthropic API error, falling back to Gemini', await response.text());
        }
      } catch (err) {
        console.error('Anthropic greeting invocation failed:', err);
      }
    }

    // 2. Fall back to Gemini API
    if (ai) {
      try {
        const genResponse = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: userPrompt,
          config: {
            systemInstruction,
            temperature: 1.0,
          },
        });
        const text = genResponse.text?.trim();
        if (text) {
          return res.json({ greeting: text });
        }
      } catch (err) {
        console.error('Gemini greeting invocation failed:', err);
      }
    }

    // 3. Fall back to local hardcoded beautiful suggestions
    const hardcodedGreetings = [
      `What's our primary mission today, ${userName}? Let's crush some goals. 🔥`,
      `Ready to gain high-priority XP today, ${userName}? What's primary on your plate?`,
      `Hey ${userName}, what's the main initiative we are scaling today? 🚀`,
      `Mission briefing time, ${userName}. What's the single big thing on the horizon?`,
      `Let's stack some checkmarks today, ${userName}. What's today's epic goal?`
    ];
    const picked = hardcodedGreetings[Math.floor(Math.random() * hardcodedGreetings.length)];
    return res.json({ greeting: picked });
  });

  // --- AI ROUTE: PRIORITIZE DAILY TASKS ---
  app.post('/api/ai/prioritize', async (req, res) => {
    const { name, capability, daily_hours, today_goal, pending_tasks } = req.body;

    const userName = name || 'Operative';
    const userCapability = capability || 5;
    const hoursLimit = daily_hours || 6;
    const missionGoal = today_goal || 'Stay highly productive';

    const promptText = `
User name: ${userName}
Capability level: ${userCapability}/10 (starts at 5, where 10 is absolute elite output capacity)
Daily available hours: ${hoursLimit} hours (${hoursLimit * 60} minutes)
Today's stated mission/goal: "${missionGoal}"

Full list of pending tasks on the plate:
${JSON.stringify(pending_tasks, null, 2)}

Your assignment is to select a realistic and highly optimized set of tasks for this user to execute today.
Rules:
1. Do not overload them: the total estimated completion time of selected tasks must fit perfectly and comfortably within their Daily capacity (${hoursLimit * 60} minutes), preserving realistic safety margin based on their capability level ${userCapability}/10.
2. Align selected tasks heavily with their stated today's goal: "${missionGoal}".
3. Choose the most critical pending tasks that give them maximum impact.
4. For EACH chosen task, specify a one-line concise reason explaining why this task is critical for today's mission.
5. Provide a short, casual, punchy motivational note.
6. Provide the overall estimated completion text (e.g. "3.5 hours" or "4 hours").

You must return ONLY a valid JSON object matching the following structure without any markdown container wrapping:
{
  "todaysTasks": [
    { "id": "task_id_here", "reason": "concise one-sentence why aligning with goal" }
  ],
  "motivationalNote": "casual, gamer-meets-hustler motivational sentence",
  "estimatedCompletion": "e.g. 4.5 hours"
}
`;

    // 1. Try Claude first if configured
    if (process.env.ANTHROPIC_API_KEY) {
      try {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': process.env.ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1000,
            system: "You are the StreakOS AI Core, an expert productivity planner. You return only pristine JSON results without formatting or wrapper text.",
            messages: [{ role: 'user', content: promptText }],
          }),
        });

        if (response.ok) {
          const result = await response.json();
          const text = result.content?.[0]?.text?.trim();
          if (text) {
            // Strip any accidental markdown formatting if the model still wrapped it
            const cleanedText = text.replace(/^```json/, '').replace(/```$/, '').trim();
            const parsed = JSON.parse(cleanedText);
            return res.json(parsed);
          }
        } else {
          console.warn('Anthropic API prioritization error, falling back to Gemini', await response.text());
        }
      } catch (err) {
        console.error('Anthropic prioritization failed:', err);
      }
    }

    // 2. Try Gemini
    if (ai) {
      try {
        const genResponse = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: promptText,
          config: {
            systemInstruction: "You are the StreakOS AI Core. Return ONLY valid JSON matching the requested fields.",
            responseMimeType: 'application/json',
          },
        });
        const text = genResponse.text?.trim();
        if (text) {
          const parsed = JSON.parse(text);
          return res.json(parsed);
        }
      } catch (err) {
        console.error('Gemini prioritization failed:', err);
      }
    }

    // 3. Robust Static Fallback (Smart local priority sorting)
    // Sift through the pending tasks, sort by Priority (High > Medium > Low), and accumulate until max limit is reached.
    const sortedTasks = [...pending_tasks].sort((a, b) => {
      const score = (t: any) => {
        let sc = 0;
        if (t.priority === 'High') sc += 3;
        if (t.priority === 'Medium') sc += 2;
        if (t.priority === 'Low') sc += 1;
        // align with today's goal string
        const titleLower = (t.title || '').toLowerCase();
        const goalLower = missionGoal.toLowerCase();
        if (titleLower.split(' ').some((word: string) => word.length > 2 && goalLower.includes(word))) {
          sc += 5;
        }
        return sc;
      };
      return score(b) - score(a);
    });

    const maxMinutes = hoursLimit * 60;
    let currentMinutes = 0;
    const todaysTasks: { id: string; reason: string }[] = [];

    for (const t of sortedTasks) {
      if (currentMinutes + t.estimated_time <= maxMinutes || todaysTasks.length === 0) {
        todaysTasks.push({
          id: t.id,
          reason: t.priority === 'High' 
            ? 'Selected due to High priority status to keep your streak hot.' 
            : `Selected to directly support your mission of: "${missionGoal}".`
        });
        currentMinutes += t.estimated_time;
      }
    }

    const hours = (currentMinutes / 60).toFixed(1);
    const motivationalNote = `Sorted tasks by primary target. Stated goal: "${missionGoal}" is locked in! Lets crush it.`;

    return res.json({
      todaysTasks,
      motivationalNote,
      estimatedCompletion: `${hours} hours`
    });
  });

  // Serve static assets in production, or mount Vite middleware in development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StreakOS server booted successfully and binding to host 0.0.0.0:${PORT}`);
  });
}

startServer();
