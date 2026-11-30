export const example = {
  image: "/samples/receipt-blurry.png",
  alt: "A phone photo of a hardware-store receipt, soft enough that the digits need squinting",
  caption:
    "Two characters came back wrong — the register code and one total line — and both are flagged. The flag is a prompt to look, not a verdict.",
  meta: "sample-receipt.png · one pass · 2160×1560",
  flagged: 5,
  lines: [
    { words: [{ t: "NORTHSIDE", c: 96 }, { t: "HARDWARE", c: 95 }, { t: "CO.", c: 91 }] },
    { words: [{ t: "128", c: 93 }, { t: "Mercer", c: 91 }, { t: "St", c: 87 }] },
    { words: [{ t: "2026-11-14", c: 91 }, { t: "19:42", c: 86 }, { t: "REG", c: 82 }, { t: "@€7", c: 24 }] },
    { words: [{ t: "12", c: 94 }, { t: "x", c: 83 }, { t: "PLUMB", c: 89 }, { t: "ELBOW", c: 88 }, { t: "1/2", c: 84 }, { t: "36.00", c: 78 }] },
    { words: [{ t: "2", c: 92 }, { t: "x", c: 85 }, { t: "TEFLON", c: 88 }, { t: "TAPE", c: 87 }, { t: "4.490", c: 79 }] },
    { words: [{ t: "1", c: 92 }, { t: "x", c: 84 }, { t: "PIPE", c: 90 }, { t: "WRENCH", c: 87 }, { t: "14IN", c: 73 }, { t: "7.80", c: 89 }] },
    { words: [{ t: "SUBTOTAL", c: 94 }, { t: "48.20", c: 91 }] },
    { words: [{ t: "TAX", c: 90 }, { t: "8.0%", c: 85 }, { t: "3.86", c: 87 }] },
    { words: [{ t: "TOTAL", c: 95 }, { t: "52.06", c: 92 }] },
    { words: [{ t: "VISA", c: 90 }, { t: "****4417", c: 83 }] },
    { words: [{ t: "APPROVED", c: 89 }, { t: "19:42:07", c: 55 }] },
    { words: [{ t: "KEEP", c: 91 }, { t: "YOUR", c: 90 }, { t: "RECEIPT", c: 92 }] },
  ],
};
