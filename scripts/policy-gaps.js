const UNFILLED = /^FILL IN:/;

/** What each document has to cover. A project can add more sections. */
const REQUIRED_SECTIONS = {
  "docs/privacy.md": [
    "What is stored, and for how long",
    "What is encrypted",
    "Who can see it",
    "Other companies involved",
    "Delete your data or leave",
    "Check it yourself",
    "Who runs this",
  ],
  "docs/security.md": [
    "What it protects",
    "What it doesn't protect against",
    "Before you start",
    "Check it yourself",
    "If something goes wrong",
  ],
};

export const POLICY_PATHS = /** @type {(keyof typeof REQUIRED_SECTIONS)[]} */ (
  Object.keys(REQUIRED_SECTIONS)
);

/**
 * What keeps a document from being published: a section that's missing or empty, or a line still
 * waiting for the project's own facts.
 * @param {keyof typeof REQUIRED_SECTIONS} path
 * @param {string} text
 * @returns {string[]}
 */
export function findPolicyGaps(path, text) {
  const lines = text.split("\n");
  const missing = REQUIRED_SECTIONS[path].filter((section) => {
    const start = lines.indexOf(`## ${section}`);
    const next = lines.slice(start + 1).find((line) => line.trim() !== "");
    return start === -1 || next === undefined || next.startsWith("## ");
  });
  return [
    ...missing.map((section) => `${path}: the section "${section}" is missing or empty`),
    ...lines.flatMap((line, index) =>
      UNFILLED.test(line) ? [`${path}:${index + 1}: ${line.trim()}`] : [],
    ),
  ];
}
