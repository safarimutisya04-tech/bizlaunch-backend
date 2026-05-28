// backend/server.js
const express = require('express');
const cors    = require('cors');
require('dotenv').config();

const app  = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ status: 'BizLaunch Kenya API running ✅' });
});

app.post('/api/analyse', async (req, res) => {
  const { businessIdea, level } = req.body;

  if (!businessIdea || !level) {
    return res.status(400).json({ error: 'businessIdea and level are required.' });
  }

  const prompt = `
You are a Kenyan business expert with 20 years experience helping entrepreneurs start businesses in Kenya.

Analyse this business for a ${level}-level entrepreneur:
Business Idea: "${businessIdea}"

Respond ONLY with a valid JSON object, no explanation, no markdown, just pure JSON:
{
  "requirements": [
    { "title": "requirement name", "description": "detailed explanation for Kenya", "priority": "Essential" }
  ],
  "locations": [
    { "name": "specific town/area", "county": "county name", "score": "★★★★★", "reason": "why this location is ideal", "marketSize": "high/medium/low foot traffic", "competition": "low/medium/high competition", "rent": "KES X,XXX per month" }
  ],
  "costs": {
    "totalRange": "KES X,XXX – X,XXX",
    "breakdown": [
      { "icon": "🏠", "label": "cost item name", "amount": "KES X,XXX" }
    ],
    "monthlyCost": "KES X,XXX – X,XXX per month"
  },
  "legalSteps": [
    { "title": "step name", "description": "what to do and where to go in Kenya", "cost": "KES XXX or Free" }
  ],
  "tips": ["practical Kenya-specific tip"],
  "warnings": ["common mistake or risk in Kenya"]
}

Rules:
- All costs must be realistic KES figures for 2025 Kenya
- Locations must be real Kenyan towns where this business thrives
- Legal steps must reference real Kenyan bodies like KRA, county government, KEBS
- For ${level} level: ${level === 'beginner' ? 'give 5 requirements, 3 locations, 6 cost items, 4 legal steps, 4 tips, 2 warnings. Use low-cost estimates.' : level === 'intermediate' ? 'give 7 requirements, 5 locations, 8 cost items, 5 legal steps, 5 tips, 3 warnings. Use medium-scale estimates.' : 'give 10 requirements, 7 locations, 12 cost items, 7 legal steps, 7 tips, 4 warnings. Use full commercial estimates.'}
`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature:     0.7,
            maxOutputTokens: 3000,
          },
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Gemini error:', data);
      return res.status(500).json({ error: 'AI analysis failed. Try again.' });
    }

    const rawText = data.candidates[0].content.parts[0].text;

    // Clean the response — remove markdown backticks if present
    const cleaned = rawText
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();

    const parsed = JSON.parse(cleaned);
    return res.json(parsed);

  } catch (err) {
    console.error('Server error:', err.message);
    return res.status(500).json({ error: 'Analysis failed. Please try again.' });
  }
});

app.listen(port, () => {
  console.log(`🚀 BizLaunch Kenya API running on port ${port}`);
});