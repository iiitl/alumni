// Runs inside the LinkedIn page (via Playwright's page.evaluate) and returns the
// profile as plain data: each list section becomes a tree of entries, and each
// entry is the visible text lines that belong to it. Parsing those lines into
// fields happens in Python (parse.py), so a markup change never needs a
// re-scrape: the stored snapshot can be parsed again.
//
// LinkedIn serves two profile layouts:
//  - "sdui" (current): cards with ids like com.linkedin.sdui.profile.card.ref<id>Topcard,
//    ...About, ...ExperienceTopLevelSection, ...EducationTopLevelSection, ...Skills.
//    Entries are the outermost [componentkey] blocks in a card, roles held at one
//    company are <li> items inside an entry, and text sits in <p> tags.
//  - "legacy": <section> cards anchored by <div id="experience">, entries are
//    top-level <li>, and text sits in span[aria-hidden="true"].
({ mode }) => {
  const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
  const main = document.querySelector("main") || document.body;
  const SDUI_PREFIX = "com.linkedin.sdui.profile.card";
  const sdui = !!document.querySelector(`[id^="${SDUI_PREFIX}"]`);
  const layout = sdui ? "sdui" : "legacy";

  const dedupe = (lines) => lines.filter((line, i) => line && line !== "·" && line !== lines[i - 1]);
  const innerLines = (el) => dedupe((el ? el.innerText || "" : "").split("\n").map(clean));

  // ---- legacy layout -------------------------------------------------------

  const parentItem = (el) => (el.parentElement ? el.parentElement.closest("li") : null);
  const visibleSpans = (root) =>
    Array.from(root.querySelectorAll('span[aria-hidden="true"]')).filter(
      (span) => !(span.parentElement && span.parentElement.closest('span[aria-hidden="true"]')),
    );

  function legacyLines(li) {
    let lines = visibleSpans(li)
      .filter((span) => span.closest("li") === li)
      .map((span) => clean(span.innerText || span.textContent));
    if (lines.length === 0) {
      const clone = li.cloneNode(true);
      clone.querySelectorAll("li").forEach((nested) => nested.remove());
      clone.querySelectorAll(".visually-hidden").forEach((hidden) => hidden.remove());
      lines = (clone.textContent || "").split(/\n+/).map(clean);
    }
    return dedupe(lines);
  }

  function legacyEntry(li, depth) {
    const children = depth >= 3
      ? []
      : Array.from(li.querySelectorAll("li")).filter((child) => parentItem(child) === li);
    return { lines: legacyLines(li), children: children.map((child) => legacyEntry(child, depth + 1)) };
  }

  function legacyEntries(root) {
    if (!root) return [];
    return Array.from(root.querySelectorAll("li"))
      .filter((li) => {
        const parent = parentItem(li);
        return !parent || !root.contains(parent);
      })
      .map((li) => legacyEntry(li, 0));
  }

  // ---- sdui layout ---------------------------------------------------------

  // Text lines of `root` that sit directly in it: not inside one of its <li> items.
  function sduiLines(root, owner) {
    return dedupe(Array.from(root.querySelectorAll("p"))
      .filter((p) => {
        // Skip "Problem Solving, Teamwork and +7 skills" style links to skill overlays.
        if (p.closest('a[href*="/overlay/"]')) return false;
        const li = p.closest("li");
        return owner ? li === owner : !li || !root.contains(li);
      })
      .map((p) => clean(p.innerText || p.textContent)));
  }

  function sduiEntries(card) {
    if (!card) return [];
    // Wrappers that hold the card heading are not entries; of the rest, keep the outermost.
    const candidates = Array.from(card.querySelectorAll("[componentkey]")).filter(
      (el) => !el.matches("h1, h2, h3") && !el.querySelector("h1, h2") && clean(el.innerText),
    );
    const blocks = candidates.filter((el) => !candidates.some((other) => other !== el && other.contains(el)));
    return blocks.map((block) => ({
      lines: sduiLines(block, null),
      children: Array.from(block.querySelectorAll("li"))
        .filter((li) => !(li.parentElement && li.parentElement.closest("li") && block.contains(li.parentElement.closest("li"))))
        .map((li) => ({ lines: sduiLines(li, li), children: [] })),
    }));
  }

  // Skills are a plain list: the name is the first text in each item, before the
  // "endorsed by / used at" details.
  function sduiSkills(card) {
    if (!card) return [];
    return dedupe(Array.from(card.querySelectorAll("span, p"))
      .filter((el) => el.children.length === 0 && !el.closest('[role="listitem"], a, button, h1, h2, h3'))
      .map((el) => clean(el.innerText || el.textContent))
      .filter((text) => text && !/^show all/i.test(text)))
      .map((text) => ({ lines: [text], children: [] }));
  }

  function sduiCard(...suffixes) {
    const cards = Array.from(document.querySelectorAll(`[id^="${SDUI_PREFIX}"]`));
    for (const suffix of suffixes) {
      const card = cards.find((el) => el.id.endsWith(suffix));
      if (card) return card;
    }
    return null;
  }

  // ---- shared --------------------------------------------------------------

  function legacySection(id) {
    const anchor = main.querySelector(`[id="${id}"]`);
    return anchor ? anchor.closest("section") : null;
  }

  function showAllHref(card, id) {
    if (!card) return null;
    const link = card.querySelector(`a[href*="/details/${id}"]`);
    return link ? link.href : null;
  }

  const mainText = (main.innerText || "").slice(0, 40000);

  // The person's own photo, from the top card: every other photo on the page is
  // someone else's. Without a photo LinkedIn shows a placeholder, which this skips.
  // Picks the largest size offered up to 400px, plenty for the site's cards.
  function profilePhoto(root) {
    const img = root
      ? root.querySelector('a[aria-label="Profile photo"] img, img[src*="profile-displayphoto"], img[srcset*="profile-displayphoto"]')
      : null;
    if (!img) return null;
    const sizes = [];
    const add = (url, width) => {
      if (!url || !/profile-displayphoto/.test(url)) return;
      const named = Number((url.match(/_(\d+)_\d+\//) || [])[1]) || 0;
      sizes.push({ url: new URL(url, location.href).href, size: width || named });
    };
    add(img.getAttribute("src"), 0);
    (img.getAttribute("srcset") || "").split(",").forEach((part) => {
      const [url, width] = part.trim().split(/\s+/);
      add(url, parseInt(width, 10) || 0);
    });
    if (!sizes.length) return null;
    sizes.sort((a, b) => b.size - a.size);
    return (sizes.find((s) => s.size <= 400) || sizes[sizes.length - 1]).url;
  }

  if (mode === "details") {
    let entries;
    if (sdui) {
      // The list is one card (…EducationDetailsSection, …ExperienceDetailsSection).
      // Searching all of <main> would pick up the "More profiles for you" panel
      // and the footer. No card, no entries: the profile page's list is kept.
      const card = document.querySelector(`[id^="${SDUI_PREFIX}"][id$="DetailsSection"]`);
      entries = sduiEntries(card);
    } else {
      const section = Array.from(main.querySelectorAll("section")).find((s) => s.querySelector("li"));
      entries = legacyEntries(section || main);
    }
    return {
      url: location.href,
      layout,
      entries: entries.filter((e) => e.lines.length || e.children.length),
      mainText: mainText.slice(0, 20000),
    };
  }

  // Top card: name, headline, location.
  const topCard = sdui ? sduiCard("Topcard") : null;
  const nameEl = topCard ? topCard.querySelector("h1, h2") : main.querySelector("h1");
  const top = topCard || (nameEl ? nameEl.closest("section") || nameEl.parentElement : null);
  const pick = (selector) => {
    const el = top ? top.querySelector(selector) : null;
    return el ? clean(el.innerText) : null;
  };

  // About: the card's text without its heading and "see more" toggles.
  const aboutCard = sdui ? sduiCard("About") : legacySection("about");
  let about = null;
  if (aboutCard) {
    const lines = sdui
      ? innerLines(aboutCard)
      : visibleSpans(aboutCard).map((span) => (span.innerText || span.textContent || "").trim());
    const kept = lines.filter((line) => line && line !== "About" && !/^(…\s*)?(see more|more)$/i.test(line));
    about = kept.length ? kept.join("\n") : null;
  }

  const cards = sdui
    ? {
        experience: sduiCard("ExperienceTopLevelSection"),
        education: sduiCard("EducationTopLevelSection"),
        skills: sduiCard("SkillsTopLevelSection", "Skills"),
      }
    : {
        experience: legacySection("experience"),
        education: legacySection("education"),
        skills: legacySection("skills"),
      };

  const sections = {};
  for (const [id, card] of Object.entries(cards)) {
    let entries = [];
    if (card) {
      entries = sdui ? (id === "skills" ? sduiSkills(card) : sduiEntries(card)) : legacyEntries(card);
    }
    sections[id] = {
      found: !!card,
      entries: entries.filter((e) => e.lines.length || e.children.length),
      showAllHref: showAllHref(card, id),
    };
  }

  return {
    url: location.href,
    layout,
    topCard: {
      name: nameEl ? clean(nameEl.innerText) : null,
      headline: sdui ? null : pick(".text-body-medium.break-words"),
      location: sdui ? null : pick(".text-body-small.inline.t-black--light.break-words"),
      lines: top ? innerLines(top).slice(0, 40) : [],
    },
    photoUrl: profilePhoto(top),
    about,
    sections,
    mainText,
  };
}
