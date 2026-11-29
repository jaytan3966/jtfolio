/**
 * Static profile settings that rarely change. Everything else on the page
 * (hero text, experience, projects, courses) comes from DynamoDB and GitHub.
 */
export const SITE = {
  url: "https://jaydentan.vercel.app",
  domainLabel: "jaydentan.vercel.app",
  shortLabel: "jaydentan",
  name: "Jayden Tan",
  school: "UC Santa Barbara · Computer Science",
  resumeHref: "/api/resume",
  /** How many courses the Education section lists (highest rigor first). */
  coursesShown: 5,
};

export type SocialKey = "github" | "linkedin" | "spotify" | "instagram";

export const SOCIALS: { key: SocialKey; label: string; href: string }[] = [
  { key: "github", label: "GitHub", href: "https://github.com/jaytan3966" },
  { key: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/jaydentan1206/" },
  {
    key: "spotify",
    label: "Spotify",
    href: "https://open.spotify.com/user/31w6i5dhscgjrtshxlzsgmdnzyty",
  },
  { key: "instagram", label: "Instagram", href: "https://www.instagram.com/jaydent.an/" },
];

/** Page sections, in order. Used by the header nav and the ⌘K menu. */
export const SECTIONS = [
  { id: "live", label: "Live" },
  { id: "components", label: "Components" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "contact", label: "Contact" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

/** Shown in the "On repeat" telemetry tile. Edit here to change the song. */
export const ON_REPEAT = {
  track: "Obsessica",
  artist: "Malcolm Todd",
  albumArt:
    "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/c9/81/a8/c981a8ba-761e-b013-422a-23e2561cbaf6/196874412534.jpg/300x300bb.jpg",
  url: "https://open.spotify.com/track/77Jy02wGI2iU5HCcynsBmS",
  isPlaying: true, // shows the animated bars
};
