export const site = {
  name: "Unblur Text",
  domain: "unblurtext.site",
  tagline: "Read the words, not a sharper picture.",
  description:
    "Drop a blurry screenshot, scan or receipt photo. Get editable text with every guessed character marked. Runs in your browser; the image never leaves your device.",
};

export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100"
).replace(/\/$/, "");

export const nav = [
  { href: "/#how", label: "How it works" },
  { href: "/#example", label: "Example" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];
