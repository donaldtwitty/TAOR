/**
 * The Art of Rucking — site script
 * Progressive enhancement only: the page reads and works without it.
 *   1. Mobile navigation toggle
 *   2. Join form: validation and delivery
 *   3. Footer year
 *   4. Hero slideshow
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

  initNav();
  initJoinForm();
  initYear();
  initHeroCarousel();
})();
