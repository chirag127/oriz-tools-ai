// The AI tools: copy for the page, steps, FAQ and related links. One place so pages stay short.

export interface Faq {
  question: string;
  answer: string;
}
export interface Step {
  title: string;
  text: string;
}
export type ToolGroup = 'Text' | 'Writing' | 'Images';
export interface ToolInfo {
  slug: string;
  name: string;
  /** Short label for the sidebar and the header menu. */
  short: string;
  group: ToolGroup;
  tagline: string;
  title: string;
  description: string;
  steps: Step[];
  faqs: Faq[];
}

const SERVICES_FAQ: Faq = {
  question: 'Who receives my text?',
  answer:
    'Free third-party AI services answer the request, such as Pollinations, gpt4free and AI Horde. Your text is sent to one of them, and some may store it. Do not enter private or sensitive data. Chrome built-in AI keeps text on your device when your browser has it.',
};
const KEY_FAQ: Faq = {
  question: 'Can I use my own API key?',
  answer:
    'Yes. Open "Use your own key" on the page and paste a key from Gemini, OpenRouter, Groq, Cohere or Anthropic. It is kept in this tab only and is cleared when you close the tab.',
};
const COST_FAQ: Faq = {
  question: 'Is it free?',
  answer:
    'Yes. The tool uses free services and has no sign-up. Free services can be slow or busy at times. If one fails, the tool tries the next one.',
};

export const TOOLS: ToolInfo[] = [
  {
    slug: 'rewrite',
    name: 'AI Rewrite and Paraphrase',
    short: 'Rewrite',
    group: 'Text',
    tagline: 'Rewrite any text in new words, in the tone you pick.',
    title: 'AI Rewrite and Paraphrase Tool (Free)',
    description:
      'Paraphrase and rewrite text with free AI. Choose a formal, casual, shorter, longer or simpler style. No sign-up.',
    steps: [
      { title: 'Paste your text', text: 'Type or paste up to 12,000 characters into the input box.' },
      { title: 'Pick a style', text: 'Choose Standard, Formal, Casual, Shorter, Longer or Simpler.' },
      { title: 'Rewrite', text: 'Press Rewrite. The new text appears as it is written.' },
      { title: 'Copy the result', text: 'Press Copy, or change the style and run it again.' },
    ],
    faqs: [
      {
        question: 'Does it keep my meaning?',
        answer: 'It aims to. Always read the result before you use it, because AI can change small details.',
      },
      {
        question: 'Does it work in other languages?',
        answer: 'It keeps the language of your text. Results are best in widely used languages.',
      },
      SERVICES_FAQ,
      KEY_FAQ,
      COST_FAQ,
    ],
  },
  {
    slug: 'summarize',
    name: 'AI Summarize',
    short: 'Summarize',
    group: 'Text',
    tagline: 'Turn a long text into a short summary or a list of key points.',
    title: 'AI Text Summarizer (Free)',
    description: 'Summarize articles and notes with free AI. Pick the length and get a paragraph or bullet points.',
    steps: [
      { title: 'Paste your text', text: 'Paste an article, email or notes into the input box.' },
      { title: 'Choose length and format', text: 'Short, medium or long. Paragraph or bullet points.' },
      { title: 'Summarize', text: 'Press Summarize. Chrome built-in AI is used first when your browser has it.' },
      { title: 'Copy the summary', text: 'Press Copy to use the result anywhere.' },
    ],
    faqs: [
      {
        question: 'How long can the text be?',
        answer: 'Up to 12,000 characters. For longer text, summarize it in parts.',
      },
      {
        question: 'Can the summary contain mistakes?',
        answer: 'Yes. AI can miss or misstate a point. Check important facts against the source.',
      },
      SERVICES_FAQ,
      KEY_FAQ,
      COST_FAQ,
    ],
  },
  {
    slug: 'grammar',
    name: 'AI Grammar Fix',
    short: 'Grammar fix',
    group: 'Text',
    tagline: 'Fix spelling, grammar and punctuation. See every change.',
    title: 'AI Grammar Checker and Fixer (Free)',
    description:
      'Fix grammar, spelling and punctuation with free AI. Choose US, UK or Indian English and see each change highlighted.',
    steps: [
      { title: 'Paste your text', text: 'Type or paste the text you want to check.' },
      { title: 'Pick a spelling style', text: 'Choose US, UK or Indian English.' },
      { title: 'Fix grammar', text: 'Press Fix grammar. The corrected text appears below.' },
      {
        title: 'Review the changes',
        text: 'Removed words are struck through. Added words are underlined. Then copy the result.',
      },
    ],
    faqs: [
      {
        question: 'Will it change my style?',
        answer: 'No. It is told to change as little as possible and to fix errors only.',
      },
      {
        question: 'How do I see what changed?',
        answer: 'The change view marks removed words and added words, so you can accept only what you agree with.',
      },
      SERVICES_FAQ,
      KEY_FAQ,
      COST_FAQ,
    ],
  },
  {
    slug: 'alt-text',
    name: 'AI Image Alt Text',
    short: 'Image alt text',
    group: 'Images',
    tagline: 'Write clear alt text for an image, for screen reader users.',
    title: 'AI Image Alt Text Generator (Free)',
    description:
      'Generate short, useful alt text for any image with free AI. Your image is resized in your browser first.',
    steps: [
      { title: 'Choose an image', text: 'Pick a PNG, JPG, WebP or GIF file, or drop it on the box.' },
      { title: 'Add context (optional)', text: 'Say where the image is used, for example "a recipe blog".' },
      { title: 'Generate', text: 'Press Write alt text. A small copy of the image is sent to the AI service.' },
      { title: 'Copy the alt text', text: 'Edit the text if you like, then press Copy.' },
    ],
    faqs: [
      {
        question: 'Is my image uploaded?',
        answer:
          'A small copy (longest side 768 pixels) is sent to a free AI service that can read images. The original file stays on your device. Do not use private images.',
      },
      {
        question: 'How long should alt text be?',
        answer: 'Aim for one sentence under 125 characters. Describe what matters, not every detail.',
      },
      {
        question: 'Why did it fail?',
        answer:
          'Not every free service can read images. If all of them are busy or cannot read images, add your own Gemini key under "Use your own key".',
      },
      KEY_FAQ,
    ],
  },
  {
    slug: 'image-generate',
    name: 'AI Image Generate',
    short: 'Image generate',
    group: 'Images',
    tagline: 'Describe a picture and get an image in seconds.',
    title: 'AI Image Generator (Free, No Sign-up)',
    description:
      'Create images from a text description with free AI. Pick a size and a style, then download the image.',
    steps: [
      { title: 'Describe the image', text: 'Write what you want to see. Be specific about subject, place and light.' },
      { title: 'Pick size, style and seed', text: 'Choose a size, an optional style, and a seed. Press Improve prompt with AI for a richer description.' },
      { title: 'Generate', text: 'Press Generate. The image loads straight from the free image service.' },
      { title: 'Download', text: 'Press Download, or press the shuffle button for a new seed and generate again.' },
    ],
    faqs: [
      {
        question: 'Who makes the image?',
        answer:
          'Pollinations, a free image service. Your description is sent to it. Do not include private information.',
      },
      {
        question: 'Can I use the images?',
        answer: 'Check the service terms for your use. Do not use the tool to copy a living artist or a real person.',
      },
      {
        question: 'Why is it slow?',
        answer: 'A free service can be busy. Wait a few seconds, or pick a new seed and try again.',
      },
      {
        question: 'What does the seed do?',
        answer: 'The same prompt, size and seed give the same image again. Change the seed to get a different one.',
      },
      COST_FAQ,
    ],
  },
  {
    slug: 'writing-assistant',
    name: 'AI Writing Assistant',
    short: 'Writing assistant',
    group: 'Writing',
    tagline: 'Draft a blog post, email, essay, story, poem or lyrics, then keep writing.',
    title: 'AI Writing Assistant (Free, No Sign-up)',
    description:
      'Write a first draft with free AI. Pick the type, style, tone and length, then continue the text from where it stops.',
    steps: [
      { title: 'Pick the type', text: 'Choose a blog post, email, essay, short story, poem or song lyrics.' },
      { title: 'Set style, tone and length', text: 'For example plain and friendly, about 280 words.' },
      { title: 'Write the brief', text: 'Say what the text is about, then press Write a draft.' },
      { title: 'Edit and continue', text: 'Edit the draft, add a direction if you like, and press Continue writing.' },
    ],
    faqs: [
      {
        question: 'Is the draft ready to publish?',
        answer: 'Treat it as a first draft. Check facts, names and numbers, and make it your own.',
      },
      {
        question: 'How much text does Continue writing read?',
        answer: 'The last 4,000 characters of the draft, so long texts still get a quick answer.',
      },
      SERVICES_FAQ,
      KEY_FAQ,
      COST_FAQ,
    ],
  },
  {
    slug: 'headline-ideas',
    name: 'Headline Ideas',
    short: 'Headline ideas',
    group: 'Writing',
    tagline: 'Get headline ideas for an article, with a length check for search titles.',
    title: 'Headline Idea Generator (Free)',
    description:
      'Get 15 template headlines on your device as you type, plus 10 more ideas from free AI. Each shows its length.',
    steps: [
      { title: 'Type the topic', text: 'For example "save tax on salary".' },
      { title: 'Read the template ideas', text: 'Fifteen ideas appear at once. They are made on your device.' },
      { title: 'Ask AI for more', text: 'Press More ideas with AI for ten more specific ideas.' },
      { title: 'Copy one', text: 'Press Copy next to the headline you like.' },
    ],
    faqs: [
      {
        question: 'Why does it show the length?',
        answer:
          'Search results often cut titles longer than about 60 characters. Ideas over 60 are marked as long.',
      },
      {
        question: 'Are the template ideas sent anywhere?',
        answer: 'No. Only the More ideas with AI button sends your topic to a free AI service.',
      },
      SERVICES_FAQ,
      KEY_FAQ,
      COST_FAQ,
    ],
  },
  {
    slug: 'translate',
    name: 'AI Translate',
    short: 'Translate',
    group: 'Text',
    tagline: 'Translate text between 29 languages.',
    title: 'AI Translator (Free, 29 Languages)',
    description: 'Translate text with free AI, including Hindi, Tamil, Bengali, Spanish, French and more. No sign-up.',
    steps: [
      { title: 'Paste your text', text: 'Type or paste the text to translate.' },
      { title: 'Choose languages', text: 'Pick the target language. Leave the source on Detect, or set it.' },
      {
        title: 'Translate',
        text: 'Press Translate. Chrome built-in translation is used first when your browser has it.',
      },
      { title: 'Copy the result', text: 'Press Copy, or use Swap to translate back.' },
    ],
    faqs: [
      {
        question: 'How accurate is it?',
        answer: 'Good for general text. For legal, medical or other critical text, ask a qualified translator.',
      },
      {
        question: 'Does it work offline?',
        answer: 'Only with Chrome built-in translation, after your browser has downloaded the language pack.',
      },
      SERVICES_FAQ,
      KEY_FAQ,
      COST_FAQ,
    ],
  },
];

export function toolBySlug(slug: string): ToolInfo {
  const found = TOOLS.find(t => t.slug === slug);
  if (!found) throw new Error(`Unknown AI tool: ${slug}`);
  return found;
}
