/** ChiefinTechSolutions: local navigation, contact drafts and website guide. */
'use strict';
const $ = (selector, context = document) => context.querySelector(selector);
const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];
const scrollBehavior = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

function initTheme() {
  const root = document.documentElement;
  let theme = 'dark';
  try {
    const stored = localStorage.getItem('cts-theme');
    if (stored === 'dark' || stored === 'light') theme = stored;
  } catch { /* Storage can be unavailable in private or restricted contexts. */ }
  root.dataset.theme = theme;
  $('#theme-toggle')?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('cts-theme', root.dataset.theme); } catch { /* Keep this session usable. */ }
  });
}

function initNav() {
  const navbar = $('#navbar');
  const trigger = $('#hamburger');
  const menu = $('#nav-mobile');
  const updateScroll = () => navbar?.classList.toggle('scrolled', window.scrollY > 20);
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();
  if (!trigger || !menu) return;
  trigger.setAttribute('aria-controls', menu.id);
  const setOpen = open => {
    trigger.classList.toggle('open', open);
    menu.classList.toggle('open', open);
    trigger.setAttribute('aria-expanded', String(open));
  };
  setOpen(false);
  trigger.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
  $$('a', menu).forEach(link => link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('open')) {
      setOpen(false);
      trigger.focus();
    }
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1100) setOpen(false);
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && !trigger.contains(event.target)) setOpen(false);
  });
}

function initFAQ() {
  const items = $$('.faq-item');
  items.forEach((item, index) => {
    const button = $('.faq-question', item);
    const answer = $('.faq-answer', item);
    if (!button) return;
    if (answer) {
      answer.id ||= `faq-answer-${index}`;
      button.setAttribute('aria-controls', answer.id);
    }
    button.addEventListener('click', () => {
      const open = !item.classList.contains('open');
      items.forEach(other => {
        other.classList.remove('open');
        $('.faq-question', other)?.setAttribute('aria-expanded', 'false');
      });
      item.classList.toggle('open', open);
      button.setAttribute('aria-expanded', String(open));
    });
  });
}

function initTabs() {
  const tabs = $$('.mv-tab');
  const activate = tab => tabs.forEach(other => {
    const selected = other === tab;
    other.classList.toggle('active', selected);
    other.setAttribute('aria-selected', String(selected));
    other.tabIndex = selected ? 0 : -1;
    const panel = $(`#tab-${other.dataset.tab}`);
    if (panel) {
      panel.classList.toggle('active', selected);
      panel.hidden = !selected;
    }
  });
  tabs.forEach((tab, index) => {
    tab.id ||= `about-tab-${tab.dataset.tab}`;
    tab.setAttribute('aria-controls', `tab-${tab.dataset.tab}`);
    $(`#tab-${tab.dataset.tab}`)?.setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      activate(tabs[next]);
      tabs[next].focus();
    });
  });
  if (tabs.length) activate(tabs.find(tab => tab.classList.contains('active')) || tabs[0]);
}

function initContactForm() {
  const form = $('#contact-form');
  if (!form) return;
  form.noValidate = true;
  const fields = [
    { el: $('#contact-name'), err: $('#name-error'), validate: value => value.trim().length >= 2 },
    { el: $('#contact-email'), err: $('#email-error'), validate: value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) },
    { el: $('#contact-service'), err: $('#service-error'), validate: value => value !== '' },
    { el: $('#contact-message'), err: $('#message-error'), validate: value => value.trim().length >= 10 },
  ].filter(field => field.el && field.err);
  const showError = (field, invalid) => {
    field.el.classList.toggle('error', invalid);
    field.el.setAttribute('aria-invalid', String(invalid));
    field.err.style.display = invalid ? 'block' : 'none';
  };
  fields.forEach(field => {
    const descriptions = new Set((field.el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    descriptions.add(field.err.id);
    field.el.setAttribute('aria-describedby', [...descriptions].join(' '));
    field.el.addEventListener('blur', () => showError(field, !field.validate(field.el.value)));
    field.el.addEventListener('input', () => {
      if (field.el.getAttribute('aria-invalid') === 'true') showError(field, !field.validate(field.el.value));
      const notice = $('#form-handoff');
      if (notice) notice.hidden = true;
    });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    let firstError;
    fields.forEach(field => {
      const invalid = !field.validate(field.el.value);
      showError(field, invalid);
      if (invalid && !firstError) firstError = field.el;
    });
    if (firstError) { firstError.focus(); return; }
    const service = $('#contact-service').selectedOptions[0].textContent;
    const subject = `Project enquiry: ${service}`;
    const body = [
      `Name: ${$('#contact-name').value.trim()}`,
      `Reply email: ${$('#contact-email').value.trim()}`,
      `Phone: ${$('#contact-phone')?.value.trim() || ''}`,
      `Company: ${$('#contact-company')?.value.trim() || ''}`,
      `Service: ${service}`, '', $('#contact-message').value.trim(),
    ].join('\n');
    // Prepare a draft only. Keep all fields intact if no email app is configured.
    window.location.href = `${form.getAttribute('action')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const notice = $('#form-handoff');
    if (notice) {
      notice.hidden = false;
      notice.setAttribute('role', 'status');
      notice.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' });
    }
  });
}

function initSearch() {
  const overlay = $('#search-overlay');
  const input = $('#search-input');
  const results = $('#search-results');
  if (!overlay || !input || !results) return;
  const index = $$('section[id]').map(section => {
    const heading = $('h1, h2', section);
    return { id: section.id, title: heading?.textContent.trim(), text: section.textContent.toLowerCase() };
  }).filter(section => section.title);
  let previousFocus;
  let previousOverflow = '';
  const close = (restoreFocus = true) => {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = previousOverflow;
    if (restoreFocus) previousFocus?.focus();
  };
  const render = () => {
    const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = terms.length ? index.filter(section => terms.every(term => section.text.includes(term))) : index;
    results.replaceChildren();
    const status = document.createElement('p');
    status.textContent = matches.length ? `${matches.length} section${matches.length === 1 ? '' : 's'} found` : 'No sections found. Try software, networking or contact.';
    results.append(status);
    const list = document.createElement('ul');
    matches.forEach(section => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = `#${section.id}`;
      link.className = 'search-result';
      link.textContent = section.title;
      link.addEventListener('click', () => {
        close(false);
        const target = document.getElementById(section.id);
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      });
      item.append(link);
      list.append(item);
    });
    results.append(list);
  };
  $('#search-btn')?.addEventListener('click', () => {
    previousFocus = document.activeElement;
    previousOverflow = document.body.style.overflow;
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    input.value = '';
    render();
    input.focus();
  });
  $('#search-close')?.addEventListener('click', () => close());
  input.addEventListener('input', render);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      const first = $('a', results);
      if (first) { event.preventDefault(); first.click(); }
    }
  });
  overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
  document.addEventListener('keydown', event => {
    if (!overlay.classList.contains('open')) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); }
    if (event.key !== 'Tab') return;
    const controls = $$('input, button, a[href]', overlay).filter(element => !element.disabled);
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement))) {
      event.preventDefault(); last?.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !overlay.contains(document.activeElement))) {
      event.preventDefault(); first?.focus();
    }
  });
}

function initChatbot() {
  const panel = $('#chat-window');
  const trigger = $('#chat-btn');
  const input = $('#chat-input');
  const body = $('#chat-body');
  if (!panel || !trigger || !input || !body) return;
  trigger.setAttribute('aria-controls', panel.id);
  trigger.setAttribute('aria-expanded', 'false');
  body.setAttribute('role', 'log');
  body.setAttribute('aria-live', 'polite');
  body.setAttribute('aria-relevant', 'additions');
  const setOpen = open => {
    panel.classList.toggle('open', open);
    panel.setAttribute('aria-hidden', String(!open));
    trigger.setAttribute('aria-expanded', String(open));
    (open ? input : trigger).focus();
  };
  trigger.addEventListener('click', () => setOpen(!panel.classList.contains('open')));
  $('#chat-close')?.addEventListener('click', () => setOpen(false));
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false); }
  });
  const append = (text, sender) => {
    const row = document.createElement('div');
    row.className = `chat-msg-row ${sender}`;
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble-msg';
    bubble.textContent = text;
    row.append(bubble);
    body.append(row);
    body.scrollTop = body.scrollHeight;
  };
  const contactAnswer = () => {
    const email = $('a[href^="mailto:"]', $('#contact') || document)?.getAttribute('href').slice(7).split('?')[0];
    const phone = $('a[href^="tel:"]', $('#contact') || document)?.getAttribute('href').slice(4);
    return `Use the Contact section${email ? ` to email ${email}` : ''}${phone ? ` or call ${phone}` : ''}. The enquiry form prepares an email draft for you to review and send from your email app.`;
  };
  const rules = [
    [/\b(where|location|located|nairobi|kenya)\b/i, () => 'ChiefinTechSolutions is based in Nairobi, Kenya. Use Contact to discuss remote work or the location requirements for on-site services.'],
    [/\b(contact|phone|telephone|number|email|quote|price|cost|consultation)\b/i, contactAnswer],
    [/\b(software|website|web|app|apps)\b/i, () => 'Software development is one of our six service areas. See Services for the current scope, then describe your requirements in Contact.'],
    [/\b(network|networking|wifi|wi-fi)\b/i, () => 'Networking solutions are listed in Services. Contact the team to discuss your location, existing setup and requirements.'],
    [/\b(security|cybersecurity|audit)\b/i, () => 'Cybersecurity is one of the service areas listed on this website. Contact the team to discuss the scope of your security needs.'],
    [/\b(hardware|infrastructure|computer)\b/i, () => 'Hardware and IT infrastructure are listed in Services. Contact the team with details of your environment and requirements.'],
    [/\b(ai|artificial intelligence|machine learning|ml)\b/i, () => 'Artificial intelligence and machine learning are listed in Services. Contact the team to discuss your use case and data requirements.'],
    [/\b(robot|robotics|automation)\b/i, () => 'Robotics and automation are listed in Services. Contact the team to discuss what you would like to automate.'],
    [/\b(process|start|started|steps|delivery)\b/i, () => 'See Our Process for the delivery approach. Begin by describing your goals in Contact so the team can discuss scope and next steps.'],
  ];
  const send = message => {
    const text = message.trim();
    if (!text) return;
    append(text, 'user');
    $('#chat-chips')?.remove();
    const rule = rules.find(([pattern]) => pattern.test(text));
    append(rule ? rule[1]() : 'This website guide uses local answers about software, networking, cybersecurity, IT infrastructure, AI, robotics, contact and process. For a project-specific answer, please use Contact.', 'assistant');
  };
  $('#chat-send')?.addEventListener('click', () => { send(input.value); input.value = ''; input.focus(); });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); send(input.value); input.value = ''; }
  });
  body.addEventListener('click', event => {
    const chip = event.target.closest('.chat-chip');
    if (chip) send(chip.textContent);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initNav();
  initFAQ();
  initTabs();
  initContactForm();
  initSearch();
  initChatbot();
  const backTop = $('#back-top');
  const updateBackTop = () => backTop?.classList.toggle('visible', window.scrollY > 500);
  window.addEventListener('scroll', updateBackTop, { passive: true });
  updateBackTop();
  backTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: scrollBehavior() }));
  const year = $('#footer-year');
  if (year) year.textContent = String(new Date().getFullYear());
});
