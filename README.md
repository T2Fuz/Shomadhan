# সমাধান

## Deploy করার ধাপ (Vercel)
GitHub Pages এর বদলে এখন **Vercel** ব্যবহার করবো, কারণ AI-এর উত্তর আনার কাজটা এখন একটা ছোট serverless function (`api/solve.js`) দিয়ে হয় — এটা চালাতে Vercel-এর মতো কিছু লাগে, GitHub Pages শুধু static ফাইল দেখাতে পারে, function চালাতে পারে না।

1. এই সবগুলো ফাইল তোমার GitHub repo (T2Fuz/Shomadhan)-তে push করো
2. [vercel.com](https://vercel.com) এ গিয়ে (তোমার আগের একাউন্ট দিয়ে) **Add New > Project** করে এই repo টা import করো
3. কোনো build setting বদলানোর দরকার নেই — "Other" ফ্রেমওয়ার্ক হিসেবে দেখালেই ঠিক আছে, এটাতে কোনো build step নেই
4. Deploy করার আগে (বা পরে Settings থেকে) **Environment Variables** এ গিয়ে একটা variable যোগ করো:
   - Name: `GEMINI_API_KEY`
   - Value: তোমার Gemini API key (নিচে দেখো কীভাবে পাবে)
5. Deploy করো — একটা লিংক পাবে যেমন `shomadhan.vercel.app` (Project Settings থেকে নামটা বদলে আরও ছোট/সুন্দর করতে পারবে)

## Gemini API key কীভাবে পাবে (ফ্রি)
1. [aistudio.google.com/apikey](https://aistudio.google.com/apikey) এ যাও (Google একাউন্ট দিয়ে লগইন করো, কোনো কার্ড লাগবে না)
2. "Create API key" এ ক্লিক করো, key টা কপি করো
3. এটাই Vercel-এর `GEMINI_API_KEY` এ বসাবে

**মনে রাখা জরুরি:** এটা ফ্রি হলেও আনলিমিটেড না — দিনে একটা নির্দিষ্ট সংখ্যক প্রশ্নের limit আছে (Google মাঝে মাঝে এই limit বদলায়)। অনেক মানুষ একসাথে ব্যবহার করলে সেই দিনের quota শেষ হয়ে যেতে পারে, তখন সাময়িকভাবে সমাধান পাওয়া বন্ধ থাকবে, পরের দিন আবার শুরু হবে। এই key টা কখনো browser-এর কোডে বা GitHub-এ পাবলিকভাবে রাখা যাবে না — শুধু Vercel-এর Environment Variable-এ থাকবে, এটাই নিরাপদ জায়গা।

## ⚠️ গুরুত্বপূর্ণ — Firestore Security Rules
Firestore Database এখন "test mode"-এ আছে, মানে যে কেউ (login ছাড়াই) সব ডেটা পড়তে/মুছতে পারবে। এটা ৩০ দিন পর নিজে থেকে বন্ধ হয়ে যাবে এবং তখন অ্যাপ কাজ করা বন্ধ করে দেবে, যদি না তার আগে security rules বসানো হয়।

**করণীয়:** Firebase Console → Firestore Database → Rules ট্যাবে গিয়ে নিচের rules বসিয়ে Publish করো:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/history/{historyId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## কীভাবে কাজ করে
- ইউজারনেম + পাসওয়ার্ড দিয়ে সাইনআপ/লগইন হয় (ভেতরে ভেতরে Firebase Auth ইউজারনেমকে একটা ফেক ইমেইলে (`username@shomadhan.local`) রূপান্তর করে ব্যবহার করে)
- প্রতিটা ইউজারের প্রশ্ন-উত্তরের history Firestore-এ `users/{uid}/history` এ সেভ হয়, তাই যেকোনো ডিভাইস থেকে লগইন করলেই আগের history দেখা যাবে
- প্রশ্ন সমাধানের অংশটা browser থেকে সরাসরি না গিয়ে `api/solve.js` (Vercel serverless function) এর মাধ্যমে Gemini API তে যায় — এভাবে আসল API key কখনো browser-এ প্রকাশ হয় না
- `manifest.json` ও `service-worker.js` অ্যাপটাকে Android/iPhone-এ "Add to Home Screen" করে ইনস্টল করার উপযোগী করে তোলে

## উত্তরের মান ও মডেল বদলানো
- শিক্ষকের নিয়ম (prompt) এখন সার্ভারে, `api/solve.js` ফাইলের ভেতরে (`CORE_RULES`, `DETAILED_STYLE`, `COMPACT_STYLE`)। নিয়ম বদলাতে হলে শুধু ওই ফাইল বদলে commit করলেই হবে।
- মডেল বদলাতে কোড ছোঁয়ার দরকার নেই: Vercel > Settings > Environment Variables এ `GEMINI_MODEL` নামে একটা variable বসাও (যেমন `gemini-3.5-flash`), তারপর Redeploy করো। কিছু না বসালে ডিফল্ট `gemini-3.5-flash-lite` চলবে।
