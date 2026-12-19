/* Kapil Pidhwani (kapilpidhwani.in) - Shared Dual-Mode Playbook Script */
/* Deisgned by Kapil Pidhwani: Zero-dependency playbook controller for progress bar, TOC spy, SVG hub comets, copy buttons, tabs, checklist, and HTML slide deck (ceiling: 1 deck + <=4 widgets per page; upgrade path: ES modules if widget count grows). */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 1. Reading progress bar ---------- */
  var progressFill = document.querySelector('.pb-progress-fill');
  function updateProgress() {
    if (!progressFill || root.classList.contains('pb-fullscreen')) return;
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
    progressFill.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
  }
  if (progressFill) {
    var progTick = false;
    window.addEventListener('scroll', function () {
      if (progTick) return;
      progTick = true;
      requestAnimationFrame(function () {
        progTick = false;
        updateProgress();
      });
    }, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();
  }

  /* ---------- 2. Sticky TOC scroll-spy ---------- */
  var tocLinks = Array.from(document.querySelectorAll('.pb-toc-list a[href^="#"]'));
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var secMap = [];
    tocLinks.forEach(function (link) {
      var id = link.getAttribute('href').slice(1);
      var el = document.getElementById(id);
      if (el) secMap.push({ el: el, link: link });
    });

    var setActiveToc = function (id) {
      tocLinks.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('href') === '#' + id);
      });
    };

    var tocObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          setActiveToc(entry.target.id);
        }
      });
    }, { rootMargin: '-12% 0px -70% 0px', threshold: 0 });

    secMap.forEach(function (item) {
      tocObs.observe(item.el);
    });
    window.addEventListener('scroll', function () {
      if (window.scrollY < 160 && secMap[0]) setActiveToc(secMap[0].el.id);
    }, { passive: true });
    if (secMap[0]) setActiveToc(secMap[0].el.id);
  }

  /* ---------- 3. Copy buttons (Law 2 pulse + Law 4 blur crossfade) ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch (e) {}
    document.body.removeChild(ta);
  }

  document.querySelectorAll('[data-copy-target]').forEach(function (btn) {
    var timer = null;
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var targetId = btn.getAttribute('data-copy-target');
      var targetEl = document.getElementById(targetId);
      if (!targetEl) return;
      var text = targetEl.innerText || targetEl.textContent || '';
      var labelEl = btn.querySelector('[data-copy-label]');
      var origLabel = btn.getAttribute('data-copy-default') || (labelEl ? labelEl.textContent : 'Copy');
      btn.setAttribute('data-copy-default', origLabel);

      copyText(text).then(function () {
        btn.classList.add('is-copied');
        btn.classList.remove('is-pulsing');
        void btn.offsetWidth;
        if (!reduceMotion.matches) btn.classList.add('is-pulsing');
        if (labelEl) labelEl.textContent = 'Copied';
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.classList.remove('is-copied', 'is-pulsing');
          if (labelEl) labelEl.textContent = origLabel;
        }, 1800);
      });
    });
  });

  /* ---------- 4. Animated SVG hub-and-spoke comet diagram ---------- */
  var activeHubs = [];
  var hubUid = 0;

  function makeOrthoPath(slot, nr, cr, box, isMob) {
    var r = 14;
    var nx = nr.left - box.left + nr.width / 2;
    var ny = nr.top - box.top + nr.height / 2;
    var nLeft = nr.left - box.left;
    var nRight = nr.right - box.left;
    var nTop = nr.top - box.top;
    var nBottom = nr.bottom - box.top;

    var cx = cr.left - box.left + cr.width / 2;
    var cy = cr.top - box.top + cr.height / 2;
    var cLeft = cr.left - box.left;
    var cRight = cr.right - box.left;
    var cTop = cr.top - box.top;
    var cBottom = cr.bottom - box.top;

    if (isMob) {
      if (slot === 'top-mid') {
        return 'M ' + cx.toFixed(1) + ' ' + nBottom.toFixed(1) + ' L ' + cx.toFixed(1) + ' ' + cTop.toFixed(1);
      }
      if (slot === 'top-left' || slot === 'top-right') {
        var sxT = cx > nx ? 1 : -1;
        var midYT = nBottom + (cTop - nBottom) * 0.5;
        var txT = cx - sxT * 20;
        var radT = Math.min(r, Math.abs(midYT - nBottom) * 0.45, Math.abs(txT - nx) * 0.45);
        return 'M ' + nx.toFixed(1) + ' ' + nBottom.toFixed(1) + ' L ' + nx.toFixed(1) + ' ' + (midYT - radT).toFixed(1) + ' Q ' + nx.toFixed(1) + ' ' + midYT.toFixed(1) + ' ' + (nx + sxT * radT).toFixed(1) + ' ' + midYT.toFixed(1) + ' L ' + (txT - sxT * radT).toFixed(1) + ' ' + midYT.toFixed(1) + ' Q ' + txT.toFixed(1) + ' ' + midYT.toFixed(1) + ' ' + txT.toFixed(1) + ' ' + (midYT + radT).toFixed(1) + ' L ' + txT.toFixed(1) + ' ' + cTop.toFixed(1);
      }
      if (slot === 'mob-bot-1' || slot === 'mob-bot-2') {
        var sxB = cx > nx ? 1 : -1;
        var midYB = nTop - (nTop - cBottom) * 0.5;
        var txB = cx - sxB * 20;
        var radB = Math.min(r, Math.abs(nTop - midYB) * 0.45, Math.abs(txB - nx) * 0.45);
        return 'M ' + nx.toFixed(1) + ' ' + nTop.toFixed(1) + ' L ' + nx.toFixed(1) + ' ' + (midYB + radB).toFixed(1) + ' Q ' + nx.toFixed(1) + ' ' + midYB.toFixed(1) + ' ' + (nx + sxB * radB).toFixed(1) + ' ' + midYB.toFixed(1) + ' L ' + (txB - sxB * radB).toFixed(1) + ' ' + midYB.toFixed(1) + ' Q ' + txB.toFixed(1) + ' ' + midYB.toFixed(1) + ' ' + txB.toFixed(1) + ' ' + (midYB - radB).toFixed(1) + ' L ' + txB.toFixed(1) + ' ' + cBottom.toFixed(1);
      }
      var isLeftM = slot === 'mob-bot-3';
      var railX = isLeftM ? 8 : box.width - 8;
      var startXM = isLeftM ? nLeft : nRight;
      var endXM = isLeftM ? cLeft : cRight;
      var dirM = isLeftM ? -1 : 1;
      var radM = 10;
      return 'M ' + startXM.toFixed(1) + ' ' + ny.toFixed(1) + ' L ' + (railX - dirM * radM).toFixed(1) + ' ' + ny.toFixed(1) + ' Q ' + railX.toFixed(1) + ' ' + ny.toFixed(1) + ' ' + railX.toFixed(1) + ' ' + (ny - radM).toFixed(1) + ' L ' + railX.toFixed(1) + ' ' + (cy + radM).toFixed(1) + ' Q ' + railX.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + (railX - dirM * radM).toFixed(1) + ' ' + cy.toFixed(1) + ' L ' + endXM.toFixed(1) + ' ' + cy.toFixed(1);
    }

    if (slot === 'left') return 'M ' + nRight.toFixed(1) + ' ' + cy.toFixed(1) + ' L ' + cLeft.toFixed(1) + ' ' + cy.toFixed(1);
    if (slot === 'right') return 'M ' + nLeft.toFixed(1) + ' ' + cy.toFixed(1) + ' L ' + cRight.toFixed(1) + ' ' + cy.toFixed(1);
    if (slot === 'bot-mid') return 'M ' + cx.toFixed(1) + ' ' + nTop.toFixed(1) + ' L ' + cx.toFixed(1) + ' ' + cBottom.toFixed(1);

    if (slot === 'top-left' || slot === 'top-right') {
      var isLeft = slot === 'top-left';
      var sx = isLeft ? 1 : -1;
      var startX = isLeft ? nRight : nLeft;
      var tx = cx - sx * 24;
      var rad = Math.min(r, Math.abs(tx - startX) * 0.45, Math.abs(cTop - ny) * 0.45);
      return 'M ' + startX.toFixed(1) + ' ' + ny.toFixed(1) + ' L ' + (tx - sx * rad).toFixed(1) + ' ' + ny.toFixed(1) + ' Q ' + tx.toFixed(1) + ' ' + ny.toFixed(1) + ' ' + tx.toFixed(1) + ' ' + (ny + rad).toFixed(1) + ' L ' + tx.toFixed(1) + ' ' + cTop.toFixed(1);
    }

    var isLeftB = slot === 'bot-left';
    var sx2 = isLeftB ? 1 : -1;
    var midY = cBottom + (nTop - cBottom) * 0.48;
    var tx2 = cx - sx2 * 26;
    var rad2 = Math.min(r, Math.abs(nTop - midY) * 0.45, Math.abs(tx2 - nx) * 0.45);
    return 'M ' + nx.toFixed(1) + ' ' + nTop.toFixed(1) + ' L ' + nx.toFixed(1) + ' ' + (midY + rad2).toFixed(1) + ' Q ' + nx.toFixed(1) + ' ' + midY.toFixed(1) + ' ' + (nx + sx2 * rad2).toFixed(1) + ' ' + midY.toFixed(1) + ' L ' + (tx2 - sx2 * rad2).toFixed(1) + ' ' + midY.toFixed(1) + ' Q ' + tx2.toFixed(1) + ' ' + midY.toFixed(1) + ' ' + tx2.toFixed(1) + ' ' + (midY - rad2).toFixed(1) + ' L ' + tx2.toFixed(1) + ' ' + cBottom.toFixed(1);
  }

  document.querySelectorAll('[data-pb-hub]').forEach(function (canvas) {
    var svg = canvas.querySelector('.pb-hub-svg');
    var center = canvas.querySelector('.pb-hub-center');
    var caption = canvas.parentElement ? canvas.parentElement.querySelector('[data-pb-hub-caption]') : null;
    if (!svg || !center) return;

    var state = { canvas: canvas, items: [], hoveredId: null, selectedId: null, visible: true };
    activeHubs.push(state);

    function setCaption(id) {
      if (!caption) return;
      caption.textContent = '';
      var strong = document.createElement('strong');
      var span = document.createElement('span');
      if (!id) {
        strong.textContent = 'Tasks (center hub)';
        span.textContent = 'Hover or select any node to trace its link into Tasks.';
      } else {
        var el = canvas.querySelector('[data-node-id="' + id + '"]');
        if (!el) return;
        strong.textContent = el.getAttribute('data-node-title') || id;
        span.textContent = el.getAttribute('data-node-desc') || '';
      }
      caption.appendChild(strong);
      caption.appendChild(span);
    }

    function applyHot() {
      var id = state.hoveredId || state.selectedId;
      var isAll = id === 'tasks';
      canvas.classList.toggle('center-warm', Boolean(id));
      state.items.forEach(function (it) {
        it.basePath.classList.toggle('is-hot', Boolean(isAll || (id && it.id === id)));
      });
      canvas.querySelectorAll('.pb-hub-node').forEach(function (n) {
        n.classList.toggle('is-selected', n.getAttribute('data-node-id') === state.selectedId);
      });
      setCaption(id);
    }

    function draw() {
      var box = canvas.getBoundingClientRect();
      if (box.width < 40 || box.height < 40) return;
      var isMob = window.innerWidth <= 767;
      var cr = center.getBoundingClientRect();
      var nodes = Array.from(canvas.querySelectorAll('.pb-hub-node')).filter(function (n) {
        var r = n.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });

      svg.setAttribute('viewBox', '0 0 ' + box.width.toFixed(1) + ' ' + box.height.toFixed(1));
      svg.innerHTML = '';
      var ns = 'http://www.w3.org/2000/svg';
      var defs = document.createElementNS(ns, 'defs');
      svg.appendChild(defs);

      var items = [];
      nodes.forEach(function (node, idx) {
        var id = node.getAttribute('data-node-id');
        var slot = isMob ? (node.getAttribute('data-mob-slot') || node.getAttribute('data-slot')) : node.getAttribute('data-slot');
        var d = makeOrthoPath(slot, node.getBoundingClientRect(), cr, box, isMob);

        var base = document.createElementNS(ns, 'path');
        base.setAttribute('d', d);
        base.setAttribute('class', 'pb-hub-track-base');
        svg.appendChild(base);

        var totalLen = Math.max(36, base.getTotalLength());
        var gradId = 'pb-hg-' + (++hubUid);
        var grad = document.createElementNS(ns, 'linearGradient');
        grad.setAttribute('id', gradId);
        grad.setAttribute('gradientUnits', 'userSpaceOnUse');

        var s0 = document.createElementNS(ns, 'stop');
        s0.setAttribute('offset', '0%');
        s0.setAttribute('stop-opacity', '0');
        var s1 = document.createElementNS(ns, 'stop');
        s1.setAttribute('offset', '68%');
        s1.setAttribute('stop-opacity', '0.45');
        var s2 = document.createElementNS(ns, 'stop');
        s2.setAttribute('offset', '100%');
        s2.setAttribute('stop-opacity', '1');
        grad.appendChild(s0);
        grad.appendChild(s1);
        grad.appendChild(s2);
        defs.appendChild(grad);

        var trail = document.createElementNS(ns, 'path');
        trail.setAttribute('d', d);
        trail.setAttribute('class', 'pb-hub-comet-trail');
        trail.setAttribute('stroke', 'url(#' + gradId + ')');
        svg.appendChild(trail);

        var head = document.createElementNS(ns, 'circle');
        head.setAttribute('r', '2');
        head.setAttribute('class', 'pb-hub-comet-head');
        svg.appendChild(head);

        items.push({
          id: id,
          basePath: base,
          trail: trail,
          head: head,
          grad: grad,
          stops: [s0, s1, s2],
          totalLen: totalLen,
          phase: (idx * 0.23) % 1.45,
          cycle: 1.48 + (idx % 3) * 0.16,
          speed: 0.30 + (idx % 4) * 0.03
        });
      });

      state.items = items;
      applyHot();
    }

    canvas.addEventListener('pointerover', function (e) {
      var t = e.target.closest('[data-node-id]');
      if (t) {
        state.hoveredId = t.getAttribute('data-node-id');
        applyHot();
      }
    });
    canvas.addEventListener('pointerleave', function () {
      state.hoveredId = null;
      applyHot();
    });
    canvas.addEventListener('click', function (e) {
      var t = e.target.closest('[data-node-id]');
      if (!t) return;
      var id = t.getAttribute('data-node-id');
      state.selectedId = state.selectedId === id ? null : id;
      applyHot();
    });

    if ('ResizeObserver' in window) {
      new ResizeObserver(function () { requestAnimationFrame(draw); }).observe(canvas);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        state.visible = Boolean(entries[0] && entries[0].isIntersecting);
      }, { threshold: 0.05 }).observe(canvas);
    }
    window.addEventListener('resize', function () { requestAnimationFrame(draw); }, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { requestAnimationFrame(draw); });
    }
    setTimeout(draw, 80);
  });

  if (activeHubs.length) {
    var lastTs = performance.now();
    var tickComets = function (now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      var reduced = reduceMotion.matches;

      activeHubs.forEach(function (hub) {
        if (!hub.items.length || !hub.visible || hub.canvas.offsetParent === null) return;
        var activeId = hub.hoveredId || hub.selectedId;
        var allHot = activeId === 'tasks';

        hub.items.forEach(function (it) {
          if (reduced) {
            it.trail.style.opacity = '0';
            it.head.style.opacity = '0';
            return;
          }
          var hot = allHot || (activeId && it.id === activeId);
          it.phase = (it.phase + it.speed * (hot ? 1.55 : 1) * dt) % it.cycle;
          if (it.phase > 1) {
            it.trail.style.opacity = '0';
            it.head.style.opacity = '0';
            return;
          }
          var u = it.phase;
          var eased = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          var env = Math.min(1, u / 0.14) * Math.min(1, (1 - u) / 0.16);
          var cometLen = Math.min(54, it.totalLen * 0.42);
          var headDist = eased * it.totalLen;
          var tailDist = Math.max(0, headDist - cometLen);
          var segLen = Math.max(1, headDist - tailDist);

          it.trail.setAttribute('stroke-dasharray', segLen.toFixed(1) + ' ' + (it.totalLen + 100).toFixed(1));
          it.trail.setAttribute('stroke-dashoffset', (-tailDist).toFixed(1));

          var pTail = it.basePath.getPointAtLength(tailDist);
          var pHead = it.basePath.getPointAtLength(headDist);
          it.grad.setAttribute('x1', pTail.x.toFixed(1));
          it.grad.setAttribute('y1', pTail.y.toFixed(1));
          it.grad.setAttribute('x2', pHead.x.toFixed(1));
          it.grad.setAttribute('y2', pHead.y.toFixed(1));

          var color = hot ? '#7fb389' : '#d4d4d8';
          var baseOp = hot ? 0.92 : (activeId ? 0.18 : 0.48);
          it.stops.forEach(function (st) { st.setAttribute('stop-color', color); });

          it.trail.setAttribute('stroke-width', hot ? '2.1' : '1.5');
          it.trail.style.opacity = (env * baseOp).toFixed(3);
          it.head.setAttribute('cx', pHead.x.toFixed(1));
          it.head.setAttribute('cy', pHead.y.toFixed(1));
          it.head.setAttribute('r', hot ? '2.4' : '1.7');
          it.head.setAttribute('fill', color);
          it.head.style.opacity = (env * Math.min(1, baseOp + 0.18)).toFixed(3);
        });
      });
      requestAnimationFrame(tickComets);
    };
    requestAnimationFrame(tickComets);
  }

  /* ---------- 5. Interactive tabs ---------- */
  document.querySelectorAll('[data-pb-tabs]').forEach(function (group) {
    var tabs = Array.from(group.querySelectorAll('[role="tab"]'));
    var panels = Array.from(group.querySelectorAll('[role="tabpanel"]'));

    function activate(tab) {
      var panelId = tab.getAttribute('aria-controls');
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.setAttribute('tabindex', on ? '0' : '-1');
      });
      panels.forEach(function (p) {
        p.hidden = p.id !== panelId;
      });
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { activate(tab); });
      tab.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          var next = tabs[(i + 1) % tabs.length];
          next.focus();
          activate(next);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          var prev = tabs[(i - 1 + tabs.length) % tabs.length];
          prev.focus();
          activate(prev);
        }
      });
    });
  });

  /* ---------- 6. Synced audit checklist (blog + slide 2) ---------- */
  var auditKey = document.body.getAttribute('data-audit-storage');
  var auditTotal = parseInt(document.body.getAttribute('data-audit-total') || '0', 10);
  var auditRows = Array.from(document.querySelectorAll('[data-audit-item]'));
  if (auditKey && auditRows.length) {
    var checkedSet = new Set();
    try {
      var saved = JSON.parse(localStorage.getItem(auditKey) || '[]');
      if (Array.isArray(saved)) saved.forEach(function (id) { checkedSet.add(String(id)); });
    } catch (e) {}

    var syncAuditUI = function () {
      var count = checkedSet.size;
      var total = auditTotal || 15;
      auditRows.forEach(function (row) {
        var id = String(row.getAttribute('data-audit-item'));
        var on = checkedSet.has(id);
        row.classList.toggle('is-checked', on);
        row.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      document.querySelectorAll('[data-audit-score]').forEach(function (el) {
        el.textContent = count + ' / ' + total;
      });
      document.querySelectorAll('[data-audit-score-words]').forEach(function (el) {
        el.textContent = count + ' of ' + total + ' completed.';
      });
      var msgEl = document.getElementById('final-score-message');
      if (msgEl) {
        if (count === total) {
          msgEl.textContent = 'All 15 fixes are complete. Keep the weekly habit loop running to compound profile views.';
        } else if (count >= 10) {
          msgEl.textContent = 'Strong foundation. Finish the remaining ' + (total - count) + ' items to lock in full readiness.';
        } else {
          msgEl.textContent = 'Block 45 focused minutes today. Review your unchecked items, run the 5 AI prompts, and update each section.';
        }
      }
    };

    auditRows.forEach(function (row) {
      row.addEventListener('click', function () {
        var id = String(row.getAttribute('data-audit-item'));
        if (checkedSet.has(id)) checkedSet.delete(id);
        else checkedSet.add(id);
        try {
          localStorage.setItem(auditKey, JSON.stringify(Array.from(checkedSet)));
        } catch (e) {}
        syncAuditUI();
      });
    });

    syncAuditUI();
  }

  /* ---------- 7. Embedded HTML presentation deck + fullscreen ---------- */
  var deckEl = document.getElementById('slides');
  var slides = deckEl ? Array.from(deckEl.querySelectorAll('.pb-slide')) : [];
  var dots = deckEl ? Array.from(deckEl.querySelectorAll('[data-slide-dot]')) : [];
  var prevBtn = document.getElementById('btn-prev-slide');
  var nextBtn = document.getElementById('btn-next-slide');
  var nextLabel = document.getElementById('next-btn-label');
  var counterEl = document.getElementById('slide-counter-badge');
  var fsBtn = document.getElementById('btn-fullscreen');
  var fsLabel = document.getElementById('fullscreen-label');
  var stageEl = document.getElementById('slide-stage');
  var currentSlide = 0;

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function showSlide(idx, opts) {
    if (!slides.length) return;
    currentSlide = Math.max(0, Math.min(slides.length - 1, idx));
    slides.forEach(function (s, i) {
      s.classList.toggle('is-active', i === currentSlide);
    });
    dots.forEach(function (d, i) {
      d.classList.toggle('is-current', i === currentSlide);
      d.classList.toggle('is-done', i < currentSlide);
      d.setAttribute('aria-current', i === currentSlide ? 'step' : 'false');
    });
    if (prevBtn) prevBtn.disabled = currentSlide === 0;
    if (nextBtn) nextBtn.disabled = currentSlide === slides.length - 1;
    if (nextLabel) nextLabel.textContent = currentSlide === slides.length - 1 ? 'Done' : 'Next';
    if (counterEl) counterEl.textContent = pad2(currentSlide + 1) + ' / ' + pad2(slides.length);
    if (stageEl && root.classList.contains('pb-fullscreen')) stageEl.scrollTop = 0;
    if (opts && opts.updateHash) {
      try {
        history.replaceState(null, '', '#slide-' + (currentSlide + 1));
      } catch (e) {}
    }
    if (opts && opts.scrollIntoView && deckEl && !root.classList.contains('pb-fullscreen')) {
      deckEl.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    }
  }

  var fsIdleTimer = null;
  function bumpFsControls() {
    if (!root.classList.contains('pb-fullscreen')) return;
    root.classList.remove('pb-fs-idle');
    clearTimeout(fsIdleTimer);
    fsIdleTimer = setTimeout(function () {
      if (root.classList.contains('pb-fullscreen')) root.classList.add('pb-fs-idle');
    }, 1800);
  }

  function setFullscreen(on) {
    if (!deckEl) return;
    var active = Boolean(on);
    root.classList.toggle('pb-fullscreen', active);
    if (fsLabel) fsLabel.textContent = active ? 'Exit' : 'Full screen';
    if (fsBtn) {
      fsBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      fsBtn.setAttribute('aria-label', active ? 'Exit full screen' : 'Enter full screen');
      var ic = fsBtn.querySelector('i.ph');
      if (ic) ic.className = active ? 'ph ph-x' : 'ph ph-arrows-out-simple';
    }
    if (prevBtn) prevBtn.setAttribute('aria-label', 'Previous slide');
    if (nextBtn) nextBtn.setAttribute('aria-label', 'Next slide');
    if (active) {
      bumpFsControls();
    } else {
      clearTimeout(fsIdleTimer);
      root.classList.remove('pb-fs-idle');
      updateProgress();
    }
  }

  ['pointermove', 'mousemove', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, bumpFsControls, { passive: true });
  });

  if (slides.length) {
    if (prevBtn) prevBtn.addEventListener('click', function () { showSlide(currentSlide - 1, { updateHash: root.classList.contains('pb-fullscreen') }); });
    if (nextBtn) nextBtn.addEventListener('click', function () { showSlide(currentSlide + 1, { updateHash: root.classList.contains('pb-fullscreen') }); });
    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        var idx = parseInt(dot.getAttribute('data-slide-dot') || '0', 10);
        showSlide(idx, { updateHash: root.classList.contains('pb-fullscreen') });
      });
    });

    document.querySelectorAll('[data-go-slide]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
        var idx = parseInt(btn.getAttribute('data-go-slide') || '0', 10);
        showSlide(idx, { scrollIntoView: true, updateHash: true });
      });
    });

    document.querySelectorAll('[data-open-deck-fullscreen]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
        var start = btn.getAttribute('data-start-slide');
        if (start !== null) showSlide(parseInt(start, 10) || 0, {});
        setFullscreen(true);
      });
    });

    if (fsBtn) {
      fsBtn.addEventListener('click', function () {
        setFullscreen(!root.classList.contains('pb-fullscreen'));
      });
    }

    // Touch swipe on stage (48px threshold)
    if (stageEl) {
      var touchStartX = 0;
      var touchStartY = 0;
      var touchInScroll = false;
      stageEl.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1) return;
        var wrap = e.target && e.target.closest ? e.target.closest('.pb-diag-wrap, .pb-cc') : null;
        touchInScroll = Boolean(wrap && (wrap.classList.contains('pb-cc') || wrap.scrollWidth > wrap.clientWidth + 4));
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });
      stageEl.addEventListener('touchend', function (e) {
        if (e.changedTouches.length !== 1 || touchInScroll) return;
        var dx = e.changedTouches[0].clientX - touchStartX;
        var dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          showSlide(dx < 0 ? currentSlide + 1 : currentSlide - 1, { updateHash: root.classList.contains('pb-fullscreen') });
        }
      }, { passive: true });
    }

    // Keyboard shortcuts (guarded against inputs and open modals)
    window.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) return;
      var searchOpen = document.getElementById('search-modal') && !document.getElementById('search-modal').hidden;
      var qrOpen = document.getElementById('qr-modal') && !document.getElementById('qr-modal').hidden;
      if (searchOpen || qrOpen) return;

      if (e.key === 'Escape' && root.classList.contains('pb-fullscreen')) {
        e.preventDefault();
        setFullscreen(false);
        return;
      }
      if ((e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setFullscreen(!root.classList.contains('pb-fullscreen'));
        return;
      }
      if (root.classList.contains('pb-fullscreen')) {
        if (e.key === ' ' && e.target && e.target.closest && e.target.closest('.pb-cc')) return;
        if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
          e.preventDefault();
          showSlide(currentSlide + 1, { updateHash: true });
        } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          showSlide(currentSlide - 1, { updateHash: true });
        } else if (e.key === 'Home') {
          e.preventDefault();
          showSlide(0, { updateHash: true });
        } else if (e.key === 'End') {
          e.preventDefault();
          showSlide(slides.length - 1, { updateHash: true });
        }
      } else if (deckEl && deckEl.contains(document.activeElement) && !document.activeElement.closest('[data-pb-tabs]')) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          showSlide(currentSlide + 1, {});
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          showSlide(currentSlide - 1, {});
        }
      }
    });

    // Deep links: ?slide=N&fullscreen=1&view=deck or #slide-N
    var params = new URLSearchParams(window.location.search);
    var initSlide = 0;
    var qSlide = parseInt(params.get('slide') || '0', 10);
    if (qSlide >= 1 && qSlide <= slides.length) initSlide = qSlide - 1;
    var hashMatch = (window.location.hash || '').match(/^#slide-(\d+)$/i);
    if (hashMatch) {
      var hNum = parseInt(hashMatch[1], 10);
      if (hNum >= 1 && hNum <= slides.length) initSlide = hNum - 1;
    }
    showSlide(initSlide, {});

    if (params.get('fullscreen') === '1' || params.get('view') === 'deck') {
      if (params.get('fullscreen') === '1') {
        setFullscreen(true);
      } else {
        setTimeout(function () {
          deckEl.scrollIntoView({ behavior: 'auto', block: 'start' });
        }, 60);
      }
    }
  }

  /* ---------- 7b. Interactive Command Center demo (Slide 14) ---------- */
  document.querySelectorAll('[data-pb-cc]').forEach(function (cc) {
    var ccTabs = Array.from(cc.querySelectorAll('[data-cc-tab]'));
    var ccPanels = Array.from(cc.querySelectorAll('[data-cc-panel]'));
    var toastEl = cc.querySelector('[data-cc-toast]');
    var toastTimer = null;

    function showToast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add('is-show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toastEl.classList.remove('is-show'); }, 1800);
    }

    function openCcTab(name) {
      ccTabs.forEach(function (t) {
        var on = t.getAttribute('data-cc-tab') === name;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      ccPanels.forEach(function (p) {
        p.hidden = p.getAttribute('data-cc-panel') !== name;
      });
    }

    ccTabs.forEach(function (t) {
      t.addEventListener('click', function () {
        openCcTab(t.getAttribute('data-cc-tab'));
      });
    });

    // Click engine rail shortcut on Home -> jump directly to Projects + select engine
    cc.querySelectorAll('[data-cc-jump-proj]').forEach(function (el) {
      el.addEventListener('click', function () {
        var pid = el.getAttribute('data-cc-jump-proj');
        openCcTab('Projects');
        selectProject(pid);
      });
    });

    // Home expandable action rows + Done buttons
    cc.querySelectorAll('[data-cc-expand]').forEach(function (rowMain) {
      rowMain.addEventListener('click', function (e) {
        if (e.target.closest('button')) return;
        var row = rowMain.closest('.pb-cc-row');
        var det = row ? row.querySelector('.pb-cc-row-detail') : null;
        if (!det) return;
        var willOpen = det.hidden;
        cc.querySelectorAll('[data-cc-panel="Home"] .pb-cc-row-detail').forEach(function (d) { d.hidden = true; });
        det.hidden = !willOpen;
      });
    });

    function updateCounts() {
      var openHub = cc.querySelectorAll('[data-cc-hub-row]:not(.is-done)').length;
      var openBoard = cc.querySelectorAll('[data-cc-task]:not(.is-done)').length;
      var hubBadge = cc.querySelector('[data-cc-count="Hub"]');
      var boardBadge = cc.querySelector('[data-cc-count="Board"]');
      if (hubBadge) hubBadge.textContent = String(openHub);
      if (boardBadge) boardBadge.textContent = String(openBoard);
    }

    cc.addEventListener('click', function (e) {
      var doneBtn = e.target.closest('[data-cc-resolve]');
      if (doneBtn) {
        var row = doneBtn.closest('.pb-cc-row');
        if (row) {
          var isDone = row.classList.toggle('is-done');
          doneBtn.classList.toggle('is-ok', isDone);
          doneBtn.textContent = isDone ? 'Done' : (doneBtn.getAttribute('data-cc-label') || 'Approve');
          updateCounts();
          showToast(isDone ? 'Cleared from queue' : 'Restored to queue');
        }
        return;
      }

      var chk = e.target.closest('[data-cc-check]');
      if (chk) {
        var trow = chk.closest('[data-cc-task]');
        if (trow) {
          var done = trow.classList.toggle('is-done');
          chk.setAttribute('aria-pressed', done ? 'true' : 'false');
          chk.innerHTML = done ? '<i class="ph ph-check" aria-hidden="true"></i>' : '';
          updateCounts();
          showToast(done ? 'Task completed' : 'Task reopened');
        }
      }
    });

    // Home quick @ai command bar adds a live task onto the Board + Home Focus list
    var cmdForm = cc.querySelector('[data-cc-cmd-form]');
    var cmdInput = cc.querySelector('[data-cc-cmd-input]');
    if (cmdForm && cmdInput) {
      cmdForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var val = cmdInput.value.trim();
        if (!val) return;
        var isAi = val.toLowerCase().indexOf('@ai') !== -1 || val.toLowerCase().indexOf('@me') === -1;
        var lane = val.toLowerCase().indexOf('@me') !== -1 ? '@me' : '@ai';
        var todoList = cc.querySelector('[data-cc-todo-list]');
        if (todoList) {
          var div = document.createElement('div');
          div.className = 'pb-cc-task-row';
          div.setAttribute('data-cc-task', '');
          div.setAttribute('data-cc-owner', lane);
          div.innerHTML =
            '<button type="button" class="pb-cc-check" data-cc-check aria-label="Toggle task" aria-pressed="false"></button>' +
            '<div class="pb-cc-row-text"><div class="pb-cc-row-title"></div><div class="pb-cc-row-meta">Added live &middot; Today</div></div>' +
            '<span class="pb-cc-pill ' + (isAi ? 'is-ai' : '') + '">' + lane + '</span>';
          div.querySelector('.pb-cc-row-title').textContent = val;
          todoList.insertBefore(div, todoList.firstChild);
        }
        cmdInput.value = '';
        updateCounts();
        showToast('Queued on Board (' + lane + ')');
      });
    }

    // Projects Master-Detail switcher + Active/Paused toggle
    var projBtns = Array.from(cc.querySelectorAll('[data-cc-proj-btn]'));
    var projViews = Array.from(cc.querySelectorAll('[data-cc-proj-view]'));
    function selectProject(pid) {
      projBtns.forEach(function (b) {
        b.classList.toggle('is-selected', b.getAttribute('data-cc-proj-btn') === pid);
      });
      projViews.forEach(function (v) {
        v.hidden = v.getAttribute('data-cc-proj-view') !== pid;
      });
    }
    projBtns.forEach(function (b) {
      b.addEventListener('click', function () { selectProject(b.getAttribute('data-cc-proj-btn')); });
    });
    cc.querySelectorAll('[data-cc-proj-toggle]').forEach(function (sw) {
      sw.addEventListener('click', function () {
        var on = sw.classList.toggle('is-on');
        sw.setAttribute('aria-pressed', on ? 'true' : 'false');
        var lbl = sw.querySelector('span');
        if (lbl) lbl.textContent = on ? 'Active' : 'Paused';
        var pid = sw.getAttribute('data-cc-proj-toggle');
        var pill = cc.querySelector('[data-cc-proj-pill="' + pid + '"]');
        if (pill) {
          pill.textContent = on ? 'Active' : 'Paused';
          pill.classList.toggle('is-ai', on);
        }
        showToast(on ? 'Automation enabled' : 'Automation paused');
      });
    });

    // Hub filter chips + search
    var hubFilter = 'all';
    var hubSearch = cc.querySelector('[data-cc-hub-search]');
    function applyHubFilter() {
      var q = (hubSearch ? hubSearch.value : '').trim().toLowerCase();
      cc.querySelectorAll('[data-cc-hub-row]').forEach(function (row) {
        var cat = row.getAttribute('data-cc-hub-cat') || '';
        var text = (row.textContent || '').toLowerCase();
        var matchCat = hubFilter === 'all' || cat === hubFilter;
        var matchQ = !q || text.indexOf(q) !== -1;
        row.hidden = !(matchCat && matchQ);
      });
    }
    cc.querySelectorAll('[data-cc-hub-filter]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        hubFilter = chip.getAttribute('data-cc-hub-filter') || 'all';
        cc.querySelectorAll('[data-cc-hub-filter]').forEach(function (c) { c.classList.toggle('is-active', c === chip); });
        applyHubFilter();
      });
    });
    if (hubSearch) hubSearch.addEventListener('input', applyHubFilter);

    // Board owner filter chips
    cc.querySelectorAll('[data-cc-board-filter]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var f = chip.getAttribute('data-cc-board-filter') || 'all';
        cc.querySelectorAll('[data-cc-board-filter]').forEach(function (c) { c.classList.toggle('is-active', c === chip); });
        cc.querySelectorAll('[data-cc-task]').forEach(function (row) {
          var own = row.getAttribute('data-cc-owner') || '';
          row.hidden = !(f === 'all' || own === f);
        });
      });
    });

    updateCounts();
  });

  /* ---------- 8. Single runnable self-check ---------- */
  window.__verifyPlaybookDeck = function () {
    var bodyText = document.body.innerText || '';
    var hasDash = bodyText.indexOf('\u2014') !== -1 || bodyText.indexOf('\u2013') !== -1;
    var okSlides = slides.length > 0 && slides.length === dots.length;
    var okActive = deckEl ? deckEl.querySelectorAll('.pb-slide.is-active').length === 1 : true;
    var okCopy = Array.from(document.querySelectorAll('[data-copy-target]')).every(function (b) {
      return Boolean(document.getElementById(b.getAttribute('data-copy-target')));
    });
    console.assert(!hasDash, 'Playbook must contain zero em or en dashes');
    console.assert(okSlides, 'Slides and progress dots must match', slides.length, dots.length);
    console.assert(okActive, 'Exactly one slide must be active');
    console.assert(okCopy, 'Every copy button must reference an existing target ID');
    return {
      ok: !hasDash && okSlides && okActive && okCopy,
      slides: slides.length,
      currentSlide: currentSlide + 1,
      fullscreen: root.classList.contains('pb-fullscreen'),
      tocLinks: tocLinks.length,
      hubs: activeHubs.length
    };
  };
  window.__verifyPlaybookDeck();
})();
