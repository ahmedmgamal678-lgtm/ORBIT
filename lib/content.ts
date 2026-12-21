export const features = [
  { title: "Smart Memory", body: "Save notes, facts and ideas in seconds. Give each one a category and tags so it is easy to find later." },
  { title: "Smart Search", body: "Search by meaning and keywords across everything you have saved. Results are ranked by relevance." },
  { title: "AI Assistant", body: "Ask questions in plain language. The assistant answers from your own memories and helps you plan your work." },
  { title: "Connected Knowledge", body: "ORBIT shows memories that relate to the one you are reading, so useful links surface on their own." },
  { title: "Tasks and Ideas", body: "Turn any memory into a task, or park a half-formed idea until you are ready for it." },
  { title: "Private by default", body: "Your memories belong to your account only. Export or delete them whenever you like." },
];

export const steps = [
  { title: "Capture", body: "Write it down once. A title, the details, a few tags." },
  { title: "Organize", body: "ORBIT groups what you save by category and tag, and keeps it tidy." },
  { title: "Recall", body: "Search or ask. The answer comes from what you saved, not from guesswork." },
  { title: "Connect", body: "See related memories side by side and spot patterns you would have missed." },
];

export const plans = [
  { name: "Free", price: "$0", note: "For getting started", items: ["Up to 200 memories", "Smart Search", "AI Assistant, bring your own API key", "Community support"], cta: "Start free", featured: false },
  { name: "Pro", price: "$9", note: "per month, for daily use", items: ["Unlimited memories", "Related-memory suggestions", "Tasks and ideas board", "Export to Markdown and JSON", "Priority support"], cta: "Get Pro", featured: true },
  { name: "Team", price: "$19", note: "per seat, per month", items: ["Everything in Pro", "Shared workspaces", "Roles and permissions", "Admin controls"], cta: "Contact us", featured: false },
];

export const faqs = [
  { q: "Do I need a paid AI subscription?", a: "No. ORBIT works with the API key you provide, and the free tiers of supported providers are enough to try the assistant. Memory and search work without any AI key." },
  { q: "Who can see my memories?", a: "Only you. Memories are stored in your account and are never used to train models." },
  { q: "Can I export my data?", a: "Yes. You can export every memory as Markdown or JSON at any time." },
  { q: "Which AI providers are supported?", a: "Anthropic, OpenAI and Google Gemini. You pick one in your settings and paste your key." },
  { q: "Where is ORBIT hosted?", a: "On Vercel, with a Postgres database on Neon." },
];
