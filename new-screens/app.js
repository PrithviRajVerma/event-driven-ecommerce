// Progressive enhancement for Kinetic Goods static HTML screens
(() => {
  const drawer = document.getElementById('cart-drawer');
  let lastTrigger = null;

  const openDrawer = (trigger) => {
    if (!drawer) return;
    lastTrigger = trigger || document.activeElement;
    drawer.hidden = false;
    const closeBtn = drawer.querySelector('[data-close-drawer]');
    if (closeBtn) closeBtn.focus();
  };

  const closeDrawer = () => {
    if (!drawer) return;
    drawer.hidden = true;
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  };

  document.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-open-drawer]');
    if (openBtn) {
      e.preventDefault();
      openDrawer(openBtn);
      return;
    }
    if (e.target.closest('[data-close-drawer]') || e.target === drawer) {
      closeDrawer();
      return;
    }
    const stepBtn = e.target.closest('[data-step]');
    if (stepBtn) {
      const wrap = stepBtn.closest('.stepper');
      const valEl = wrap && wrap.querySelector('[data-qty]');
      if (valEl) {
        const cur = parseInt(valEl.textContent || '1', 10);
        const delta = stepBtn.dataset.step === 'up' ? 1 : -1;
        valEl.textContent = String(Math.max(1, Math.min(10, cur + delta)));
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer && !drawer.hidden) {
      closeDrawer();
    }
  });

  // Switcher tabs (ARIA + keyboard)
  document.querySelectorAll('[data-switch]').forEach((sw) => {
    const tabs = Array.from(sw.querySelectorAll('[role="tab"]'));
    const panels = Array.from(sw.querySelectorAll('[role="tabpanel"]'));
    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => {
        tabs.forEach((t, i) => {
          const active = i === idx;
          t.setAttribute('aria-selected', String(active));
          t.tabIndex = active ? 0 : -1;
          if (panels[i]) panels[i].hidden = !active;
        });
      });
    });
  });

  // Filter pills on catalog
  document.querySelectorAll('[data-filter-group]').forEach((group) => {
    group.addEventListener('click', (e) => {
      const btn = e.target.closest('[aria-pressed]');
      if (!btn) return;
      group.querySelectorAll('[aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      btn.setAttribute('aria-pressed', 'true');
    });
  });
})();
