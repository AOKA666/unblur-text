export type Variant = {
  slug: string;
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  sub: string;
  pain: string[];
  specifics: { title: string; body: string }[];
  faq: { q: string; a: string }[];
  sample: string;
};

export const variants: Variant[] = [
  {
    slug: "unblur-text-in-screenshot",
    title: "Unblur text in a screenshot",
    description:
      "Drop a soft or re-compressed screenshot and get the words back as text, with every guessed character marked. Runs in your browser.",
    eyebrow: "Built for screenshots",
    h1: "Read the text in a blurry screenshot",
    sub:
      "Screenshots go soft when a page is scaled, re-shared, or saved as JPEG twice. Drop one here and get the words as text you can select — with the characters we guessed marked in yellow.",
    pain: [
      "I zoomed to 400% and the invoice number still isn't a number.",
      "The support thread is a screenshot of a screenshot. I need the error code.",
      "I have the picture. I don't have the words.",
    ],
    specifics: [
      {
        title: "Screenshots survive better than photos",
        body: "No camera shake, no lens blur — usually just resampling and JPEG. That is the easy case, and most screenshot reads come back clean.",
      },
      {
        title: "Dark mode is handled",
        body: "If the background is dark and the text is light, the reader flips the image before reading instead of returning empty output.",
      },
      {
        title: "Retina text is already sharp",
        body: "A 2× screenshot at 1440 px width needs no upscale. If you see flagged words anyway, the source was compressed, not small.",
      },
    ],
    faq: [
      {
        q: "Why does the text look fine on screen but read badly?",
        a: "Sub-pixel antialiasing and JPEG chroma subsampling soften letter edges at the pixel level, even when the screen looks crisp. The reader sees those edges, not the rendering your OS does.",
      },
      {
        q: "Can I paste a screenshot directly?",
        a: "Yes. Copy the region, click the dropzone and press Ctrl+V (Cmd+V on a Mac). No file needed.",
      },
      {
        q: "Does a longer screenshot work?",
        a: "Up to 20 MB and 3200 px on the long side. A full-page capture is usually taller than that, so crop the section with the text you need.",
      },
      {
        q: "What about text inside a video frame?",
        a: "Pause on the clearest frame and take a still. Motion blur is the one case where a second pass rarely helps.",
      },
    ],
    sample: "/samples/screenshot-blurry.png",
  },
  {
    slug: "read-blurry-text-from-image",
    title: "Read blurry text from a photo",
    description:
      "Handheld photos of receipts, menus and labels come out soft. Drop one and get the words as text, with a box on every character the reader guessed.",
    eyebrow: "For phone photos",
    h1: "Read blurry text from a photo",
    sub:
      "A receipt photographed at arm's length is the classic case: readable to a human by squinting, useless to a copy-paste. Drop the photo and get the lines back as text, with uncertain characters boxed.",
    pain: [
      "I can read the total. I can't read the card digits.",
      "The menu photo is fine until you reach the prices.",
      "It's in focus in my memory, not in the file.",
    ],
    specifics: [
      {
        title: "Shoot flat, not at an angle",
        body: "Straight-on shots read best. A 30° tilt loses the bottom line of a receipt to perspective, and the reader has no way to undistort it.",
      },
      {
        title: "One light source, no flash hotspot",
        body: "Glare eats contrast exactly where the numbers are. Move the paper, don't move the phone closer.",
      },
      {
        title: "4× upscale for small print",
        body: "Receipts and labels often sit at 9–11 px. The Pro pass upscales 4× before reading, which is where most of the gain is.",
      },
    ],
    faq: [
      {
        q: "Does shooting at higher resolution help?",
        a: "Up to a point. 12 MP is plenty; beyond that the limiter is focus and light, not pixel count. A steady 8 MP shot beats a shaky 48 MP one.",
      },
      {
        q: "Can it read a faded thermal receipt?",
        a: "Sometimes. Thermal paper loses contrast before it loses shape, so the contrast pass often recovers it. Fully blank areas stay blank — we won't fill them in.",
      },
      {
        q: "What if the paper is curved?",
        a: "Flatten it or press it under glass. Curvature pushes characters into each other and the reader merges them into one word.",
      },
      {
        q: "Are photos deleted after reading?",
        a: "They never leave your device, so there is nothing to delete on our side. Closing the tab clears the copy held in memory.",
      },
    ],
    sample: "/samples/receipt-blurry.png",
  },
];

export function getVariant(slug: string): Variant | undefined {
  return variants.find((variant) => variant.slug === slug);
}
