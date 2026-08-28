# সমাধান

## GitHub Pages এ আপলোড
এই folder এর সবগুলো ফাইল (index.html, manifest.json, service-worker.js, icons/, README.md) তোমার GitHub repo তে রাখো, GitHub Pages অন করো — ব্যস, লিংক রেডি।

## ⚠️ গুরুত্বপূর্ণ — ৩০ দিনের মধ্যে করতে হবে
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

এটা নিশ্চিত করবে যে প্রতিটা ইউজার শুধু নিজের history-ই দেখতে/মুছতে পারবে, অন্য কারো না। এটা যত তাড়াতাড়ি সম্ভব করে ফেলাই ভালো, ৩০ দিন অপেক্ষা করার দরকার নেই।

## কীভাবে কাজ করে
- ইউজারনেম + পাসওয়ার্ড দিয়ে সাইনআপ/লগইন হয় (ভেতরে ভেতরে Firebase Auth ইউজারনেমকে একটা ফেক ইমেইলে (`username@shomadhan.local`) রূপান্তর করে ব্যবহার করে)
- প্রতিটা ইউজারের প্রশ্ন-উত্তরের history Firestore-এ `users/{uid}/history` এ সেভ হয়, তাই যেকোনো ডিভাইস থেকে লগইন করলেই আগের history দেখা যাবে
- `manifest.json` ও `service-worker.js` অ্যাপটাকে Android/iPhone-এ "Add to Home Screen" করে ইনস্টল করার উপযোগী করে তোলে
