export const STYLE = `
:root { color-scheme: light dark; --text: #1b2330; --muted: #525d6e; --background: #ffffff; --rule: #d5dbe4; --accent: #1f4fb0; }
@media (prefers-color-scheme: dark) { :root { --text: #e9eef7; --muted: #aab5c6; --background: #12161d; --rule: #38414f; --accent: #a5c2ff; } }
body { max-width: 42rem; margin: 0 auto; padding: 1.5rem 1rem; font: 1rem/1.6 system-ui, sans-serif; color: var(--text); background: var(--background); overflow-wrap: anywhere; }
h1 { font-size: 1.7rem; line-height: 1.2; }
h2 { margin-top: 2rem; font-size: 1.2rem; }
a { color: var(--accent); }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
table { border-collapse: collapse; }
th, td { padding: 0.4rem 0.75rem 0.4rem 0; border-bottom: 1px solid var(--rule); text-align: left; vertical-align: top; }
footer { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid var(--rule); color: var(--muted); }
footer nav { display: flex; flex-wrap: wrap; gap: 0 1.25rem; }
footer a { display: inline-block; padding-block: 0.6rem; }
`;
