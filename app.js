(function () {
  'use strict';

  var prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- toast helper ---------- */
  var toastEl = document.getElementById('toast');
  var toastTimer;
  function showToast(msg) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.add('is-shown');
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-shown');
    }, 2200);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          showToast(successMsg);
        },
        function () {
          fallbackCopy(text, successMsg);
        }
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch (err) {
      showToast('Copy failed — please copy manually');
    }
    document.body.removeChild(ta);
  }

  /* ---------- theme toggle ---------- */
  var root = document.documentElement;
  var themeBtn = document.getElementById('themeToggle');
  var sunIcon = document.getElementById('iconSun');
  var moonIcon = document.getElementById('iconMoon');

  function applyTheme(theme) {
    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
      if (themeBtn) themeBtn.setAttribute('aria-label', 'Switch to light mode');
      if (sunIcon) sunIcon.style.display = 'block';
      if (moonIcon) moonIcon.style.display = 'none';
    } else {
      root.removeAttribute('data-theme');
      if (themeBtn) themeBtn.setAttribute('aria-label', 'Switch to dark mode');
      if (sunIcon) sunIcon.style.display = 'none';
      if (moonIcon) moonIcon.style.display = 'block';
    }
  }

  var savedTheme = null;
  try {
    savedTheme = localStorage.getItem('yp-theme');
  } catch (e) {
    savedTheme = null;
  }
  applyTheme(savedTheme === 'dark' ? 'dark' : 'light');

  if (themeBtn) {
    themeBtn.addEventListener('click', function (e) {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem('yp-theme', next);
      } catch (err) {
        /* ignore storage failures */
      }
      /* Release sticky focus on mouse/touch taps; keep focus ring for keyboard users */
      if (e.detail > 0) themeBtn.blur();
    });
  }

  /* ---------- accurate experience duration ---------- */
  (function () {
    var start = new Date(2022, 8, 15); /* 15 Sep 2022 */
    var now = new Date();
    var totalMonths =
      (now.getFullYear() - start.getFullYear()) * 12 +
      (now.getMonth() - start.getMonth());
    if (now.getDate() < start.getDate()) {
      totalMonths -= 1;
    }
    var el = document.getElementById('exp-years');
    if (el && totalMonths > 0) {
      var yrs = Math.floor(totalMonths / 12);
      var mos = totalMonths % 12;
      el.textContent = mos > 0 ? yrs + 'y ' + mos + 'm' : yrs + ' yrs';
      el.setAttribute(
        'title',
        yrs + (yrs === 1 ? ' year' : ' years') + (mos ? ', ' + mos + (mos === 1 ? ' month' : ' months') : '')
      );
    }
  })();

  /* ---------- scroll progress & active nav spy ---------- */
  var headerEl = document.querySelector('.nav');
  var progressBar = document.getElementById('scrollProgress');
  var navList = document.querySelector('.nav-links');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a[href^="#"]'));
  var sections = navLinks
    .map(function (link) {
      return document.querySelector(link.getAttribute('href'));
    })
    .filter(Boolean);

  var lastActiveId = '';
  var navRaf = null;

  function getTriggerY() {
    return Math.min(280, Math.round(window.innerHeight * 0.34));
  }

  function updateScrollProgress() {
    if (!progressBar || !headerEl) return;
    var scrollTop = window.scrollY || document.documentElement.scrollTop;
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    /* Fallback to simple scroll percentage if nav links aren't available */
    if (!sections.length || !navLinks.length) {
      var fallbackPct = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
      progressBar.style.width = fallbackPct.toFixed(2) + '%';
      return;
    }

    var navRect = headerEl.getBoundingClientRect();
    var barWidth = navRect.width || window.innerWidth;
    var triggerY = getTriggerY();

    /* Map each section's exact activation scrollY to its nav link's exact X position */
    var stops = [{ y: 0, x: 0 }];
    sections.forEach(function (sec, i) {
      var link = navLinks[i];
      if (!link) return;
      var secY = Math.max(0, sec.getBoundingClientRect().top + scrollTop - triggerY);
      var linkX = link.getBoundingClientRect().left - navRect.left;
      linkX = Math.max(0, Math.min(barWidth, linkX));
      /* Keep stops monotonically increasing even when last section is short */
      var prev = stops[stops.length - 1];
      if (secY <= maxScroll && secY > prev.y && linkX >= prev.x) {
        stops.push({ y: secY, x: linkX });
      }
    });
    stops.push({ y: maxScroll, x: barWidth });

    var barX = 0;
    if (scrollTop >= maxScroll) {
      barX = barWidth;
    } else if (scrollTop <= 0) {
      barX = 0;
    } else {
      for (var s = 0; s < stops.length - 1; s++) {
        var a = stops[s];
        var b = stops[s + 1];
        if (scrollTop >= a.y && scrollTop <= b.y) {
          var span = b.y - a.y;
          var t = span > 0 ? (scrollTop - a.y) / span : 1;
          barX = a.x + (b.x - a.x) * t;
          break;
        }
      }
    }

    var pct = Math.min(100, Math.max(0, (barX / barWidth) * 100));
    progressBar.style.width = pct.toFixed(2) + '%';
  }

  function setActiveNav(id) {
    var nextId = id || '';
    if (nextId === lastActiveId) return;
    lastActiveId = nextId;
    var activeLink = null;
    navLinks.forEach(function (link) {
      if (nextId && link.getAttribute('href') === '#' + nextId) {
        link.setAttribute('aria-current', 'true');
        activeLink = link;
      } else {
        link.removeAttribute('aria-current');
      }
    });
    if (navList && navList.scrollWidth > navList.clientWidth) {
      var targetLeft = 0;
      if (activeLink) {
        var listRect = navList.getBoundingClientRect();
        var linkRect = activeLink.getBoundingClientRect();
        targetLeft = navList.scrollLeft + (linkRect.left - listRect.left) - (listRect.width - linkRect.width) / 2;
        var maxScroll = navList.scrollWidth - navList.clientWidth;
        targetLeft = Math.max(0, Math.min(maxScroll, targetLeft));
      }
      if (navList.scrollTo) {
        navList.scrollTo({
          left: targetLeft,
          behavior: prefersReducedMotion ? 'auto' : 'smooth'
        });
      } else {
        navList.scrollLeft = targetLeft;
      }
    }
  }

  function updateActiveNavFromScroll() {
    navRaf = null;
    if (!sections.length) return;
    updateScrollProgress();
    var atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24;
    if (atBottom) {
      setActiveNav(sections[sections.length - 1].id);
      return;
    }
    var triggerY = getTriggerY();
    var currentId = '';
    sections.forEach(function (sec) {
      var top = sec.getBoundingClientRect().top;
      if (top <= triggerY) {
        currentId = sec.id;
      }
    });
    setActiveNav(currentId);
  }

  function scheduleNavUpdate() {
    if (navRaf !== null) return;
    navRaf = window.requestAnimationFrame(updateActiveNavFromScroll);
  }

  window.addEventListener('scroll', scheduleNavUpdate, { passive: true });
  window.addEventListener('resize', scheduleNavUpdate, { passive: true });
  window.addEventListener('hashchange', function () {
    window.setTimeout(updateActiveNavFromScroll, 60);
  });
  updateActiveNavFromScroll();

  /* Clicking a nav link updates immediately; scroll listener keeps it synced as user moves */
  navLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      var id = link.getAttribute('href').slice(1);
      setActiveNav(id);
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('a[href="#top"]'), function (el) {
    el.addEventListener('click', function () {
      setActiveNav('');
    });
  });

  /* ---------- smooth scroll reveal & stat count-up ---------- */
  var revealTargets = Array.prototype.slice.call(
    document.querySelectorAll('.job-card, .skill-explorer, .edu-band, .pgroup, .patent, .pub-year-group, .contact > .wrap')
  );
  if ('IntersectionObserver' in window && !prefersReducedMotion && revealTargets.length) {
    revealTargets.forEach(function (el) {
      el.setAttribute('data-reveal', '');
    });
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -4% 0px', threshold: 0.01 }
    );
    revealTargets.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  if (!prefersReducedMotion) {
    Array.prototype.forEach.call(document.querySelectorAll('.stat-val[data-count]'), function (el) {
      var target = Number(el.getAttribute('data-count'));
      if (!target || isNaN(target)) return;
      var duration = 700;
      var startTime = performance.now();
      function tick(now) {
        var progress = Math.min(1, (now - startTime) / duration);
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(eased * target);
        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          el.textContent = target;
        }
      }
      requestAnimationFrame(tick);
    });
  }

  /* ---------- animate gain bars on scroll ---------- */
  var gainCards = Array.prototype.slice.call(document.querySelectorAll('.gain-card'));
  if ('IntersectionObserver' in window && !prefersReducedMotion && gainCards.length) {
    var gainObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            gainObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );
    gainCards.forEach(function (card) {
      gainObserver.observe(card);
    });
  } else {
    gainCards.forEach(function (card) {
      card.classList.add('is-visible');
    });
  }

  /* ---------- reusable pipeline explorer ---------- */
  function initFlow(containerId, stages) {
    var box = document.getElementById(containerId);
    if (!box) return;
    var steps = Array.prototype.slice.call(box.querySelectorAll('.flow-step'));
    var kindEl = box.querySelector('.flow-kind');
    var textEl = box.querySelector('.flow-text');
    if (!steps.length || !kindEl || !textEl) return;
    steps.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var stage = stages[Number(btn.getAttribute('data-step'))];
        if (!stage) return;
        steps.forEach(function (other) {
          other.setAttribute('aria-pressed', other === btn ? 'true' : 'false');
        });
        kindEl.textContent = stage.kind;
        textEl.textContent = stage.text;
      });
    });
  }

  initFlow('flow', [
    {
      kind: 'Data',
      text: 'Budget and actual figures are fetched from the ERP through its MCP endpoint, so every answer starts from system-of-record data.'
    },
    {
      kind: 'Deterministic',
      text: 'A plain Python engine calculates the variances. No model is involved, so the same inputs always give the same numbers.'
    },
    {
      kind: 'Decision',
      text: 'A router looks at the result and decides whether a fixed template can explain it or whether it needs a model.'
    },
    {
      kind: 'Template or LLM',
      text: 'Simple cases get template text. The rest get a single LLM call that explains the numbers the engine already computed.'
    },
    {
      kind: 'Storage',
      text: 'The figures and the explanation are saved together, so a result can be traced back and checked against golden benchmarks.'
    }
  ]);

  initFlow('mtFlow', [
    {
      kind: 'Data',
      text: 'Parallel text across Kannada, Hindi and Tamil prepared from government-supported MeitY initiatives and curated dictionaries.'
    },
    {
      kind: 'Preprocess',
      text: 'Subword BPE tokenization and legacy Shreelipi-to-Unicode normalization clean every sentence before model input.'
    },
    {
      kind: 'Model',
      text: 'Fine-tuned transformer models (IndicTrans, Bhashaverse, NLLB) run bidirectional inference across all four language pairs.'
    },
    {
      kind: 'Quality',
      text: 'Outputs are tracked across BLEU, ChrF, TER and COMET to catch regressions across GPU training runs.'
    },
    {
      kind: 'API',
      text: 'Production text pipelines are exposed through RESTful Flask APIs consumed by MIT CSE language tools.'
    }
  ]);

  /* ---------- interactive skills explorer ---------- */
  var skillDomains = [
    {
      kicker: 'Production AI',
      title: 'AI agents & LLMs',
      desc: 'Agentic ERP workflows built with pydantic-ai, deterministic engines, retrieval grounding, adversarial prompt-injection tests and Azure AI Foundry fine-tuning.',
      pills: ['LLM agents', 'pydantic-ai', 'Claude', 'Azure AI Foundry', 'Model fine-tuning', 'Retrieval & grounding', 'Adversarial testing']
    },
    {
      kicker: 'Indian Languages',
      title: 'NLP & ML models',
      desc: 'Bidirectional translation and token-classification models tailored for Kannada, Hindi and Tamil across MeitY-backed research and 11 publications.',
      pills: ['mT5', 'IndicBERT', 'IndicTrans', 'XLM-RoBERTa', 'NLLB', 'Bhashaverse']
    },
    {
      kicker: 'Training Stack',
      title: 'Deep learning',
      desc: 'End-to-end fine-tuning, sequence-to-sequence pipelines and GPU optimization for low- and mid-resource Indian language tasks.',
      pills: ['PyTorch', 'Fairseq', 'HuggingFace Transformers', 'GPU training']
    },
    {
      kicker: 'Core Engineering',
      title: 'Languages & data',
      desc: 'Typed backend services, NLP preprocessing scripts, relational data stores and caching layers across both enterprise ERP systems and research datasets.',
      pills: ['Python', 'TypeScript', 'Pandas', 'HTML', 'PostgreSQL', 'Redis']
    },
    {
      kicker: 'Delivery',
      title: 'Full-stack & APIs',
      desc: 'Serving ML models and LLM agent harnesses behind authenticated REST APIs, FastAPI/Flask services and React frontends on Ubuntu GPU cloud.',
      pills: ['FastAPI', 'Flask', 'React & TSX', 'RESTful APIs', 'OAuth2 & OIDC', 'GPU cloud', 'Ubuntu']
    },
    {
      kicker: 'Quality',
      title: 'Evaluation & tooling',
      desc: 'Automated metric suites, experiment tracking, visualizations and reproducible LaTeX papers across translation and tagging benchmarks.',
      pills: ['BLEU', 'ChrF', 'TER', 'COMET', 'WandB', 'Matplotlib', 'LaTeX']
    }
  ];

  var skillTabs = Array.prototype.slice.call(document.querySelectorAll('.skill-tab'));
  var skillPanel = document.getElementById('skillPanel');
  var skillGridAll = document.getElementById('skillGridAll');
  var skillViewToggle = document.getElementById('skillViewToggle');
  var skillIcon = document.getElementById('skillIcon');
  var skillKicker = document.getElementById('skillKicker');
  var skillTitle = document.getElementById('skillTitle');
  var skillDesc = document.getElementById('skillDesc');
  var skillPills = document.getElementById('skillPills');
  var allSkillIcons = skillGridAll ? Array.prototype.slice.call(skillGridAll.querySelectorAll('.skill-ico')) : [];

  var lastSkillIdx = 0;

  function showSkillView(showAll) {
    if (!skillPanel || !skillGridAll || !skillViewToggle) return;
    skillPanel.hidden = showAll;
    skillGridAll.hidden = !showAll;
    skillViewToggle.setAttribute('aria-pressed', showAll ? 'true' : 'false');
    skillViewToggle.textContent = showAll ? 'Focused view' : 'Show all 6';
    skillTabs.forEach(function (tab, i) {
      tab.setAttribute('aria-pressed', !showAll && i === lastSkillIdx ? 'true' : 'false');
    });
  }

  if (skillTabs.length && skillKicker && skillTitle && skillDesc && skillPills) {
    skillTabs.forEach(function (tab, idx) {
      tab.addEventListener('click', function () {
        var skillIdx = Number(tab.getAttribute('data-skill'));
        var d = skillDomains[skillIdx];
        if (!d) return;
        lastSkillIdx = idx;
        showSkillView(false);
        if (skillIcon && allSkillIcons[skillIdx]) {
          skillIcon.innerHTML = allSkillIcons[skillIdx].innerHTML;
        }
        skillKicker.textContent = d.kicker;
        skillTitle.textContent = d.title;
        skillDesc.textContent = d.desc;
        skillPills.innerHTML = '';
        d.pills.forEach(function (pill) {
          var li = document.createElement('li');
          li.textContent = pill;
          skillPills.appendChild(li);
        });
      });
    });
  }

  if (skillViewToggle) {
    skillViewToggle.addEventListener('click', function () {
      showSkillView(skillViewToggle.getAttribute('aria-pressed') !== 'true');
    });
  }

  /* ---------- sandhi interactive demo ---------- */
  var sandhiWords = [
    {
      w: 'ದೇವಾಲಯ',
      a: 'ದೇವ',
      b: 'ಆಲಯ',
      translit: 'dēvālaya → dēva + ālaya',
      formula: 'ಅ + ಆ → ಆ',
      en: 'temple',
      rule: 'Savarna deergha sandhi'
    },
    {
      w: 'ಮಹೋತ್ಸವ',
      a: 'ಮಹಾ',
      b: 'ಉತ್ಸವ',
      translit: 'mahōtsava → mahā + utsava',
      formula: 'ಆ + ಉ → ಓ',
      en: 'grand festival',
      rule: 'Guna sandhi'
    },
    {
      w: 'ಮಳೆಗಾಲ',
      a: 'ಮಳೆ',
      b: 'ಕಾಲ',
      translit: 'maḷegāla → maḷe + kāla',
      formula: 'ಕ → ಗ',
      en: 'rainy season',
      rule: 'Adesha sandhi'
    },
    {
      w: 'ಊರನ್ನು',
      a: 'ಊರು',
      b: 'ಅನ್ನು',
      translit: 'ūrannu → ūru + annu',
      formula: 'ಉ elided',
      en: 'the town (object)',
      rule: 'Lopa sandhi'
    },
    {
      w: 'ಮನೆಯನ್ನು',
      a: 'ಮನೆ',
      b: 'ಅನ್ನು',
      translit: 'maneyannu → mane + annu',
      formula: 'ಯ್ inserted',
      en: 'the house (object)',
      rule: 'Agama sandhi'
    }
  ];

  var sBox = document.getElementById('sandhi');
  var sStage = document.getElementById('sStage');
  var sJoined = document.getElementById('sJoined');
  var sA = document.getElementById('sA');
  var sB = document.getElementById('sB');
  var sTranslit = document.getElementById('sTranslit');
  var sFormula = document.getElementById('sFormula');
  var sGloss = document.getElementById('sGloss');
  var sWords = document.getElementById('sWords');
  var sToggle = document.getElementById('sToggle');
  var sPrev = document.getElementById('sPrev');
  var sNext = document.getElementById('sNext');
  var currentWord = 0;
  var splitTimer;

  function setSplitState(split) {
    if (!sBox || !sToggle) return;
    sBox.classList.toggle('is-split', split);
    sToggle.textContent = split ? 'Join' : 'Split';
    sToggle.setAttribute('aria-pressed', split ? 'true' : 'false');
  }

  function showWord(idx, immediateSplit) {
    if (!sBox) return;
    currentWord = (idx + sandhiWords.length) % sandhiWords.length;
    var d = sandhiWords[currentWord];
    clearTimeout(splitTimer);

    sJoined.textContent = d.w;
    sA.textContent = d.a;
    sB.textContent = d.b;
    sStage.setAttribute('aria-label', d.w + ' splits into ' + d.a + ' plus ' + d.b + '. ' + d.rule);
    sTranslit.textContent = d.translit;
    sFormula.textContent = d.formula;
    sGloss.innerHTML =
      '<span lang="kn">' + d.w + '</span> (“' + d.en + '”) splits into ' +
      '<span lang="kn">' + d.a + '</span> + <span lang="kn">' + d.b + '</span>. ' +
      '<b>' + d.rule + '</b>';

    Array.prototype.forEach.call(sWords.children, function (btn, j) {
      btn.setAttribute('aria-pressed', j === currentWord ? 'true' : 'false');
    });

    if (prefersReducedMotion || immediateSplit) {
      setSplitState(true);
    } else {
      setSplitState(false);
      splitTimer = setTimeout(function () {
        setSplitState(true);
      }, 650);
    }
  }

  if (sBox && sWords) {
    sandhiWords.forEach(function (d, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = d.w;
      b.addEventListener('click', function () {
        showWord(i, false);
      });
      sWords.appendChild(b);
    });

    if (sToggle) {
      sToggle.addEventListener('click', function () {
        clearTimeout(splitTimer);
        setSplitState(!sBox.classList.contains('is-split'));
      });
    }
    if (sStage) {
      sStage.addEventListener('click', function () {
        clearTimeout(splitTimer);
        setSplitState(!sBox.classList.contains('is-split'));
      });
    }
    if (sPrev) {
      sPrev.addEventListener('click', function () {
        showWord(currentWord - 1, false);
      });
    }
    if (sNext) {
      sNext.addEventListener('click', function () {
        showWord(currentWord + 1, false);
      });
    }
    sBox.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        showWord(currentWord - 1, false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        showWord(currentWord + 1, false);
      }
    });

    showWord(0, prefersReducedMotion);
  }

  /* ---------- translation benchmark metric switcher ---------- */
  var benchData = {
    bleu: {
      max: 26,
      label: 'BLEU score (higher is better)',
      rows: [
        { dir: 'Kannada → Hindi', val: 22.76, text: '22.76' },
        { dir: 'Hindi → Kannada', val: 16.08, text: '16.08' },
        { dir: 'Tamil → Kannada', val: 11.4, text: '11.40' },
        { dir: 'Kannada → Tamil', val: 11.3, text: '11.30' }
      ]
    },
    chrf: {
      max: 60,
      label: 'ChrF score (higher is better)',
      rows: [
        { dir: 'Hindi → Kannada', val: 53.85, text: '53.85' },
        { dir: 'Kannada → Hindi', val: 49.37, text: '49.37' },
        { dir: 'Kannada → Tamil', val: 48.0, text: '48.00' },
        { dir: 'Tamil → Kannada', val: 45.9, text: '45.90' }
      ]
    },
    comet: {
      max: 1.0,
      label: 'COMET score (higher is better)',
      rows: [
        { dir: 'Hindi → Kannada', val: 0.8472, text: '0.8472' },
        { dir: 'Kannada → Tamil', val: 0.8353, text: '0.8353' },
        { dir: 'Tamil → Kannada', val: 0.7917, text: '0.7917' },
        { dir: 'Kannada → Hindi', val: 0.754, text: '0.7540' }
      ]
    }
  };

  var benchBars = document.getElementById('benchBars');
  var benchLabel = document.getElementById('benchLabel');
  var metricTabs = Array.prototype.slice.call(document.querySelectorAll('.metric-tab'));

  function renderBench(metric) {
    var cfg = benchData[metric];
    if (!cfg || !benchBars) return;
    if (benchLabel) benchLabel.textContent = cfg.label;
    benchBars.innerHTML = '';
    cfg.rows.forEach(function (row) {
      var el = document.createElement('div');
      el.className = 'bench-row';
      var pct = Math.max(4, Math.min(100, (row.val / cfg.max) * 100));
      el.innerHTML =
        '<span>' + row.dir + '</span>' +
        '<div class="bench-track" aria-hidden="true"><div class="bench-fill" data-pct="' + pct.toFixed(1) + '"></div></div>' +
        '<span class="bench-val">' + row.text + '</span>';
      benchBars.appendChild(el);
    });
    metricTabs.forEach(function (tab) {
      tab.setAttribute('aria-pressed', tab.getAttribute('data-metric') === metric ? 'true' : 'false');
    });
    requestAnimationFrame(function () {
      Array.prototype.forEach.call(benchBars.querySelectorAll('.bench-fill'), function (fill) {
        fill.style.width = fill.getAttribute('data-pct') + '%';
      });
    });
  }

  metricTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      renderBench(tab.getAttribute('data-metric'));
    });
  });
  renderBench('bleu');

  /* ---------- projects: dynamic counts, category filter & live search ---------- */
  var filterBar = document.getElementById('filters');
  var searchInput = document.getElementById('projectSearch');
  var searchClear = document.getElementById('searchClear');
  var resultCount = document.getElementById('resultCount');
  var emptyState = document.getElementById('emptyState');
  var resetBtn = document.getElementById('resetFilters');
  var groups = Array.prototype.slice.call(document.querySelectorAll('.pgroup'));
  var allProjects = Array.prototype.slice.call(document.querySelectorAll('.proj'));
  var activeFilter = 'all';

  /* compute category counts directly from DOM so labels never drift */
  var countsByCat = { all: allProjects.length };
  groups.forEach(function (g) {
    countsByCat[g.getAttribute('data-cat')] = g.querySelectorAll('.proj').length;
  });
  if (filterBar) {
    Array.prototype.forEach.call(filterBar.querySelectorAll('.filter'), function (btn) {
      var cat = btn.getAttribute('data-filter');
      var span = btn.querySelector('span');
      if (span && countsByCat[cat] !== undefined) {
        span.textContent = countsByCat[cat];
      }
    });
  }

  function applyProjectFilters() {
    var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
    if (searchClear) searchClear.hidden = !q;

    var shownTotal = 0;
    groups.forEach(function (g) {
      var cat = g.getAttribute('data-cat');
      var catMatch = activeFilter === 'all' || cat === activeFilter;
      var visibleInGroup = 0;

      Array.prototype.forEach.call(g.querySelectorAll('.proj'), function (item) {
        var text = item.textContent.toLowerCase();
        var match = catMatch && (!q || text.indexOf(q) !== -1);
        item.hidden = !match;
        if (match) {
          visibleInGroup += 1;
          shownTotal += 1;
        }
      });
      g.hidden = visibleInGroup === 0;
    });

    if (resultCount) {
      resultCount.textContent =
        'Showing ' + shownTotal + ' of ' + allProjects.length + ' projects';
    }
    if (emptyState) {
      emptyState.hidden = shownTotal > 0;
    }
  }

  if (filterBar) {
    filterBar.addEventListener('click', function (e) {
      var btn = e.target.closest('.filter');
      if (!btn) return;
      activeFilter = btn.getAttribute('data-filter');
      Array.prototype.forEach.call(filterBar.querySelectorAll('.filter'), function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      applyProjectFilters();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', applyProjectFilters);
    document.addEventListener('keydown', function (e) {
      if (
        e.key === '/' &&
        document.activeElement !== searchInput &&
        !/input|textarea|select/i.test(document.activeElement.tagName)
      ) {
        e.preventDefault();
        searchInput.focus();
      }
    });
  }

  if (searchClear) {
    searchClear.addEventListener('click', function () {
      searchInput.value = '';
      applyProjectFilters();
      searchInput.focus();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      activeFilter = 'all';
      if (searchInput) searchInput.value = '';
      if (filterBar) {
        Array.prototype.forEach.call(filterBar.querySelectorAll('.filter'), function (b) {
          b.setAttribute('aria-pressed', b.getAttribute('data-filter') === 'all' ? 'true' : 'false');
        });
      }
      applyProjectFilters();
    });
  }

  applyProjectFilters();

  /* ---------- publication year filter & 3D flip cards ---------- */
  var pubFilterBar = document.getElementById('pubFilters');
  var pubYearGroups = Array.prototype.slice.call(document.querySelectorAll('.pub-year-group'));
  if (pubFilterBar) {
    pubFilterBar.addEventListener('click', function (e) {
      var btn = e.target.closest('.filter');
      if (!btn) return;
      var yr = btn.getAttribute('data-year');
      Array.prototype.forEach.call(pubFilterBar.querySelectorAll('.filter'), function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      pubYearGroups.forEach(function (g) {
        g.hidden = !(yr === 'all' || g.getAttribute('data-year') === yr);
      });
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('.pub[data-flip]'), function (card) {
    function toggleFlip() {
      var flipped = card.classList.toggle('is-flipped');
      card.setAttribute('aria-expanded', flipped ? 'true' : 'false');
    }
    card.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      toggleFlip();
    });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleFlip();
      }
    });
  });

  /* ---------- copy buttons ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (btn) {
    btn.addEventListener('click', function () {
      var val = btn.getAttribute('data-copy');
      var msg = btn.getAttribute('data-copy-msg') || 'Copied to clipboard';
      copyText(val, msg);
    });
  });

  /* ---------- clickable phone link without displaying the number ---------- */
  var phoneLink = document.getElementById('phoneLink');
  if (phoneLink) {
    var tel = ['+91', '85490', '22928'].join('');
    phoneLink.setAttribute('href', 'tel:' + tel);
  }
})();
