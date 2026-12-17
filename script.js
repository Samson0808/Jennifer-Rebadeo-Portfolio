// JHR portfolio interactions.
const CONTACT_EMAIL = "jennifer.rebadeo@gmail.com";

const progress = document.getElementById("progress");
window.addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = (max > 0 ? window.scrollY / max * 100 : 0) + "%";
});
document.getElementById("year").textContent = new Date().getFullYear();

const portfolioVisitCount = document.getElementById("portfolioVisitCount");
const portfolioVisitStatus = portfolioVisitCount?.closest(".footer-visits");
const isHostedPortfolio = window.location.hostname === "engr-sam-jhr.github.io" &&
  /^\/Jennifer-Rebadeo-Portfolio(?:\/|$)/.test(window.location.pathname);
if (portfolioVisitCount && portfolioVisitStatus && isHostedPortfolio) {
  portfolioVisitStatus.dataset.state = "loading";
  portfolioVisitStatus.setAttribute("aria-busy", "true");
  portfolioVisitCount.textContent = "Loading…";

  const goatCounterScript = document.createElement("script");
  goatCounterScript.src = "https://gc.zgo.at/count.js";
  goatCounterScript.async = true;
  goatCounterScript.dataset.goatcounter = "https://jhr-engr-sam.goatcounter.com/count";
  goatCounterScript.addEventListener("error", () => {
    console.error("GoatCounter could not load; this page view may not be recorded.");
  }, { once: true });
  document.head.append(goatCounterScript);

  fetch("https://jhr-engr-sam.goatcounter.com/counter/TOTAL.json", {
    headers: { Accept: "application/json" },
    cache: "no-store"
  })
    .then(response => {
      if (!response.ok) {
        throw new Error(`GoatCounter returned HTTP ${response.status}.`);
      }
      return response.json();
    })
    .then(data => {
      if (typeof data.count !== "string" || !data.count.trim()) {
        throw new TypeError("GoatCounter returned an invalid total.");
      }
      portfolioVisitCount.textContent = data.count;
      portfolioVisitStatus.dataset.state = "loaded";
    })
    .catch(error => {
      console.error("Could not load the portfolio page-view total:", error);
      portfolioVisitCount.textContent = "Unavailable";
      portfolioVisitStatus.dataset.state = "error";
    })
    .finally(() => {
      portfolioVisitStatus.removeAttribute("aria-busy");
    });
}

const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
menuToggle.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});
mainNav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}));

const toolMarquee = document.querySelector(".tool-marquee");
const toolMarqueeToggle = document.getElementById("toolMarqueeToggle");
toolMarqueeToggle.addEventListener("click", () => {
  const isPaused = toolMarquee.classList.toggle("is-paused");
  toolMarqueeToggle.textContent = isPaused ? "Resume" : "Pause";
  toolMarqueeToggle.setAttribute("aria-label", isPaused ? "Resume logo motion" : "Pause logo motion");
});

// Reveal sections as they enter the viewport.
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

// Filterable project gallery.
const filters = document.querySelectorAll(".filter");
const cards = document.querySelectorAll(".project-card");
filters.forEach(button => button.addEventListener("click", () => {
  filters.forEach(b => b.classList.remove("active"));
  button.classList.add("active");
  const category = button.dataset.filter;
  cards.forEach(card => {
    card.classList.toggle("hidden", category !== "all" && card.dataset.category !== category);
  });
  // Structural work reads as a vertical shelf of works when its category is active.
  document.getElementById("projectGrid").classList.toggle("shelf", category === "engineering");
}));

// Project detail modal.
const modal = document.getElementById("projectModal");
const modalBox = modal.querySelector(".modal-box");
const modalImage = document.getElementById("modalImage");
const modalGallery = document.getElementById("modalGallery");
const closeModal = () => { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); };
let openCard = null;
function showCard(card) {
  openCard = card;
  document.getElementById("modalTitle").textContent = card.dataset.title;
  document.getElementById("modalType").textContent = card.dataset.type;
  document.getElementById("modalDescription").textContent = card.dataset.description;
  if (card.dataset.full) {
    modalImage.src = card.dataset.full;
    modalImage.alt = `${card.dataset.title} — preview`;
    modalImage.hidden = false;
    modalBox.classList.add("has-image");
  } else {
    modalImage.removeAttribute("src");
    modalImage.alt = "";
    modalImage.hidden = true;
    modalBox.classList.remove("has-image");
  }
  // Drawing sets scroll sheet by sheet inside the open card.
  if (card.dataset.gallery) {
    const sheets = card.dataset.gallery.split(",").map(path => path.trim()).filter(Boolean);
    modalGallery.innerHTML = sheets.map((path, index) =>
      `<img src="${path}" alt="${card.dataset.title} — sheet ${index + 1} of ${sheets.length}" loading="lazy">`
    ).join("");
    modalGallery.hidden = false;
    modalGallery.scrollTop = 0;
    modalBox.classList.add("has-gallery");
  } else {
    modalGallery.innerHTML = "";
    modalGallery.hidden = true;
    modalBox.classList.remove("has-gallery");
  }
  const wasOpen = modal.classList.contains("open");
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  if (!wasOpen) modal.querySelector(".modal-close").focus();
}
cards.forEach(card => card.addEventListener("click", e => {
  if (e.target.closest("a")) return; // links inside a card open themselves, not the popup
  showCard(card);
}));
// Step through the projects the current filter shows.
const stepCard = dir => {
  const visible = [...cards].filter(c => !c.classList.contains("hidden"));
  const i = visible.indexOf(openCard);
  showCard(visible[(i + dir + visible.length) % visible.length]);
};
document.getElementById("modalPrev").addEventListener("click", () => stepCard(-1));
document.getElementById("modalNext").addEventListener("click", () => stepCard(1));
modal.querySelectorAll("[data-close]").forEach(el => el.addEventListener("click", closeModal));
document.addEventListener("keydown", e => {
  if (e.key === "Escape") closeModal();
  if (modal.classList.contains("open") && (e.key === "ArrowLeft" || e.key === "ArrowRight")) stepCard(e.key === "ArrowLeft" ? -1 : 1);
});

// Interactive conceptual load-path diagram.
const diagramSteps = [
  {
    title: "Gravity load",
    text: "Floor loads act on the slab, transfer to supporting beams, then to columns and foundations before reaching the supporting soil.",
    note: "Actual load paths depend on the structural system, diaphragm behavior, continuity, and support conditions.",
    arrows: "M230 38V82M350 38V82M470 38V82",
    pulse: "370,95"
  },
  {
    title: "Beam action",
    text: "Beams collect slab reactions and transfer forces to columns or other supporting members. Bending, shear, deflection, and detailing must be checked.",
    note: "Beam design requires governing load combinations, span and support conditions, material properties, and applicable code provisions.",
    arrows: "M230 105V165M350 105V165M470 105V165",
    pulse: "370,180"
  },
  {
    title: "Column action",
    text: "Columns transmit accumulated axial force and moments from supported levels toward the foundations. Slenderness, stability, and connection behavior matter.",
    note: "Column design is not based on axial load alone; consider combined actions, effective length, second-order effects, and detailing.",
    arrows: "M140 195V335M370 195V335M570 195V335",
    pulse: "370,265"
  },
  {
    title: "Foundation",
    text: "Foundations distribute column and wall actions to the supporting ground. Bearing, settlement, sliding, overturning, and structural capacity may govern.",
    note: "Foundation selection requires site-specific geotechnical information and a coordinated structural and geotechnical assessment.",
    arrows: "M140 330V365M370 330V365M570 330V365",
    pulse: "370,350"
  }
];
const tabs = document.querySelectorAll(".diagram-tab");
tabs.forEach(tab => tab.addEventListener("click", () => {
  tabs.forEach(t => t.classList.remove("active"));
  tab.classList.add("active");
  const step = diagramSteps[Number(tab.dataset.step)];
  document.getElementById("diagramTitle").textContent = step.title;
  document.getElementById("diagramText").textContent = step.text;
  document.getElementById("diagramNote").textContent = step.note;
  document.getElementById("loadArrows").innerHTML = step.arrows.split("M").filter(Boolean).map(d => `<path d="M${d}" />`).join("");
  const [cx, cy] = step.pulse.split(",");
  document.getElementById("stressPulse").innerHTML = `<circle cx="${cx}" cy="${cy}" r="10"/>`;
}));

// Contact form: FormSubmit delivers inquiries to the portfolio owner's email.
const contactForm = document.getElementById("contactForm");
const formNote = document.getElementById("formNote");
const submitButton = contactForm.querySelector(".submit-button");
const submitButtonLabel = submitButton.querySelector("[data-submit-label]");
contactForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (contactForm.dataset.submitting === "true") {
    return;
  }
  contactForm.dataset.submitting = "true";
  contactForm.setAttribute("aria-busy", "true");
  submitButton.disabled = true;
  submitButtonLabel.textContent = "Sending…";
  formNote.textContent = "Sending your inquiry…";

  const submission = Object.fromEntries(new FormData(contactForm).entries());
  submission._subject = `JHR Portfolio inquiry — ${submission.interest}`;
  const controller = new AbortController();
  const slowNoticeId = window.setTimeout(() => {
    if (contactForm.dataset.submitting === "true") {
      formNote.textContent = "The email service is taking longer than usual. Please keep this page open.";
    }
  }, 15000);
  const timeoutId = window.setTimeout(() => controller.abort(), 60000);

  try {
    const response = await fetch(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      signal: controller.signal,
      body: JSON.stringify(submission)
    });
    const result = await response.json();
    if (!response.ok || (result.success !== true && result.success !== "true")) {
      const reason = typeof result.message === "string"
        ? result.message
        : "The email service could not accept your message.";
      formNote.textContent = `Your inquiry was not sent: ${reason} Please try again or email ${CONTACT_EMAIL} directly.`;
      return;
    }

    contactForm.reset();
    formNote.textContent = "Your inquiry was submitted for delivery to Jennifer. She can reply to the email address you provided.";
  } catch (error) {
    console.error("Contact form submission failed:", error);
    const reason = error && error.name === "AbortError"
      ? "The email service did not respond within one minute."
      : "The connection ended before delivery could be confirmed.";
    formNote.textContent = `We couldn't confirm delivery. ${reason} Your inquiry may still have been sent, so please avoid resubmitting immediately. If needed, email ${CONTACT_EMAIL} directly.`;
  } finally {
    window.clearTimeout(timeoutId);
    window.clearTimeout(slowNoticeId);
    contactForm.dataset.submitting = "false";
    contactForm.removeAttribute("aria-busy");
    submitButton.disabled = false;
    submitButtonLabel.textContent = "Send inquiry";
  }
});
// Move-In Realty listings from listings.js (regenerate with: python scraper/scrape_listings.py)
const propertyGrid = document.getElementById("propertyGrid");
const propertyMore = document.getElementById("propertyMore");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = u => (/^https:\/\//.test(u) ? esc(u) : "");
const propertySearch = document.getElementById("propertySearch");
const propertyCount = document.getElementById("propertyCount");
const propertyDeveloper = document.getElementById("propertyDeveloper");
let shownListings = 0;
let filteredListings = window.LISTINGS || [];
function showListings(count) {
  const batch = filteredListings.slice(shownListings, shownListings + count);
  propertyGrid.insertAdjacentHTML("beforeend", batch.map(p => `<article class="property-card reveal"><div class="property-image property-image-one">${p.image ? `<img src="${safeUrl(p.image)}" alt="${esc(p.name)}" loading="lazy">` : ""}<span class="listing-label">${esc(p.developer || "MOVE-IN REALTY")}</span></div><div class="property-details"><div class="property-type">MOVE-IN REALTY PROPERTY</div><h3>${esc(p.name)}</h3><p class="property-location">⌖ ${esc(p.location)}</p><p class="property-location">${esc(p.description)}</p><div class="property-bottom"><span>Price upon inquiry</span><a href="#contact" class="text-link">Inquire ↗</a></div></div></article>`).join(""));
  propertyGrid.querySelectorAll(".reveal:not(.visible)").forEach(el => revealObserver.observe(el));
  shownListings += batch.length;
  propertyMore.hidden = shownListings >= filteredListings.length;
}
function filterListings() {
  const words = propertySearch.value.toLowerCase().split(/\s+/).filter(Boolean);
  const developer = propertyDeveloper.value;
  filteredListings = window.LISTINGS.filter(p => {
    if (developer && p.developer !== developer) return false;
    const text = `${p.name} ${p.developer} ${p.location} ${p.description}`.toLowerCase();
    return words.every(w => text.includes(w));
  });
  propertyGrid.innerHTML = filteredListings.length ? "" : `<p class="property-location">No properties match these filters.</p>`;
  shownListings = 0;
  propertyCount.textContent = `${filteredListings.length} of ${window.LISTINGS.length} properties`;
  showListings(6);
}
if (window.LISTINGS?.length) {
  document.getElementById("propertyFilters").hidden = false;
  const developerCounts = {};
  window.LISTINGS.forEach(p => { if (p.developer) developerCounts[p.developer] = (developerCounts[p.developer] || 0) + 1; });
  Object.keys(developerCounts).sort((a, b) => a.localeCompare(b)).forEach(d => propertyDeveloper.add(new Option(`${d} (${developerCounts[d]})`, d)));
  propertySearch.addEventListener("input", filterListings);
  propertyDeveloper.addEventListener("change", filterListings);
  propertyMore.addEventListener("click", () => showListings(6));
  filterListings();
}

// Highlight the nav link for the section on screen.
const navLinks = [...mainNav.querySelectorAll('a[href^="#"]')];
const spy = new IntersectionObserver(entries => entries.forEach(entry => {
  if (!entry.isIntersecting) return;
  navLinks.forEach(a => a.toggleAttribute("aria-current", a.getAttribute("href") === `#${entry.target.id}`));
}), { rootMargin: "-45% 0px -50% 0px" });
navLinks.forEach(a => { const section = document.querySelector(a.getAttribute("href")); if (section) spy.observe(section); });

// Home loan estimator: standard amortization, M = P·r(1+r)^n / ((1+r)^n − 1).
const monthlyPayment = (principal, annualRate, years) => {
  const n = years * 12, r = annualRate / 100 / 12;
  return r ? principal * r * (1 + r) ** n / ((1 + r) ** n - 1) : principal / n;
};
console.assert(Math.abs(monthlyPayment(1000000, 12, 1) - 88848.79) < 0.01 && monthlyPayment(1200, 0, 1) === 100, "monthlyPayment self-check failed");
const peso = v => "₱ " + Math.round(v).toLocaleString("en-PH");
const loan = id => document.getElementById(id);
function updateLoan() {
  const price = Math.max(0, Number(loan("loanPrice").value) || 0);
  const down = price * Number(loan("loanDown").value) / 100;
  const rate = Math.max(0, Number(loan("loanRate").value) || 0);
  loan("loanDownOut").textContent = loan("loanDown").value + "%";
  loan("loanDownAmt").textContent = peso(down);
  loan("loanAmount").textContent = peso(price - down);
  loan("loanMonthly").textContent = price ? peso(monthlyPayment(price - down, rate, Number(loan("loanYears").value))) : "—";
}
["loanPrice", "loanDown", "loanRate", "loanYears"].forEach(id => loan(id).addEventListener("input", updateLoan));
updateLoan();
// An "Estimate" button on each featured home sends its price to the estimator.
document.querySelectorAll("#featuredListings .property-bottom").forEach(row => {
  const price = Number(row.firstElementChild.textContent.replace(/[^\d]/g, ""));
  if (!price) return;
  const button = document.createElement("button");
  button.className = "text-link estimate-link";
  button.textContent = "Estimate ↓";
  button.addEventListener("click", () => {
    loan("loanPrice").value = price;
    updateLoan();
    loan("loanCalc").scrollIntoView({ behavior: "smooth", block: "center" });
  });
  row.lastElementChild.before(button);
});
