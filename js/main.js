/**
 * The Art of Rucking — site script
 * Progressive enhancement only: the page reads and works without it.
 *   1. Mobile navigation toggle
 *   2. Join form: validation and delivery
 *   3. Footer year
 *   4. Hero slideshow
 *   5. Scroll effects: word band highlight, fact count-up, Creed reveal
 *   6. "Today" tag on the schedule board
 */
(() => {
  'use strict';

  /* 1. Mobile navigation ------------------------------------------------- */
  const initNav = () => {
    const toggle = document.querySelector('.nav-toggle');
    const nav = document.getElementById('primary-nav');
    if (!toggle || !nav) return;

    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };

    toggle.addEventListener('click', () => {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    // Close after choosing a link, and on Escape (returning focus to the button).
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
  };

  /* 2. Join form ---------------------------------------------------------- */
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const initJoinForm = () => {
    const form = document.getElementById('join-form');
    if (!form) return;

    const status = document.getElementById('join-status');
    const submitButton = form.querySelector('[type="submit"]');
    const fields = {
      name: form.elements.namedItem('name'),
      email: form.elements.namedItem('email'),
    };

    const validators = {
      name: (value) => value.trim().length > 0,
      email: (value) => EMAIL_PATTERN.test(value.trim()),
    };

    const setFieldValidity = (key, valid) => {
      const field = fields[key];
      const error = document.getElementById(`${field.id}-error`);
      if (valid) {
        field.removeAttribute('aria-invalid');
      } else {
        field.setAttribute('aria-invalid', 'true');
      }
      if (error) error.hidden = valid;
      return valid;
    };

    const validate = () => {
      const invalid = Object.keys(fields).filter(
        (key) => !setFieldValidity(key, validators[key](fields[key].value))
      );
      if (invalid.length > 0) fields[invalid[0]].focus();
      return invalid.length === 0;
    };

    const setStatus = (message, isError = false) => {
      status.textContent = message;
      status.classList.toggle('is-error', isError);
    };

    // Clear an error as soon as the visitor fixes the field.
    Object.keys(fields).forEach((key) => {
      fields[key].addEventListener('input', () => {
        if (fields[key].hasAttribute('aria-invalid') && validators[key](fields[key].value)) {
          setFieldValidity(key, true);
        }
      });
    });

    const openEmailApp = (data) => {
      const body = [
        `Name: ${data.name}`,
        `Email: ${data.email}`,
        `Phone: ${data.phone || 'not given'}`,
        `Starting point: ${data.level}`,
        '',
        `Why I want in: ${data.why || 'not given'}`,
      ].join('\n');
      const address = form.getAttribute('action').replace(/^mailto:/, '');
      const subject = encodeURIComponent('TAOR interview request');
      window.location.href = `mailto:${address}?subject=${subject}&body=${encodeURIComponent(body)}`;
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      setStatus('');
      if (!validate()) return;

      const data = Object.fromEntries(new FormData(form).entries());

      // Honeypot: real visitors never fill this in. Pretend it worked.
      if (data.company) {
        form.reset();
        setStatus('Got it. Michael will reach out to set up your interview.');
        return;
      }
      delete data.company;

      const endpoint = form.dataset.endpoint;

      // No backend configured yet: hand off to the visitor's email app.
      if (!endpoint) {
        openEmailApp(data);
        setStatus('Your email app should open with your answers filled in. Press send to finish.');
        return;
      }

      // Web3Forms needs the access key in the body; the subject and sender name
      // label the email that lands in info@. The visitor's "email" field becomes reply-to.
      if (form.dataset.accessKey) {
        data.access_key = form.dataset.accessKey;
        data.subject = 'TAOR interview request';
        data.from_name = 'The Art of Rucking website';
      }

      submitButton.disabled = true;
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error(`Form endpoint responded ${response.status}`);
        form.reset();
        setStatus('Got it. Michael will reach out to set up your interview.');
      } catch (error) {
        console.error(error);
        setStatus('That did not send. Email info@theartofrucking.com instead.', true);
      } finally {
        submitButton.disabled = false;
      }
    });
  };

  /* 3. Footer year --------------------------------------------------------- */
  const initYear = () => {
    const year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
  };

  /* 4. Hero slideshow ------------------------------------------------------ */
  // Cross-fades the hero photos every few seconds. Visitors can pause it, and it
  // does not play on its own for anyone who has asked their device to reduce motion.
  const SLIDE_INTERVAL_MS = 6000;

  const initHeroCarousel = () => {
    const root = document.querySelector('[data-carousel]');
    const controls = document.querySelector('.hero__controls');
    if (!root || !controls) return;

    const slides = Array.from(root.querySelectorAll('.hero__slide'));
    if (slides.length < 2) return;

    const toggle = controls.querySelector('[data-carousel-toggle]');
    const current = controls.querySelector('[data-carousel-current]');
    controls.querySelector('[data-carousel-total]').textContent = String(slides.length);

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index = 0;
    let timer = null;
    let playing = !reduceMotion;

    const show = (next) => {
      slides[index].classList.remove('is-active');
      index = (next + slides.length) % slides.length;
      slides[index].classList.add('is-active');
      current.textContent = String(index + 1);
    };

    const stop = () => {
      clearInterval(timer);
      timer = null;
    };

    const start = () => {
      stop();
      if (playing && !document.hidden) timer = setInterval(() => show(index + 1), SLIDE_INTERVAL_MS);
    };

    const setPlaying = (value) => {
      playing = value;
      toggle.textContent = playing ? 'II' : '▶';
      toggle.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
      start();
    };

    // Moving by hand restarts the timer so the new photo gets its full time.
    controls.querySelector('[data-carousel-prev]').addEventListener('click', () => { show(index - 1); start(); });
    controls.querySelector('[data-carousel-next]').addEventListener('click', () => { show(index + 1); start(); });
    toggle.addEventListener('click', () => setPlaying(!playing));

    // Don't keep cycling in a background tab.
    document.addEventListener('visibilitychange', start);

    controls.hidden = false;
    setPlaying(playing);
  };

  /* 5. Scroll effects ------------------------------------------------------- */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Runs `onEnter` once, the first time `el` scrolls into view.
  const onFirstView = (el, onEnter, threshold = 0.4) => {
    if (!('IntersectionObserver' in window)) { onEnter(); return; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        onEnter();
      }
    }, { threshold });
    observer.observe(el);
  };

  // The word band scrolls by itself (CSS). While it is on screen, fill in the
  // word that is crossing the middle of the viewport.
  const initWordBand = () => {
    const band = document.querySelector('.word-band');
    if (!band || reduceMotion || !('IntersectionObserver' in window)) return;
    const words = [...band.querySelectorAll('.word-band__track span')];
    let frame = null;

    const tick = () => {
      const middle = window.innerWidth / 2;
      words.forEach((word) => {
        const box = word.getBoundingClientRect();
        // Ignore the trailing padding so the highlight matches the letters.
        const right = box.right - parseFloat(getComputedStyle(word).paddingRight);
        word.classList.toggle('is-lit', box.left <= middle && right >= middle);
      });
      frame = requestAnimationFrame(tick);
    };

    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && frame === null) frame = requestAnimationFrame(tick);
      if (!entry.isIntersecting && frame !== null) { cancelAnimationFrame(frame); frame = null; }
    }).observe(band);
  };

  // $120, 5 and 6 count up from zero the first time the facts strip is seen.
  // The real numbers are in the HTML, so nothing is lost without the script.
  const initCountUp = () => {
    const counters = document.querySelectorAll('[data-count]');
    if (!counters.length || reduceMotion) return;
    const DURATION_MS = 1200;

    counters.forEach((counter) => {
      const target = Number(counter.dataset.count);
      counter.textContent = '0';
      onFirstView(counter, () => {
        const start = performance.now();
        const step = (now) => {
          const progress = Math.min((now - start) / DURATION_MS, 1);
          const eased = 1 - (1 - progress) ** 3; // fast start, gentle finish
          counter.textContent = String(Math.round(target * eased));
          if (progress < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, 0.6);
    });
  };

  // A yellow highlight reads through the Creed at reading pace, looping with a
  // short pause while it is on screen. Words are wrapped in spans here so the
  // HTML stays plain.
  const initCreedReveal = () => {
    const text = document.querySelector('.creed__text');
    if (!text || reduceMotion || !('IntersectionObserver' in window)) return;
    const WORD_MS = 320; // roughly 190 words a minute, easy reading pace
    const PAUSE_WORDS = 4; // blank beats between passes (about 1.3 s)

    const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const fragment = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { fragment.append(part); return; }
        const word = document.createElement('span');
        word.className = 'creed__word';
        word.textContent = part;
        fragment.append(word);
      });
      node.replaceWith(fragment);
    });
    const words = [...text.querySelectorAll('.creed__word')];

    let timer = null;
    const stop = () => {
      clearInterval(timer);
      timer = null;
      words.forEach((word) => word.classList.remove('is-lit'));
    };
    const play = () => {
      stop();
      let i = 0;
      timer = setInterval(() => {
        if (i > 0 && i <= words.length) words[i - 1].classList.remove('is-lit');
        if (i < words.length) words[i].classList.add('is-lit');
        i = (i + 1) % (words.length + PAUSE_WORDS);
      }, WORD_MS);
    };

    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && timer === null) play();
      if (!entry.isIntersecting) stop();
    }, { threshold: 0.6 }).observe(text);
  };

  /* 6. Today on the schedule board ------------------------------------------ */
  // Days carry data-day in Date.getDay() numbering (0 = Sunday). Saturday has no
  // box, so nothing is tagged then.
  const initToday = () => {
    const today = document.querySelector(`.board__day[data-day="${new Date().getDay()}"]`);
    if (!today) return;
    today.classList.add('is-today');
    const tag = document.createElement('span');
    tag.className = 'board__today';
    tag.textContent = 'Today';
    today.append(tag);
  };

  initNav();
  initJoinForm();
  initYear();
  initHeroCarousel();
  initWordBand();
  initCountUp();
  initCreedReveal();
  initToday();
})();
