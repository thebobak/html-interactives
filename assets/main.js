// BEGIN:GAMES
const GAMES = [
  { slug: "call-simulation", title: "Questioning Sequence Components", url: "interactives/call-simulation/", icon: "📞", description: "A simulated sales call guiding learners through a product differentiator questioning sequence, with coaching cues at each step." },
  { slug: "discovery-questions-slideshow", title: "Discovery Questions Presentation", url: "interactives/discovery-questions-slideshow/", icon: "💡", description: "Flashcard slides of tagged discovery questions for sales conversations, each paired with a coaching takeaway on when and how to use it." },
  { slug: "item-tagging", title: "Sorting Activity", url: "interactives/item-tagging/", icon: "🏷️", description: "Learners sort 15 lesson descriptions one at a time into one or more categories by dragging cards into labeled buckets." },
  { slug: "proof-points", title: "Case Study Components", url: "interactives/proof-points/", icon: "📋", description: "A filterable library of customer proof points organized by industry, each summarizing an outcome and linking to the full case study." },
  { slug: "schedule-display", title: "Session Display", url: "interactives/schedule-display/", icon: "📅", description: "A filterable session catalog for a professional learning program, showing duration and facilitation type for each session." },
  { slug: "sorting-game", title: "Ungoverned Agents Risk Sorter | Okta", url: "interactives/sorting-game/", icon: "🎯", description: "Learners drag ungoverned AI agent risk scenarios into the correct categories, then check their answers to see how they scored." },
  { slug: "story-sort-game", title: "Matching Game", url: "interactives/story-sort-game/", icon: "🃏", description: "A drag-and-drop card sequencing game where learners arrange story events in the correct order." },
  { slug: "walk-through", title: "O4AA Product Areas Walkthrough", url: "interactives/walk-through/", icon: "🚀", description: "An interactive walkthrough of the O4AA product architecture, breaking a complex diagram into sections with narrated step-by-step panels." },
  { slug: "walk-through-demo", title: "Kitchen System Walkthrough", url: "interactives/walk-through-demo/", icon: "🗺️", description: "A demo of the walkthrough format using a kitchen system as example content, stepping through each department area with a zoomable diagram." },
];
// END:GAMES

function render() {
  document.getElementById("badge").textContent =
    `${GAMES.length} game${GAMES.length !== 1 ? "s" : ""}`;

  document.getElementById("grid").innerHTML = GAMES.map((game) => `
<a class="card" href="${game.url}" target="_blank" rel="noopener noreferrer">
  <div class="card-banner">
    <img src="thumbnails/${game.slug}.png" alt="" loading="lazy"
         onerror="this.style.display='none';this.nextElementSibling.removeAttribute('hidden')">
    <span hidden>${game.icon}</span>
    ${game.description ? `<div class="card-desc-overlay"><p class="card-desc">${game.description}</p></div>` : ""}
  </div>
  <div class="card-body">
    <div class="card-title">${game.title}</div>
  </div>
  <div class="card-footer">
    <span class="card-slug">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"
           stroke-linecap="round" stroke-linejoin="round">
        <path d="M1 4a1 1 0 0 1 1-1h3.5l1.5 1.5H14a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V4z"/>
      </svg>
      ${game.slug}
    </span>
    <span class="open-link">Open
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2"
           stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 8h10M8.5 3.5 13 8l-4.5 4.5"/>
      </svg>
    </span>
  </div>
</a>`).join("");
}

render();
