/* 政久歯科醫院 オールオン4専門サイト：ページの動き */
(() => {
  'use strict';

  // data-reveal を付けた要素を、画面に入ったタイミングでふわっと表示する
  const revealTargets = document.querySelectorAll('main [data-reveal]');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-shown');
          revealObserver.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    revealTargets.forEach((element) => revealObserver.observe(element));
  } else {
    revealTargets.forEach((element) => element.classList.add('is-shown'));
  }

  // 実績数値：ブロックが画面に入ったとき、一度だけ0からカウントアップする
  const countTargets = [...document.querySelectorAll('[data-count-up]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (countTargets.length && !reducedMotion && 'IntersectionObserver' in window) {
    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const element = entry.target;
        countObserver.unobserve(element);
        const target = Number.parseInt(element.dataset.countValue || '0', 10);
        const suffix = element.dataset.countSuffix || '';
        const prefix = element.dataset.countPrefix || '';
        const duration = target >= 1000 ? 1800 : 1400;
        const startedAt = performance.now();
        const tick = (now) => {
          const progress = Math.min((now - startedAt) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          element.textContent = prefix + Math.round(target * eased).toLocaleString('ja-JP') + suffix;
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: .35 });
    countTargets.forEach((element) => {
      const suffix = element.dataset.countSuffix || '';
      element.textContent = (element.dataset.countPrefix || '') + '0' + suffix;
      countObserver.observe(element);
    });
  }

  // 追従ナビ：ファーストビューを過ぎたら表示（ファーストビューのない下層ページでは常に表示）
  const floatingNav = document.querySelector('[data-floating-nav]');
  const setNavVisible = (visible) => {
    if (!floatingNav) return;
    floatingNav.classList.toggle('is-visible', visible);
    floatingNav.inert = !visible;
  };

  const hero = document.querySelector('.first-view');
  if (floatingNav && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => setNavVisible(!entry.isIntersecting), {
      rootMargin: '-120px 0px 0px 0px',
    }).observe(hero);
  } else {
    setNavVisible(true);
  }

  // 下層ページ：専用ヘッダーのメニュー帯が画面外に出たら、PCの追従ヘッダーを表示する
  const subpageNav = document.querySelector('.sp-global-nav');
  if (floatingNav && subpageNav && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      floatingNav.classList.toggle('is-header-follow', !entry.isIntersecting && entry.boundingClientRect.top < 0);
    }).observe(subpageNav);
  }

  // 下層ページ目次：PCは開いた追従サイドバー、タブレット・スマホは折りたたみ追従バー
  const subpageToc = document.querySelector('.sp-toc details');
  if (subpageToc) {
    const compactToc = window.matchMedia('(max-width: 1000px)');
    const syncToc = () => {
      subpageToc.open = !compactToc.matches;
    };
    syncToc();
    compactToc.addEventListener?.('change', syncToc);
    subpageToc.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', () => {
        if (compactToc.matches) subpageToc.open = false;
      });
    });
  }

  // PCヘッダーのカテゴリメニュー：同時に1つだけ開き、外側クリックとEscで閉じる
  const headerDropdowns = [...document.querySelectorAll('.header-nav-group')];
  headerDropdowns.forEach((dropdown) => {
    dropdown.querySelector('summary')?.addEventListener('click', () => {
      headerDropdowns.forEach((other) => {
        if (other !== dropdown) other.removeAttribute('open');
      });
    });
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.header-nav-group')) {
      headerDropdowns.forEach((dropdown) => dropdown.removeAttribute('open'));
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') headerDropdowns.forEach((dropdown) => dropdown.removeAttribute('open'));
  });

  // 全画面メニュー：ヘッダーのハンバーガーと下部バーの「メニュー」から開く
  const siteMenu = document.getElementById('site-menu');
  if (siteMenu) {
    const setSiteMenuOpen = (open) => {
      siteMenu.classList.toggle('is-open', open);
      document.documentElement.classList.toggle('is-menu-open', open);
      document.querySelectorAll('[data-menu-open]').forEach((button) => button.setAttribute('aria-expanded', String(open)));
      if (open) siteMenu.querySelector('[data-menu-close]')?.focus();
    };
    document.addEventListener('click', (event) => {
      if (event.target.closest('[data-menu-open]')) setSiteMenuOpen(true);
      else if (event.target.closest('[data-menu-close]') || event.target.closest('#site-menu a')) setSiteMenuOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && siteMenu.classList.contains('is-open')) setSiteMenuOpen(false);
    });
  }

  // よくある質問：1件ずつ開閉
  document.querySelectorAll('[data-faq]').forEach((list) => {
    const items = [...list.querySelectorAll('.lp-faq-item')];
    const setOpen = (item, open) => {
      item.classList.toggle('is-open', open);
      item.querySelector('button').setAttribute('aria-expanded', String(open));
      item.querySelector('.lp-faq-answer').hidden = !open;
      item.querySelector('.lp-faq-icon').textContent = open ? '−' : '+';
    };
    items.forEach((item) => {
      item.querySelector('button').addEventListener('click', () => {
        const willOpen = !item.classList.contains('is-open');
        items.forEach((other) => setOpen(other, false));
        if (willOpen) setOpen(item, true);
      });
    });
  });

  // 症例スライド：矢印・丸ボタンで1症例ずつ送り、術前・術後の比較バーを動かす
  // 術前・術後の比較バー（症例が1件でも動くよう、送り操作とは別に初期化する）
  document.querySelectorAll('[data-case-compare]').forEach((compare) => {
    const input = compare.querySelector('input');
    if (!input) return;
    const update = () => compare.style.setProperty('--case-position', input.value + '%');
    input.addEventListener('input', update);
    update();
  });
  document.querySelectorAll('[data-case-slider]').forEach((slider) => {
    const viewport = slider.querySelector('[data-case-viewport]');
    const counter = slider.querySelector('[data-case-current]');
    const dots = [...slider.querySelectorAll('[data-case-dot]')];
    const total = dots.length;
    // 症例が1件のときは送り操作が不要（ドットも表示しない）
    if (!viewport || !total) return;
    const current = () => Math.round(viewport.scrollLeft / viewport.clientWidth);
    const goTo = (index) => {
      const next = (index + total) % total;
      viewport.scrollTo({ left: next * viewport.clientWidth, behavior: 'smooth' });
    };
    viewport.addEventListener('scroll', () => {
      const index = current();
      if (counter) counter.textContent = String(index + 1).padStart(2, '0');
      dots.forEach((dot, i) => (i === index ? dot.setAttribute('aria-current', 'true') : dot.removeAttribute('aria-current')));
    }, { passive: true });
    slider.querySelector('[data-case-prev]')?.addEventListener('click', () => goTo(current() - 1));
    slider.querySelector('[data-case-next]')?.addEventListener('click', () => goTo(current() + 1));
    dots.forEach((dot, i) => dot.addEventListener('click', () => goTo(i)));
  });

  // 症例一覧の絞り込み：治療部位・術式の組み合わせで表示を切り替える
  document.querySelectorAll('[data-case-filter]').forEach((filter) => {
    const items = [...document.querySelectorAll('[data-case-terms]')];
    const empty = filter.querySelector('.ma4-case-filter-empty');
    const rows = [...filter.querySelectorAll('[role="group"]')];
    const apply = () => {
      const selected = rows.map((row) => row.querySelector('[aria-pressed="true"]')?.dataset.filterValue || '').filter(Boolean);
      let shown = 0;
      items.forEach((item) => {
        const terms = item.dataset.caseTerms.split(' ');
        const match = selected.every((value) => terms.includes(value));
        item.hidden = !match;
        if (match) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    };
    rows.forEach((row) => {
      row.querySelectorAll('button').forEach((button) => {
        button.addEventListener('click', () => {
          row.querySelectorAll('button').forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
          apply();
        });
      });
    });
  });

  // バナースライド：矢印で1枚ずつ送る（端まで行ったら反対側の端へ戻る）
  document.querySelectorAll('.banner-carousel').forEach((carousel) => {
    const viewport = carousel.querySelector('[data-banner-viewport]');
    const prev = carousel.querySelector('[data-banner-prev]');
    const next = carousel.querySelector('[data-banner-next]');
    if (!viewport || !prev || !next) return;

    const step = () => {
      const slides = viewport.querySelectorAll('.banner-slide');
      if (slides.length < 2) return viewport.clientWidth;
      return slides[1].offsetLeft - slides[0].offsetLeft;
    };
    const maxScroll = () => viewport.scrollWidth - viewport.clientWidth;

    next.addEventListener('click', () => {
      const atEnd = viewport.scrollLeft >= maxScroll() - 2;
      viewport.scrollTo({ left: atEnd ? 0 : viewport.scrollLeft + step(), behavior: 'smooth' });
    });
    prev.addEventListener('click', () => {
      const atStart = viewport.scrollLeft <= 2;
      viewport.scrollTo({ left: atStart ? maxScroll() : viewport.scrollLeft - step(), behavior: 'smooth' });
    });
  });
})();
