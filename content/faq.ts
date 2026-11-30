export type Faq = { q: string; a: string };

export const faqs: Faq[] = [
  {
    q: "Can you unblur text that was pixelated on purpose?",
    a: "No. Pixelation and mosaic blur throw the letters away, and no model can put them back. Anything that claims to “reveal” censored text is inventing new characters. We mark the characters we had to guess, and we tell you when there is nothing left to read.",
  },
  {
    q: "Why are some words highlighted?",
    a: "The reader scored them under 80, usually because the letters are soft, overlapped, or low-contrast. Click a word and the matching box lights up in the image so you can judge it yourself.",
  },
  {
    q: "What is the clean .jpg for?",
    a: "It is the copy the reader worked from: resampled up, contrast lifted, kept in this browser. Every result shows that copy next to your original — use the Original / Cleaned switch above the image to flip between them, and download the .jpg if you need something readable to send or to keep. It is not a generative restoration — it never invents letters, so it will not look like a different photograph. If the photo is soft, the copy is soft in the same places, just easier to read.",
  },
  {
    q: "Is my image uploaded somewhere?",
    a: "No. The reader is a ~10 MB download that runs in this browser tab, and the image stays in memory. After the first load you can switch off your connection and it still works.",
  },
  {
    q: "Does it work on handwriting?",
    a: "Printed text works best. Neat block capitals often come through; cursive usually does not. If most of the result is yellow, treat it as a guess, not a reading.",
  },
  {
    q: "What is the largest image?",
    a: "20 MB. Anything longer than 3200 px on the long side is resampled down, not rejected, so a 4K phone photo is fine.",
  },
  {
    q: "Which languages are supported?",
    a: "English ships with this build. Each extra language is a separate model download — tell us which one you need and it goes first.",
  },
  {
    q: "Can I use it on client documents?",
    a: "Yes. It is a local tool: nothing is stored, nothing is shared, and there is no account to tie a file to. Your own obligations for handling third-party data still apply.",
  },
];
