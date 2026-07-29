const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

app.post('/api/generate', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required.' });
  }

  const groqApiKey = process.env.GROQ_API_KEY;
  if (!groqApiKey) {
    return res.status(500).json({ error: 'Server configuration error: Groq API key missing.' });
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: `You are an expert study assistant. Return ONLY valid JSON matching this exact structure, with no markdown formatting wrappers (like \`\`\`json):
{
  "flashcards": [
    { "id": 1, "question": "string", "answer": "string" }
  ],
  "quiz": [
    {
      "id": 1,
      "question": "string",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": 0
    }
  ]
}`
          },
          {
            role: 'user',
            content: `Generate 4 flashcards and 3 multiple-choice quiz questions based on these notes/topic: ${prompt}`
          }
        ],
        temperature: 0.3,
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: `Groq API Error: ${errText}` });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return res.status(502).json({ error: 'Model returned an empty response.' });
    }

    // Safely parse JSON to guarantee well-formed structure back to client
    const parsedData = JSON.parse(content);
    res.json(parsedData);

  } catch (err) {
    console.error('Generation error:', err);
    res.status(500).json({ error: 'Failed to process request or parse model output.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
