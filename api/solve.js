// Vercel serverless function (CommonJS, so it works without a package.json).
// Keeps the Gemini API key on the server — the browser never sees it.
// Set GEMINI_API_KEY in Vercel Project Settings > Environment Variables.

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'সার্ভারে GEMINI_API_KEY বসানো নেই' });
    return;
  }

  try {
    const { text, imageBase64, imageMediaType, systemPrompt } = req.body || {};

    if (!text && !imageBase64) {
      res.status(400).json({ error: 'প্রশ্ন বা ছবি দাও' });
      return;
    }

    const parts = [];
    if (imageBase64) {
      parts.push({
        inline_data: {
          mime_type: imageMediaType || 'image/jpeg',
          data: imageBase64
        }
      });
    }
    parts.push({ text: text || 'ছবির প্রশ্নটা সমাধান করে দাও।' });

    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    const geminiResponse = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt || '' }] },
        contents: [{ role: 'user', parts }]
      })
    });

    if (!geminiResponse.ok) {
      const errBody = await geminiResponse.text();
      console.error('Gemini API error:', geminiResponse.status, errBody);
      let detail = '';
      try { detail = (JSON.parse(errBody).error || {}).message || ''; } catch (e) {}
      const status = geminiResponse.status === 429 ? 429 : 502;
      res.status(status).json({
        error: status === 429
          ? 'আজকের জন্য ফ্রি কোটা শেষ হয়ে গেছে, কিছুক্ষণ পর আবার চেষ্টা করো।'
          : 'Gemini: ' + (detail || geminiResponse.status).toString().slice(0, 200)
      });
      return;
    }

    const data = await geminiResponse.json();
    const answer = ((data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [])
      .map(p => p.text || '')
      .join('\n')
      .trim();

    if (!answer) {
      res.status(502).json({ error: 'AI থেকে খালি উত্তর এসেছে' });
      return;
    }

    res.status(200).json({ answer });
  } catch (err) {
    console.error('Handler error:', err);
    res.status(500).json({ error: 'সার্ভারে সমস্যা হয়েছে' });
  }
};
