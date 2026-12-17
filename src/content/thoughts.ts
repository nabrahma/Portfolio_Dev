/**
 * The notes # mode pins beside each section: why it looks the way it does.
 * Keyed by the section's data-label. # mode shows the site as a lo-fi
 * wireframe, so a recruiter can see how it started and what drove each
 * decision; pressing # again shows the finished page.
 */
export const thoughts: Record<string, string> = {
  // Home
  Intro: "Lead with a name and one honest line. The dotted words are alive: point at them. Nothing to scroll past before you know who I am.",
  Projects: "Five cards fanned like a hand. Point at one and the rest step back, so only one thing asks for attention.",
  Work: "Six things behind one strip of tabs: home stays short, and everything is one click away.",
  "3D art": "Half of what I make is art, so it gets its own shelf, after the engineering.",
  Desk: "The human bit: my time of day, the song on repeat, renders to flick through. Personality instead of skill bars.",
  // /projects
  Index: "The same card as on home, so a project looks the same wherever it shows up.",
  // /projects/[slug]
  Overview: "Title on the left, the card on the right. The card flies in from the page you came from, so you never lose your place.",
  Screens: "Real screenshots, big enough to read, breaking out of the text column.",
  Notes: "Each paragraph leads with one sentence in full colour. Skim the bright lines; read the grey if you are curious.",
  Demo: "Don't explain the maths. Let people play with it.",
  // /art
  Renders: "No titles, no captions. The renders do the talking.",
  // /playground
  Islands: "Four tiny worlds, one thing to do in each, lit by your own clock. three.js, with pixel effects drawn the pixelfx way.",
};
