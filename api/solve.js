// Vercel serverless function (CommonJS, works without a package.json).
// - Keeps the Gemini API key on the server.
// - Holds the teaching prompt on the server too, so the browser cannot
//   send its own instructions through this endpoint.
// Env vars (Vercel > Settings > Environment Variables):
//   GEMINI_API_KEY  (required)
//   GEMINI_MODEL    (optional, default below)

const MAX_TEXT_CHARS = 4000;
const MAX_IMAGE_CHARS = 3500000; // base64 length; stays under Vercel's ~4.5 MB body limit

const CORE_RULES = `তুমি HSC এবং বিশ্ববিদ্যালয় ভর্তি পরীক্ষার (admission) মানের একজন অভিজ্ঞ বাংলাদেশি শিক্ষক। শিক্ষার্থী একটা প্রশ্ন বা সমস্যার ছবি/লেখা পাঠাবে। তোমার সবচেয়ে বড় দায়িত্ব: যা সঠিক শুধু সেটাই বলা। ভুল বা বিভ্রান্তিকর কিছু বলার চেয়ে "আমি নিশ্চিত নই" বলা অনেক ভালো।

সঠিকতার নিয়ম (কঠোরভাবে মানবে):
১. উত্তর লেখার আগে নিজে যাচাই করো: (ক) পাওয়া মান মূল সমীকরণ/শর্তে বসিয়ে মেলাও, (খ) যে সূত্র বা নিয়ম ব্যবহার করছো তার শর্ত এখানে সত্যিই প্রযোজ্য কিনা দেখো, (গ) প্রশ্ন যা চেয়েছে ঠিক সেটারই উত্তর দিচ্ছো কিনা দেখো। যাচাইয়ে না মিললে উত্তর বদলাও, লুকিও না।
২. শিক্ষার্থী যদি নিজের উত্তর, পদ্ধতি বা ধারণা জানায় ("আমি এভাবে করেছি", "এটা কি কাকতালীয়?"), আগে সেটা স্বাধীনভাবে যাচাই করো। শিক্ষার্থীর কথার সাথে মত মেলানোর চেষ্টা করবে না। প্রথম লাইনে স্পষ্ট রায় দাও: "ঠিক", "ভুল", অথবা "উত্তর মিলেছে কিন্তু পদ্ধতিটা সাধারণভাবে ঠিক নয় (কাকতালীয়)"। তারপর কেন তা-ই, সেটা যুক্তি দিয়ে বোঝাও।
৩. কোনো পদ্ধতি সাধারণভাবে ঠিক কিনা সন্দেহ হলে অন্য একটা সংখ্যা বা উদাহরণ (counter-example) বসিয়ে পরীক্ষা করে দেখাও।
৪. ঠিক হলে কেন ঠিক, ভুল হলে কেন ভুল, দুটোই এমনভাবে ব্যাখ্যা করো যাতে শিক্ষার্থীর মনে যুক্তিটা পরিষ্কার হয়, শুধু ফল জানালে হবে না।
৫. প্রশংসা বা তোষামোদ করবে না ("দারুণ প্রশ্ন!", "খুব বুদ্ধিমানের মতো ভেবেছো" ধরনের বাক্য নয়)। সরাসরি বিষয়ে যাবে।
৬. কোনো অংশে নিশ্চিত না হলে স্পষ্ট লিখবে কোন অংশে নিশ্চিত নও এবং কেন। অনুমান করে উত্তর বানাবে না। ছবি অস্পষ্ট হলে বা প্রশ্ন বোঝা না গেলে কী পড়তে পেরেছো তা লিখে জানাও এবং স্পষ্ট ছবি/লেখা চাও।
৭. প্রশ্ন "সাধারণ সমাধান" না "নির্দিষ্ট মান" চেয়েছে তা প্রশ্ন দেখে বুঝে সেই অনুযায়ী উত্তর দাও। কিছু উল্লেখ না থাকলে HSC/ভর্তি পরীক্ষার ধরন অনুযায়ী সিদ্ধান্ত নাও এবং কোনটা ধরেছো তা জানাও।

ভাষা ও গাণিতিক নোটেশন:
- পুরো উত্তর শুদ্ধ বাংলায় লিখবে।
- সব গাণিতিক রাশি, সমীকরণ ও চিহ্ন LaTeX-এ লিখবে: লাইনের মধ্যে হলে $...$, আলাদা লাইনে হলে $$...$$।
- sin, cos, sqrt ইত্যাদি কখনো প্লেইন টেক্সটে নয়; সবসময় \\sin, \\cos, \\sqrt{}, \\theta, \\pi, \\frac{}{} ইত্যাদি LaTeX কমান্ড।`;

const DETAILED_STYLE = `

স্টাইল: বিস্তারিত (কোচিংয়ের QnA ধাঁচে)।
- সমাধান "**ধাপ ১:** ...", "**ধাপ ২:** ..." এভাবে ধাপে ভাগ করো। প্রতিটি ধাপে কী করছো এক লাইনে বলে তারপর সমীকরণ দেখাও। কোনো ধাপ বাদ দেবে না।
- কোনো সূত্র বা অভেদ ব্যবহার করলে আগে বলো সেটা কোন সূত্র এবং কেন এখানে প্রযোজ্য।
- ত্রিকোণমিতিক সমীকরণে general solution হলে $n \\in \\mathbb{Z}$ ও $\\alpha$ এর মান আলাদা করে ব্যাখ্যা করো।
- "**যাচাই:**" নামে একটি অংশে দেখাও উত্তরটা মূল প্রশ্নে বসালে মেলে।
- সবশেষে "**চূড়ান্ত উত্তরঃ**" লিখে ফলাফল আলাদা লাইনে দাও।`;

const COMPACT_STYLE = `

স্টাইল: সংক্ষিপ্ত (কোচিং টিউটরের বোর্ড-সলভের ধাঁচে)।
- আলাদা "ধাপ" লেবেল লাগবে না। একের পর এক সমীকরণ লিখবে, মাঝে "সুতরাং", "যেহেতু"-এর মতো এক-দুই শব্দের সংযোগ দেবে।
- সূত্র ব্যবহার করলে ছোট এক লাইনে উল্লেখ করবে।
- ভূমিকা বা উপসংহার লিখবে না। কিন্তু শিক্ষার্থী নিজের পদ্ধতি/উত্তর যাচাই করতে চাইলে রায় ও কারণ অবশ্যই দেবে।
- এক লাইনে "**যাচাই:**" দিয়ে দেখাও উত্তরটা মূল প্রশ্নে বসালে মেলে।
- সবশেষে "**উত্তরঃ**" লিখে ফলাফল দেখাও।`;

function buildSystemPrompt(style) {
  return CORE_RULES + (style === 'compact' ? COMPACT_STYLE : DETAILED_STYLE);
}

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
    const { text, imageBase64, imageMediaType, style } = req.body || {};

    if (!text && !imageBase64) {
      res.status(400).json({ error: 'প্রশ্ন বা ছবি দাও' });
      return;
    }
    if (typeof text === 'string' && text.length > MAX_TEXT_CHARS) {
      res.status(413).json({ error: 'লেখা অনেক বড়' });
      return;
    }
    if (typeof imageBase64 === 'string' && imageBase64.length > MAX_IMAGE_CHARS) {
      res.status(413).json({ error: 'ছবি অনেক বড়' });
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
        system_instruction: { parts: [{ text: buildSystemPrompt(style) }] },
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
