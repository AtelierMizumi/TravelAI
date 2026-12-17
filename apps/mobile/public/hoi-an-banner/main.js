/**
 * ============================================================================
 * HỘI AN — SCROLL-DRIVEN TRAVEL JOURNEY HERO BANNER
 * Stack: Plain HTML + CSS + Vanilla JS · GSAP 3 + ScrollTrigger + Flip
 * Architecture: Portable state/config + timeline factories ready for React/Next.js
 * ============================================================================
 */

/* ============================================================================
   1. CONFIG & SPOTS DATA (Edit image names or add new travel stops here)
   ============================================================================ */
const BANNER_CONFIG = {
  imageFolder: "./HoiAn/",
  backgroundImg: "mainHoiAn.jpg",
  backgroundImgSm: "mainHoiAn-sm.jpg",
  heroTitle: "HOI AN",
  kenBurnsDurationSec: 20,
  scrollPerSpotVh: 100, // end: "+=" + (spots.length * 100) + "%"
  spots: [
    {
      id: "chuaCau",
      eyebrow: "STAGE 01 OF 03 · TIMELESS LANTERN PORT",
      tagline:
        "Where four centuries of river trade, golden shophouses, and silk lanterns meet along the Hoài River.",
      place: "Japanese Covered Bridge",
      placeSubtitle: "Chùa Cầu · 17th-Century Heritage Symbol",
      placeImg: "chuaCau.jpg",
      placeImgSm: "chuaCau-sm.jpg",
      placeAlt: "Japanese Covered Bridge spanning a quiet canal in Hoi An Ancient Town",
      desc:
        "Built in the early 1600s by Japanese merchants to link their quarter with the Chinese neighborhood across the stream, this roofed timber bridge shelters a small temple dedicated to Bắc Đế Trấn Vũ, guardian of sailors and waterways.",
      info: {
        notesHeading: "History & Architecture Notes",
        notes:
          "Look closely at the weathered wooden carvings guarding either entrance—a pair of dogs at one end and monkeys at the other, marking the zodiac years construction began and finished.",
        hours: "Daily · 07:00 – 21:00",
        price: "Old Town Heritage Ticket (~120,000 VND)",
        address: "186 Trần Phú, Phường Minh An, Hội An",
        mapUrl: "https://www.google.com/maps/search/?api=1&query=Japanese+Covered+Bridge+Hoi+An",
      },
      dish: "Cao Lầu Hội An",
      dishSubtitle: "Smoky Ash-cured Noodles & Char Siu Pork",
      dishImg: "caoLau.jpg",
      dishImgSm: "caoLau-sm.jpg",
      dishAlt: "Bowl of Hoi An Cao Lau noodles topped with sliced pork, herbs, and crispy crackers",
      dishDesc:
        "Hội An’s most storied bowl pairs chewy golden rice noodles—traditionally kneaded with water from the ancient Bá Lễ well andcham-island wood ash—with five-spice char siu pork, crispy rice squares, and fragrant Trà Quế greens.",
      dishInfo: {
        notesHeading: "Flavor & Culinary Notes",
        notes:
          "Unlike broth-heavy pho, Cao Lầu uses just a few spoonfuls of concentrated savory pork jus at the bottom of the bowl. Toss thoroughly before your first bite.",
        hours: "Best enjoyed · 07:30 – 20:30",
        price: "35,000 – 55,000 VND / bowl",
        address: "Hội An Central Market & Trần Phú Street",
        mapUrl: "https://www.google.com/maps/search/?api=1&query=Cao+Lau+Hoi+An",
      },
    },
    {
      id: "phucKien",
      eyebrow: "STAGE 02 OF 03 · MERCHANT GUILD HERITAGE",
      tagline:
        "Step through glazed dragon gates into incense-filled courtyards built by seafaring Fujian traders.",
      place: "Phuc Kien Assembly Hall",
      placeSubtitle: "Hội Quán Phúc Kiến · Ornate 1697 Sanctuary",
      placeImg: "phucKien.jpg",
      placeImgSm: "phucKien-sm.jpg",
      placeAlt: "Ornate pink triple-arched gate and green dragon tile roof of Phuc Kien Assembly Hall",
      desc:
        "Founded in 1697 by traders from Fujian province, the grandest assembly hall in Hội An dazzles with its rose-pink triple gate, emerald glazed roof dragons, mosaic fountains, and main altar honoring Thiên Hậu, goddess of the sea.",
      info: {
        notesHeading: "History & Architecture Notes",
        notes:
          "Giant conical incense coils hang overhead in the inner courtyard, burning slowly for weeks as travelers and local families pin red wish cards beneath them.",
        hours: "Daily · 07:00 – 17:30",
        price: "Included in Old Town Heritage Ticket",
        address: "46 Trần Phú, Cẩm Châu, Hội An",
        mapUrl: "https://www.google.com/maps/search/?api=1&query=Phuc+Kien+Assembly+Hall+Hoi+An",
      },
      dish: "Hoi An Chicken Rice",
      dishSubtitle: "Cơm Gà Phố Hội · Fragrant Turmeric Poached Chicken",
      dishImg: "monAn.jpg",
      dishImgSm: "monAn-sm.jpg",
      dishAlt: "Plate of golden turmeric Hoi An chicken rice with herbs and pickled papaya",
      dishDesc:
        "Plump free-range chicken is gently poached with ginger and pandan, then shredded over golden turmeric-infused rice cooked in the rich poaching broth and crowned with Vietnamese coriander, green papaya slaw, and chili-garlic jam.",
      dishInfo: {
        notesHeading: "Flavor & Culinary Notes",
        notes:
          "Each grain of rice stays plump yet separate, toasted lightly with shallots before simmering in golden chicken stock—served with a small bowl of peppery broth on the side.",
        hours: "Lunch & Dinner · 10:30 – 21:30",
        price: "45,000 – 65,000 VND / plate",
        address: "22 Phan Chu Trinh, Phường Minh An, Hội An",
        mapUrl: "https://www.google.com/maps/search/?api=1&query=Com+Ga+Ba+Buoi+Hoi+An",
      },
    },
    {
      id: "hoaiRiver",
      eyebrow: "STAGE 03 OF 03 · EVENING BY LANTERN WATER",
      tagline:
        "As dusk settles, wooden sampans glide through ribbons of candlelight reflected across the Hoài River.",
      place: "Hoài River Lantern Night",
      placeSubtitle: "Đêm Sông Hoài · Wooden Sampans & Paper Lotuses",
      placeImg: "hoiAnLanterns.jpg",
      placeImgSm: "hoiAnLanterns-sm.jpg",
      placeAlt: "Glowing lanterns and boats reflected across the Hoai River at night in Hoi An",
      desc:
        "Every evening after sunset, electric streetlights dim along the riverfront and hundreds of silk lanterns illuminate yellow colonial balconies while wooden rowboats carry glowing paper lotus candles across the calm water.",
      info: {
        notesHeading: "Evening Experience Notes",
        notes:
          "On the 14th night of each lunar month, the entire Ancient Town celebrates the Full Moon Lantern Festival with traditional folk singing (Bài Chòi) along the riverbank.",
        hours: "Sunset & Nightly · 17:45 – 22:00",
        price: "Sampan boat for 1–3 guests (~150,000 VND)",
        address: "Bạch Đằng Quay, Hoài River, Hội An",
        mapUrl: "https://www.google.com/maps/search/?api=1&query=Hoai+River+Hoi+An",
      },
      dish: "Crispy Hội An Bánh Mì",
      dishSubtitle: "Bánh Mì Phố Cổ · Charcoal-Toasted Artisan Baguette",
      dishImg: "banhMi.jpg",
      dishImgSm: "banhMi-sm.jpg",
      dishAlt: "Crispy Hoi An Banh Mi baguette filled with grilled pork, pate, herbs, and pickled vegetables",
      dishDesc:
        "Tapered crusty baguettes warmed over glowing charcoal embers are layered with rich house-made pâté, chargrilled lemongrass pork, pickled carrot-papaya ribbons, fresh garden herbs, and a secret warm savory herb gravy.",
      dishInfo: {
        notesHeading: "Flavor & Culinary Notes",
        notes:
          "The signature diamond-tipped Hội An loaf shatters with a delicate crackle while staying airy inside—ideal to carry along an evening stroll beside the lantern market.",
        hours: "Daily · 06:30 – 21:30",
        price: "25,000 – 40,000 VND / loaf",
        address: "2B Phan Chu Trinh, Cẩm Sơn, Hội An",
        mapUrl: "https://www.google.com/maps/search/?api=1&query=Banh+Mi+Phuong+Hoi+An",
      },
    },
  ],
};

/* ============================================================================
   2. HELPERS & PORTABLE STATE
   ============================================================================ */
function assetPath(fileName) {
  return `${BANNER_CONFIG.imageFolder}${fileName}`;
}

function buildSrcSet(smFile, lgFile, smW, lgW) {
  return `${assetPath(smFile)} ${smW}w, ${assetPath(lgFile)} ${lgW}w`;
}

/**
 * Splits an element's text into word & character spans for GPU-accelerated reveals
 * while preserving screen-reader accessibility via aria-label on the parent.
 */
function splitTextIntoChars(element, text) {
  const clean = (text || "").normalize("NFC");
  element.setAttribute("aria-label", clean);
  element.innerHTML = "";

  const words = clean.split(/(\s+)/);
  const charNodes = [];

  words.forEach((token) => {
    if (/^\s+$/.test(token)) {
      element.appendChild(document.createTextNode(" "));
      return;
    }
    const wordSpan = document.createElement("span");
    wordSpan.className = "split-word";
    wordSpan.setAttribute("aria-hidden", "true");

    Array.from(token).forEach((ch) => {
      const charSpan = document.createElement("span");
      charSpan.className = "split-char";
      charSpan.textContent = ch;
      wordSpan.appendChild(charSpan);
      charNodes.push(charSpan);
    });

    element.appendChild(wordSpan);
  });

  return charNodes;
}

/**
 * Preloads all hero images before dismissing the preloader.
 */
function preloadHeroAssets(onProgress) {
  const urls = new Set([
    assetPath(BANNER_CONFIG.backgroundImg),
    assetPath(BANNER_CONFIG.backgroundImgSm),
  ]);

  BANNER_CONFIG.spots.forEach((spot) => {
    urls.add(assetPath(spot.placeImg));
    urls.add(assetPath(spot.placeImgSm));
    urls.add(assetPath(spot.dishImg));
    urls.add(assetPath(spot.dishImgSm));
  });

  const list = Array.from(urls);
  let loaded = 0;

  return Promise.all(
    list.map(
      (src) =>
        new Promise((resolve) => {
          const img = new Image();
          const done = () => {
            loaded += 1;
            onProgress(Math.round((loaded / list.length) * 100));
            resolve();
          };
          img.onload = done;
          img.onerror = done;
          img.src = src;
        }),
    ),
  );
}

/* ============================================================================
   3. MAIN INITIALIZER (Structured cleanly so it ports directly to React useGSAP)
   ============================================================================ */
function initHoiAnJourneyBanner() {
  const hasGSAP = typeof window.gsap !== "undefined";
  const hasScrollTrigger = typeof window.ScrollTrigger !== "undefined";
  const hasFlip = typeof window.Flip !== "undefined";

  if (hasGSAP && hasScrollTrigger && hasFlip) {
    gsap.registerPlugin(ScrollTrigger, Flip);
  }

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // DOM References
  const dom = {
    preloader: document.getElementById("preloader"),
    preloaderFill: document.getElementById("preloaderFill"),
    preloaderPct: document.getElementById("preloaderPct"),

    heroBanner: document.getElementById("heroBanner"),
    heroBgParallax: document.getElementById("heroBgParallax"),
    heroBgKenBurns: document.getElementById("heroBgKenBurns"),
    heroBgImg: document.getElementById("heroBgImg"),
    parallaxClouds: document.getElementById("parallaxClouds"),
    parallaxLanterns: document.getElementById("parallaxLanterns"),
    parallaxPalms: document.getElementById("parallaxPalms"),
    stageFlash: document.getElementById("stageFlash"),
    lanternStreak: document.getElementById("lanternStreak"),

    heroMainTitle: document.getElementById("heroMainTitle"),
    stageEyebrow: document.getElementById("stageEyebrow"),
    stageTitle: document.getElementById("stageTitle"),
    stageTagline: document.getElementById("stageTagline"),

    landmarkMover: document.getElementById("landmarkMover"),
    landmarkSlot: document.getElementById("landmarkSlot"),
    landmarkCard: document.getElementById("landmarkCard"),
    landmarkImg: document.getElementById("landmarkImg"),
    landmarkKicker: document.getElementById("landmarkKicker"),
    landmarkCaption: document.getElementById("landmarkCaption"),

    dishMover: document.getElementById("dishMover"),
    dishSlot: document.getElementById("dishSlot"),
    dishCard: document.getElementById("dishCard"),
    dishImg: document.getElementById("dishImg"),
    dishKicker: document.getElementById("dishKicker"),
    dishCaption: document.getElementById("dishCaption"),

    progressCounter: document.getElementById("progressCounter"),
    progressRail: document.getElementById("progressRail"),
    progressFill: document.getElementById("progressFill"),
    progressVessel: document.getElementById("progressVessel"),
    progressDots: document.getElementById("progressDots"),

    detailModal: document.getElementById("detailModal"),
    detailBackdrop: document.getElementById("detailBackdrop"),
    detailCloseBtn: document.getElementById("detailCloseBtn"),
    detailMediaTarget: document.getElementById("detailMediaTarget"),
    detailInfoPanel: document.getElementById("detailInfoPanel"),
    detailCategoryTag: document.getElementById("detailCategoryTag"),
    detailTitle: document.getElementById("detailTitle"),
    detailSubtitle: document.getElementById("detailSubtitle"),
    detailDesc: document.getElementById("detailDesc"),
    detailNotesHeading: document.getElementById("detailNotesHeading"),
    detailNotesCopy: document.getElementById("detailNotesCopy"),
    detailHoursValue: document.getElementById("detailHoursValue"),
    detailPriceValue: document.getElementById("detailPriceValue"),
    detailAddressValue: document.getElementById("detailAddressValue"),
    detailMapLink: document.getElementById("detailMapLink"),

    mainSiteIntro: document.getElementById("mainSiteIntro"),
  };

  const state = {
    currentIndex: 0,
    modalOpen: false,
    activeCard: null,
    activeOriginSlot: null,
    lastFocusedElement: null,
    heroScrollTrigger: null,
    isFlipping: false,
  };

  const spots = BANNER_CONFIG.spots;
  const totalSpots = spots.length;

  // Initialize background from config
  dom.heroBgImg.src = assetPath(BANNER_CONFIG.backgroundImg);
  dom.heroBgImg.srcset = buildSrcSet(
    BANNER_CONFIG.backgroundImgSm,
    BANNER_CONFIG.backgroundImg,
    960,
    1920,
  );

  // Build accessible progress dots
  const dotButtons = spots.map((spot, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "journey-dot";
    btn.dataset.spotIndex = String(index);
    btn.setAttribute("aria-label", `Jump to stage ${index + 1}: ${spot.place}`);
    if (index === 0) btn.setAttribute("aria-current", "step");

    const core = document.createElement("span");
    core.className = "journey-dot__core";
    btn.appendChild(core);

    btn.addEventListener("click", () => scrollToSpot(index));
    dom.progressDots.appendChild(btn);
    return btn;
  });

  /**
   * Renders a spot's data into the Polaroid cards & center stage text.
   */
  function applySpotContent(index, animateText) {
    const spot = spots[index];
    if (!spot) return;
    state.currentIndex = index;

    const stepNum = String(index + 1).padStart(2, "0");
    const totalNum = String(totalSpots).padStart(2, "0");

    dom.stageEyebrow.textContent = spot.eyebrow;
    dom.stageTagline.textContent = spot.tagline;

    // Landmark frame content
    dom.landmarkImg.src = assetPath(spot.placeImg);
    dom.landmarkImg.srcset = buildSrcSet(spot.placeImgSm, spot.placeImg, 540, 1000);
    dom.landmarkImg.alt = spot.placeAlt;
    dom.landmarkKicker.textContent = `STOP ${stepNum} · HERITAGE`;
    dom.landmarkCaption.textContent = spot.place;
    dom.landmarkCard.setAttribute("aria-label", `Inspect landmark details: ${spot.place}`);

    // Dish frame content
    dom.dishImg.src = assetPath(spot.dishImg);
    dom.dishImg.srcset = buildSrcSet(spot.dishImgSm, spot.dishImg, 480, 900);
    dom.dishImg.alt = spot.dishAlt;
    dom.dishKicker.textContent = `STOP ${stepNum} · SIGNATURE DISH`;
    dom.dishCaption.textContent = spot.dish;
    dom.dishCard.setAttribute("aria-label", `Inspect signature dish details: ${spot.dish}`);

    // Progress counter & aria-current
    dom.progressCounter.textContent = `${stepNum} / ${totalNum}`;
    dotButtons.forEach((btn, idx) => {
      if (idx === index) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
    });

    // Split-text / mask reveal on stage landmark title
    const stageChars = splitTextIntoChars(dom.stageTitle, spot.place);
    if (animateText && hasGSAP && !prefersReducedMotion) {
      gsap.fromTo(
        stageChars,
        { yPercent: 110, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.52,
          stagger: 0.016,
          ease: "power3.out",
          overwrite: "auto",
        },
      );
      gsap.fromTo(
        [dom.stageEyebrow, dom.stageTagline],
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.06, ease: "power2.out", overwrite: "auto" },
      );
    }
  }

  /**
   * Updates the progress bar fill & gliding wooden lantern boat icon.
   */
  function updateProgressIndicator(progress) {
    const clamped = Math.max(0, Math.min(1, progress));
    const isDesktopVertical = window.innerWidth >= 1024;
    const railRect = dom.progressRail.getBoundingClientRect();

    if (isDesktopVertical) {
      const travelPx = Math.max(0, railRect.height - 20);
      dom.progressFill.style.transform = `scaleY(${clamped.toFixed(4)})`;
      dom.progressVessel.style.transform = `translate3d(-50%, ${(clamped * travelPx - 8).toFixed(1)}px, 0)`;
    } else {
      const travelPx = Math.max(0, railRect.width - 16);
      dom.progressFill.style.transform = `scaleX(${clamped.toFixed(4)})`;
      dom.progressVessel.style.transform = `translate3d(${(clamped * travelPx - 11).toFixed(1)}px, -62%, 0)`;
    }
  }

  /* ==========================================================================
     TIMELINE 1: Opening Intro + 20s Ken Burns Background Loop
     ========================================================================== */
  function playOpeningAnimations() {
    const titleChars = splitTextIntoChars(dom.heroMainTitle, BANNER_CONFIG.heroTitle);
    applySpotContent(0, false);

    if (!hasGSAP || prefersReducedMotion) return;

    // Subtle 20s continuous Ken Burns loop on background
    gsap.fromTo(
      dom.heroBgKenBurns,
      { scale: 1 },
      {
        scale: 1.08,
        duration: BANNER_CONFIG.kenBurnsDurationSec,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
      },
    );

    // Gentle ambient drift on floating silk lanterns
    gsap.utils.toArray(".floating-lantern").forEach((lantern, idx) => {
      gsap.to(lantern, {
        y: -18 - (idx % 3) * 10,
        x: idx % 2 === 0 ? 10 : -10,
        duration: 3.4 + idx * 0.55,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
      });
    });

    // Character-by-character entrance for "HOI AN" + Polaroid entrance
    const introTl = gsap.timeline({ defaults: { ease: "power3.out" } });
    introTl
      .fromTo(
        titleChars,
        { yPercent: 115, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.065 },
      )
      .fromTo(
        dom.stageTitle,
        { yPercent: 100, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.65 },
        "-=0.45",
      )
      .fromTo(
        dom.landmarkCard,
        { xPercent: -35, opacity: 0 },
        { xPercent: 0, opacity: 1, duration: 0.85, clearProps: "transform,opacity" },
        "-=0.55",
      )
      .fromTo(
        dom.dishCard,
        { xPercent: 35, opacity: 0 },
        { xPercent: 0, opacity: 1, duration: 0.85, clearProps: "transform,opacity" },
        "-=0.7",
      );
  }

  /* ==========================================================================
     TIMELINE 2: Pinned ScrollTrigger Travel Journey (heroTimeline + stageTransition)
     ========================================================================== */
  function createHeroScrollTimeline() {
    if (!hasGSAP || !hasScrollTrigger) return;

    const isMobile = window.innerWidth < 768;
    const baseLandmarkRot = isMobile ? -3.5 : -4;
    const baseDishRot = 4;

    gsap.set(dom.landmarkMover, { xPercent: 0, rotation: baseLandmarkRot, opacity: 1, filter: "blur(0px)" });
    gsap.set(dom.dishMover, { xPercent: 0, rotation: baseDishRot, opacity: 1, filter: "blur(0px)" });
    gsap.set(dom.heroBgParallax, { scale: 1.1, xPercent: 0, yPercent: 0 });

    const heroTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: dom.heroBanner,
        start: "top top",
        end: () => `+=${totalSpots * BANNER_CONFIG.scrollPerSpotVh}%`,
        pin: true,
        scrub: 1,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        snap:
          totalSpots > 1
            ? {
                snapTo: 1 / (totalSpots - 1),
                directional: false,
                duration: { min: 0.25, max: 0.6 },
                delay: 0.12,
                ease: "power2.inOut",
              }
            : false,
        onUpdate(self) {
          updateProgressIndicator(self.progress);

          // Deterministically sync active spot across forward & backward scrubbing
          const targetIdx = Math.min(
            totalSpots - 1,
            Math.max(0, Math.round(self.progress * (totalSpots - 1))),
          );
          if (targetIdx !== state.currentIndex && !state.modalOpen) {
            applySpotContent(targetIdx, true);
          }
        },
      },
    });

    state.heroScrollTrigger = heroTimeline.scrollTrigger;

    // Build stage-to-stage travel segments
    const transitionsCount = totalSpots - 1;
    for (let i = 0; i < transitionsCount; i += 1) {
      const segLabel = `stage_${i}_to_${i + 1}`;
      heroTimeline.addLabel(segLabel);

      // Hold / dwell window so viewer absorbs current landmark & dish
      heroTimeline.to({}, { duration: 0.35 });

      if (prefersReducedMotion) {
        // Reduced-motion fallback: clean cross-fade without parallax or zoom
        heroTimeline
          .to([dom.landmarkMover, dom.dishMover], { opacity: 0, duration: 0.25, ease: "none" })
          .to([dom.landmarkMover, dom.dishMover], { opacity: 1, duration: 0.25, ease: "none" });
      } else {
        const midLabel = `swap_${i}`;

        // a) Old landmark slides out LEFT + fades + motion blur; old dish slides out RIGHT
        heroTimeline
          .to(
            dom.landmarkMover,
            {
              xPercent: -130,
              rotation: -12,
              opacity: 0,
              filter: "blur(6px)",
              duration: 0.42,
              ease: "power2.in",
            },
            `>${0}`,
          )
          .to(
            dom.dishMover,
            {
              xPercent: 130,
              rotation: 12,
              opacity: 0,
              filter: "blur(6px)",
              duration: 0.42,
              ease: "power2.in",
            },
            "<",
          )
          // b & c) Background zoom-through (1.1 -> 1.25) + 3-layer depth parallax
          .to(
            dom.heroBgParallax,
            {
              scale: 1.1 + ((i + 1) / transitionsCount) * 0.15,
              xPercent: i % 2 === 0 ? -2.8 : 2.4,
              yPercent: -1.8 * (i + 1),
              duration: 0.95,
              ease: "power1.inOut",
            },
            "<",
          )
          .to(
            dom.parallaxClouds,
            {
              xPercent: (i + 1) * -9,
              yPercent: (i + 1) * -4,
              duration: 0.95,
              ease: "none",
            },
            "<",
          )
          .to(
            dom.parallaxLanterns,
            {
              yPercent: (i + 1) * -18,
              xPercent: i % 2 === 0 ? 6 : -6,
              duration: 0.95,
              ease: "none",
            },
            "<",
          )
          .to(
            dom.parallaxPalms,
            {
              scale: 1 + (i + 1) * 0.08,
              yPercent: (i + 1) * -10,
              duration: 0.95,
              ease: "none",
            },
            "<",
          )
          // d) Warm lantern flash & sweeping light streak (~0.6s window)
          .fromTo(
            dom.stageFlash,
            { opacity: 0 },
            {
              opacity: 0.9,
              duration: 0.28,
              yoyo: true,
              repeat: 1,
              ease: "sine.inOut",
              immediateRender: false,
            },
            "-=0.68",
          )
          .fromTo(
            dom.lanternStreak,
            { xPercent: -70, opacity: 0 },
            {
              xPercent: 190,
              opacity: 1,
              duration: 0.58,
              ease: "power2.inOut",
              immediateRender: false,
            },
            "<",
          )
          .addLabel(midLabel, "-=0.30")
          // e) NEW landmark flies in from LEFT (-12deg -> -4deg); NEW dish from RIGHT with bounce
          .fromTo(
            dom.landmarkMover,
            { xPercent: -120, rotation: -12, opacity: 0, filter: "blur(5px)" },
            {
              xPercent: 0,
              rotation: baseLandmarkRot,
              opacity: 1,
              filter: "blur(0px)",
              duration: 0.52,
              ease: "back.out(1.35)",
              immediateRender: false,
            },
            midLabel,
          )
          .fromTo(
            dom.dishMover,
            { xPercent: 120, rotation: 12, opacity: 0, filter: "blur(5px)" },
            {
              xPercent: 0,
              rotation: baseDishRot,
              opacity: 1,
              filter: "blur(0px)",
              duration: 0.52,
              ease: "back.out(1.35)",
              immediateRender: false,
            },
            midLabel,
          );
      }

      // Final settle dwell at destination
      heroTimeline.to({}, { duration: 0.32 });
    }

    // Smooth fade-in on <main> content once user scrolls past unpinned hero
    gsap.fromTo(
      ".main-site__eyebrow, .main-site__heading, .main-site__lead, .story-card",
      { y: prefersReducedMotion ? 0 : 32, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.75,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: dom.mainSiteIntro,
          start: "top 82%",
          toggleActions: "play none none reverse",
        },
      },
    );
  }

  /**
   * Smoothly scrolls the window to bring a specific spot index into view.
   */
  function scrollToSpot(targetIndex) {
    const clampedIndex = Math.max(0, Math.min(totalSpots - 1, targetIndex));
    if (!state.heroScrollTrigger) {
      applySpotContent(clampedIndex, true);
      return;
    }
    const st = state.heroScrollTrigger;
    const ratio = totalSpots > 1 ? clampedIndex / (totalSpots - 1) : 0;
    const targetY = st.start + (st.end - st.start) * ratio;

    window.scrollTo({
      top: targetY,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  /* ==========================================================================
     TIMELINE 3: Shared-Element GSAP Flip Detail View (flipOpen / flipClose)
     ========================================================================== */
  function populateModalDetails(kind) {
    const spot = spots[state.currentIndex];
    const isLandmark = kind === "landmark";

    dom.detailCategoryTag.textContent = isLandmark ? "HISTORIC LANDMARK" : "SIGNATURE LOCAL DISH";
    dom.detailTitle.textContent = isLandmark ? spot.place : spot.dish;
    dom.detailSubtitle.textContent = isLandmark ? spot.placeSubtitle : spot.dishSubtitle;
    dom.detailDesc.textContent = isLandmark ? spot.desc : spot.dishDesc;

    const meta = isLandmark ? spot.info : spot.dishInfo;
    dom.detailNotesHeading.textContent = meta.notesHeading;
    dom.detailNotesCopy.textContent = meta.notes;
    dom.detailHoursValue.textContent = meta.hours;
    dom.detailPriceValue.textContent = meta.price;
    dom.detailAddressValue.textContent = meta.address;
    dom.detailMapLink.href = meta.mapUrl;
  }

  function flipOpen(kind) {
    if (state.modalOpen || state.isFlipping) return;
    const isLandmark = kind === "landmark";
    const card = isLandmark ? dom.landmarkCard : dom.dishCard;
    const originSlot = isLandmark ? dom.landmarkSlot : dom.dishSlot;

    state.modalOpen = true;
    state.isFlipping = true;
    state.activeCard = card;
    state.activeOriginSlot = originSlot;
    state.lastFocusedElement = document.activeElement;

    populateModalDetails(kind);

    dom.detailModal.classList.add("is-open");
    dom.detailModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-modal-open");

    if (!hasGSAP || !hasFlip || prefersReducedMotion) {
      dom.detailMediaTarget.appendChild(card);
      dom.detailBackdrop.style.opacity = "1";
      dom.detailInfoPanel.style.opacity = "1";
      dom.detailCloseBtn.style.opacity = "1";
      state.isFlipping = false;
      dom.detailCloseBtn.focus();
      return;
    }

    // 1. Capture exact pre-flight bounding box & rotation
    const flipState = Flip.getState(card);

    // 2. Move card into centered modal target (straightens rotation -> 0)
    dom.detailMediaTarget.appendChild(card);

    // 3. Animate flight + backdrop blur + info panel slide-in
    Flip.from(flipState, {
      duration: 0.96,
      ease: "power3.inOut",
      scale: true,
      absolute: true,
      onComplete() {
        gsap.fromTo(
          card,
          { scale: 0.97 },
          {
            scale: 1,
            duration: 0.32,
            ease: "back.out(1.4)",
            clearProps: "scale",
            onComplete() {
              state.isFlipping = false;
            },
          },
        );
      },
    });

    gsap.to(dom.detailBackdrop, { opacity: 1, duration: 0.55, ease: "power2.out" });
    gsap.to(dom.detailCloseBtn, { opacity: 1, duration: 0.4, delay: 0.25 });
    gsap.fromTo(
      dom.detailInfoPanel,
      { x: 34, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.68, delay: 0.28, ease: "back.out(1.4)" },
    );

    dom.detailCloseBtn.focus({ preventScroll: true });
  }

  function flipClose() {
    if (!state.modalOpen || state.isFlipping || !state.activeCard || !state.activeOriginSlot) {
      return;
    }
    state.isFlipping = true;

    const card = state.activeCard;
    const originSlot = state.activeOriginSlot;

    const finalizeClose = () => {
      dom.detailModal.classList.remove("is-open");
      dom.detailModal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-modal-open");
      state.modalOpen = false;
      state.isFlipping = false;
      state.activeCard = null;
      state.activeOriginSlot = null;
      if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
        state.lastFocusedElement.focus({ preventScroll: true });
      }
    };

    if (!hasGSAP || !hasFlip || prefersReducedMotion) {
      originSlot.appendChild(card);
      dom.detailBackdrop.style.opacity = "0";
      dom.detailInfoPanel.style.opacity = "0";
      dom.detailCloseBtn.style.opacity = "0";
      finalizeClose();
      return;
    }

    const flipState = Flip.getState(card);
    originSlot.appendChild(card);

    gsap.to(dom.detailInfoPanel, { x: 24, opacity: 0, duration: 0.32, ease: "power2.in" });
    gsap.to(dom.detailCloseBtn, { opacity: 0, duration: 0.25 });
    gsap.to(dom.detailBackdrop, { opacity: 0, duration: 0.55, delay: 0.15, ease: "power2.inOut" });

    Flip.from(flipState, {
      duration: 0.92,
      ease: "power3.inOut",
      scale: true,
      absolute: true,
      onComplete() {
        gsap.set(card, { clearProps: "transform" });
        finalizeClose();
      },
    });
  }

  /* ==========================================================================
     4. EVENT HANDLERS & KEYBOARD ACCESSIBILITY
     ========================================================================== */
  function bindEvents() {
    const bindPolaroidTrigger = (cardEl, kind) => {
      cardEl.addEventListener("click", () => {
        if (!state.modalOpen) flipOpen(kind);
      });
      cardEl.addEventListener("keydown", (e) => {
        if ((e.key === "Enter" || e.key === " ") && !state.modalOpen) {
          e.preventDefault();
          flipOpen(kind);
        }
      });
    };

    bindPolaroidTrigger(dom.landmarkCard, "landmark");
    bindPolaroidTrigger(dom.dishCard, "dish");

    dom.detailCloseBtn.addEventListener("click", flipClose);
    dom.detailBackdrop.addEventListener("click", flipClose);

    window.addEventListener("keydown", (e) => {
      if (state.modalOpen) {
        if (e.key === "Escape") {
          e.preventDefault();
          flipClose();
        }
        return;
      }

      // Keyboard stage navigation while banner is in view
      const st = state.heroScrollTrigger;
      const inBannerRange = !st || window.scrollY <= st.end + 40;
      if (!inBannerRange) return;

      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        if (state.currentIndex < totalSpots - 1) {
          e.preventDefault();
          scrollToSpot(state.currentIndex + 1);
        }
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        if (state.currentIndex > 0) {
          e.preventDefault();
          scrollToSpot(state.currentIndex - 1);
        }
      }
    });

    window.addEventListener("resize", () => {
      if (state.heroScrollTrigger) {
        updateProgressIndicator(state.heroScrollTrigger.progress);
      }
    });
  }

  /* ==========================================================================
     5. BOOTSTRAP
     ========================================================================== */
  bindEvents();

  preloadHeroAssets((pct) => {
    if (dom.preloaderFill) {
      dom.preloaderFill.style.transform = `scaleX(${(pct / 100).toFixed(2)})`;
    }
    if (dom.preloaderPct) {
      dom.preloaderPct.textContent = `${pct}%`;
    }
  }).then(() => {
    if (window.__preloaderFallback) {
      clearTimeout(window.__preloaderFallback);
    }
    document.body.classList.remove("is-loading");
    if (dom.preloader) dom.preloader.setAttribute("aria-hidden", "true");

    playOpeningAnimations();
    createHeroScrollTimeline();
    updateProgressIndicator(0);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initHoiAnJourneyBanner);
} else {
  initHoiAnJourneyBanner();
}
