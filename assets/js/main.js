/* ==========================================================================
   Nha Khoa Trồng Răng Sài Gòn — Interactive Behavior
   Implements modern-web-guidance patterns & fallbacks:
   - light-dismiss-a-dialog (closedby="any" + Safari click-outside fallback)
   - validate-input-after-interaction (:user-invalid + ARIA sync + fallback)
   ========================================================================== */

(() => {
  'use strict';

  /* 1. Sticky Header Scroll Shadow & Mobile Nav Toggle */
  const header = document.querySelector('.site-header');
  const navToggle = document.querySelector('.nav-toggle');
  const mainNav = document.querySelector('#primary-nav');

  if (header) {
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  if (navToggle && mainNav) {
    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      mainNav.classList.toggle('is-open', !expanded);
    });

    mainNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navToggle.setAttribute('aria-expanded', 'false');
        mainNav.classList.remove('is-open');
      });
    });
  }

  /* 1.5 Compact Single Floating Action Button Toggle */
  const fabToggle = document.querySelector('#fab-toggle');
  const fabMenu = document.querySelector('#fab-menu');

  if (fabToggle && fabMenu) {
    const closeFab = () => {
      fabToggle.setAttribute('aria-expanded', 'false');
      fabMenu.hidden = true;
    };

    fabToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = fabToggle.getAttribute('aria-expanded') === 'true';
      fabToggle.setAttribute('aria-expanded', String(!open));
      fabMenu.hidden = open;
    });

    fabMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeFab);
    });

    document.addEventListener('click', (e) => {
      if (!fabMenu.hidden && !e.target.closest('.floating-fab-wrap')) {
        closeFab();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !fabMenu.hidden) {
        closeFab();
        fabToggle.focus();
      }
    });
  }

  /* 1.8 Smooth Scroll-Triggered Reveal Animations Across All Sections */
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-reveal');

    // Automatically tag section headers, split panels, cards, ribbons, and forms with directional + staggered reveals
    document.querySelectorAll('.section-head, .section-head-row, .service-ribbon, .testimonial-spotlight').forEach((el) => {
      if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', 'up');
    });

    document.querySelectorAll('.dual-collage, .split-photo-frame, .doctors-lineup-frame, .booking-card').forEach((el) => {
      el.setAttribute('data-reveal', 'left');
    });

    document.querySelectorAll('.about-collage-grid > div:last-child, .split-feature > div:last-child, .map-column').forEach((el) => {
      el.setAttribute('data-reveal', 'right');
    });

    const staggerContainers = document.querySelectorAll(
      '.dental-grid, .ref-cards-grid-4, .conditions-grid, .stats-grid, .promo-banner-grid, .porcelain-grid, .doctors-roster, .rayface-pillars, .cases-grid, .testimonials-grid'
    );

    staggerContainers.forEach((grid) => {
      Array.from(grid.children).forEach((child, idx) => {
        child.setAttribute('data-reveal', 'zoom');
        child.style.setProperty('--reveal-delay', `${Math.min(idx % 4, 3) * 85}ms`);
      });
    });

    const revealEls = document.querySelectorAll('[data-reveal]');
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -45px 0px',
      }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* Horizontal process timeline */
  const processViewport = document.getElementById('process-viewport');

  if (processViewport) {
    const controls = processViewport.nextElementSibling;
    const progress = controls.querySelector('.process-progress');
    const range = controls.querySelector('.process-range');
    const previous = controls.querySelector('.process-prev');
    const next = controls.querySelector('.process-next');
    const steps = processViewport.querySelectorAll('.process-step');
    const formatStep = (step) => String(step).padStart(2, '0');

    const getPosition = () => {
      const stepWidth = steps[0].getBoundingClientRect().width;
      const visible = Math.max(1, Math.round(processViewport.clientWidth / stepWidth));
      const lastStart = Math.max(0, steps.length - visible);
      const first = Math.max(0, Math.min(lastStart, Math.round(processViewport.scrollLeft / stepWidth)));
      return { stepWidth, visible, lastStart, first };
    };

    const updateControls = () => {
      const { first, visible, lastStart } = getPosition();
      const last = Math.min(steps.length, first + visible);
      const visibleRange = `${formatStep(first + 1)}–${formatStep(last)} / ${formatStep(steps.length)}`;

      if (range.value !== visibleRange) range.value = visibleRange;
      progress.value = last;
      previous.setAttribute('aria-disabled', String(first === 0));
      next.setAttribute('aria-disabled', String(first === lastStart));
    };

    const moveTo = (index, { stepWidth, lastStart }) => {
      const target = Math.max(0, Math.min(index, lastStart));
      processViewport.scrollTo({
        left: target * stepWidth,
        behavior: prefersReducedMotion ? 'instant' : 'smooth',
      });
    };

    const movePage = (direction) => {
      const position = getPosition();
      moveTo(position.first + direction * position.visible, position);
    };

    previous.addEventListener('click', () => movePage(-1));
    next.addEventListener('click', () => movePage(1));
    processViewport.addEventListener('scroll', updateControls, { passive: true });
    window.addEventListener('resize', updateControls);

    processViewport.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const position = getPosition();
      const targets = {
        ArrowLeft: position.first - 1,
        ArrowRight: position.first + 1,
        Home: 0,
        End: position.lastStart,
      };
      moveTo(targets[event.key], position);
    });

    // Touch and trackpad retain native scrolling. Capture mouse drags for the timeline.
    let drag;
    processViewport.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;

      drag = { id: event.pointerId, x: event.clientX, start: processViewport.scrollLeft };
      processViewport.setPointerCapture(event.pointerId);
      processViewport.classList.add('is-dragging');
    });

    processViewport.addEventListener('pointermove', (event) => {
      if (event.pointerId !== drag?.id) return;
      processViewport.scrollLeft = drag.start + drag.x - event.clientX;
    });

    const finishDrag = (event) => {
      if (event.pointerId !== drag?.id) return;

      const position = getPosition();
      drag = undefined;
      processViewport.classList.remove('is-dragging');
      moveTo(position.first, position);
    };

    processViewport.addEventListener('pointerup', finishDrag);
    processViewport.addEventListener('pointercancel', finishDrag);
    processViewport.addEventListener('lostpointercapture', finishDrag);

    progress.max = steps.length;
    updateControls();
    controls.hidden = false;
  }

  /* 2. Porcelain Category Filter Tabs */
  const filterButtons = document.querySelectorAll('.filter-btn');
  const porcelainCards = document.querySelectorAll('.porcelain-card');

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      filterButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      porcelainCards.forEach((card) => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.hidden = !match;
        if (match) card.classList.add('is-revealed');
      });
    });
  });

  /* 4. Accessible Media Lightbox & YouTube Shorts Modal (<dialog closedby="any">) */
  const dialog = document.querySelector('#media-dialog');
  const dialogTitle = document.querySelector('#media-dialog-title');
  const dialogBody = document.querySelector('#media-dialog-body');

  const openVideoModal = (videoId, title, caption) => {
    if (!dialog || !dialogTitle || !dialogBody) return;
    dialogTitle.textContent = title || 'Cảm nhận khách hàng';
    dialogBody.replaceChildren();

    const wrap = document.createElement('div');
    wrap.className = 'dialog-video-wrap';

    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`;
    iframe.title = title || 'Video cảm nhận khách hàng';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    wrap.append(iframe);
    dialogBody.append(wrap);

    if (caption) {
      const p = document.createElement('p');
      p.className = 'dialog-caption';
      p.textContent = caption;
      dialogBody.append(p);
    }

    const link = document.createElement('a');
    link.href = `https://youtube.com/shorts/${encodeURIComponent(videoId)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'btn btn--primary btn--sm';
    link.textContent = 'Mở video trên YouTube';
    dialogBody.append(link);

    dialog.showModal();
  };

  if (dialog && dialogTitle && dialogBody) {
    // Mandatory fallback for browsers without closedby support (e.g. Safari)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const isInside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (isInside) return;
        dialog.close();
      });
    }

    dialog.addEventListener('close', () => {
      dialogBody.replaceChildren();
    });

    // Image lightbox triggers
    document.querySelectorAll('[data-lightbox-src]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const src = trigger.dataset.lightboxSrc;
        const title = trigger.dataset.lightboxTitle || 'Xem chi tiết';
        const caption = trigger.dataset.lightboxCaption || '';

        dialogTitle.textContent = title;
        dialogBody.replaceChildren();

        const img = document.createElement('img');
        img.src = src;
        img.alt = title;
        dialogBody.append(img);

        if (caption) {
          const p = document.createElement('p');
          p.className = 'dialog-caption';
          p.textContent = caption;
          dialogBody.append(p);
        }

        dialog.showModal();
      });
    });

    // Video testimonial triggers
    document.querySelectorAll('[data-video-id]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        openVideoModal(
          trigger.dataset.videoId,
          trigger.dataset.videoTitle,
          trigger.dataset.videoCaption
        );
      });
    });
  }

  /* 5. Featured Testimonial Spotlight Switcher ("What our Client Say" Pattern) */
  const testimonialsData = [
    {
      id: 'DrT_fWIQncg',
      img: 'assets/images/cam-nhan-01-1.png',
      name: 'CÔ NGỌC THÚY',
      title: '01 — Cô Ngọc Thúy',
      caption: 'Điều trị tủy, bọc sứ đúng lúc, chặn đứng nguy cơ mất răng',
      quote: '“Điều trị tủy, bọc sứ đúng lúc, chặn đứng nguy cơ mất răng — Trải nghiệm êm ái, bác sĩ tận tâm tại Nha Khoa Trồng Răng Sài Gòn.”',
      role: 'Khách hàng điều trị tủy & bọc răng sứ thẩm mỹ (Câu chuyện 01/04)',
    },
    {
      id: '91f2uKl8iGA',
      img: 'assets/images/cam-nhan-02-1.png',
      name: 'CÔ LINDA',
      title: '02 — Cô Linda',
      caption: 'Làm Implant thành công, cô chốt luôn răng sứ toàn hàm',
      quote: '“Làm Implant thành công, cô chốt luôn răng sứ toàn hàm — Ăn nhai chắc khỏe, nụ cười tự nhiên và rất hài lòng với đội ngũ bác sĩ.”',
      role: 'Khách hàng trồng răng Implant & răng sứ toàn hàm (Câu chuyện 02/04)',
    },
    {
      id: 'z4Z1HehRBLU',
      img: 'assets/images/cam-nhan-03-1.png',
      name: 'CÔ KIM ANH',
      title: '03 — Cô Kim Anh',
      caption: 'Bọc sứ giá rẻ, cái giá phải trả không chỉ là tiền bạc',
      quote: '“Bọc sứ giá rẻ, cái giá phải trả không chỉ là tiền bạc — Chọn đúng nha khoa chuyên sâu giúp khắc phục hoàn toàn biến chứng và tự tin trở lại.”',
      role: 'Khách hàng phục hình lại răng sứ thẩm mỹ chuẩn y khoa (Câu chuyện 03/04)',
    },
    {
      id: 'HB_FdT8sMsI',
      img: 'assets/images/cam-nhan-04-1.png',
      name: 'CHỊ XUÂN THẢO',
      title: '04 — Chị Xuân Thảo',
      caption: 'Răng sứ thẩm mỹ, tự tin nụ cười, khỏe đẹp toàn diện',
      quote: '“Răng sứ thẩm mỹ, tự tin nụ cười, khỏe đẹp toàn diện — Dáng răng mỏng nhẹ tự nhiên, hài hòa khuôn mặt và hoàn thiện nhanh chóng.”',
      role: 'Khách hàng làm răng sứ thẩm mỹ (Câu chuyện 04/04)',
    },
  ];

  let activeTestimonial = 0;
  const spotlightPlayBtn = document.querySelector('#spotlight-play-btn');
  const spotlightImg = document.querySelector('#spotlight-img');
  const spotlightQuote = document.querySelector('#spotlight-quote');
  const spotlightName = document.querySelector('#spotlight-name');
  const spotlightRole = document.querySelector('#spotlight-role');
  const spotlightWatchBtn = document.querySelector('#spotlight-watch-btn');
  const prevBtn = document.querySelector('#testimonial-prev');
  const nextBtn = document.querySelector('#testimonial-next');

  const renderSpotlight = (index) => {
    const item = testimonialsData[index];
    if (!item || !spotlightPlayBtn || !spotlightImg) return;
    spotlightPlayBtn.dataset.videoId = item.id;
    spotlightPlayBtn.dataset.videoTitle = item.title;
    spotlightPlayBtn.dataset.videoCaption = item.caption;
    spotlightImg.src = item.img;
    spotlightImg.alt = `${item.name} — ${item.caption}`;
    if (spotlightQuote) spotlightQuote.textContent = item.quote;
    if (spotlightName) spotlightName.textContent = item.name;
    if (spotlightRole) spotlightRole.textContent = item.role;
  };

  if (prevBtn && nextBtn) {
    prevBtn.addEventListener('click', () => {
      activeTestimonial = (activeTestimonial - 1 + testimonialsData.length) % testimonialsData.length;
      renderSpotlight(activeTestimonial);
    });
    nextBtn.addEventListener('click', () => {
      activeTestimonial = (activeTestimonial + 1) % testimonialsData.length;
      renderSpotlight(activeTestimonial);
    });
  }

  if (spotlightWatchBtn) {
    spotlightWatchBtn.addEventListener('click', () => {
      const item = testimonialsData[activeTestimonial];
      if (item) openVideoModal(item.id, item.title, item.caption);
    });
  }

  /* 6. Main Consultation Booking Form — Accessible After-Interaction Validation */
  const bookingForm = document.querySelector('#booking-form');
  const formSuccess = document.querySelector('#form-success');

  if (bookingForm) {
    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.classList.add('visually-hidden');
    document.body.append(announcer);

    let announceTimer;
    let announcedField;

    const spokenText = (node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
        n.replaceWith(`${n.getAttribute('aria-label')}: `);
      });
      return copy.textContent.replace(/\s+/g, ' ').trim();
    };

    const announceError = (el) => {
      const error = document.getElementById(el.dataset.error);
      if (!error) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(error);
      }, 500);
    };

    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const flagged = new WeakSet();
    const announced = new WeakSet();
    const dirtyState = new WeakMap();

    const syncAria = (el, announce = false) => {
      if (!el.matches?.('input, select, textarea') || el.type === 'checkbox') return;
      const invalid =
        (supportsUserInvalid && el.matches(':user-invalid')) ||
        el.classList.contains('user-invalid-fallback');

      if (invalid) {
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = '';
        }
      }
    };

    bookingForm.querySelectorAll('input[type="text"], input[type="tel"]').forEach((el) => {
      syncAria(el);
    });

    if (!supportsUserInvalid) {
      const updateFallback = (input, announce = false) => {
        const isValid = input.validity.valid;
        input.classList.toggle('user-invalid-fallback', !isValid);
        input.classList.toggle('user-valid-fallback', isValid);
        syncAria(input, announce);
      };

      bookingForm.addEventListener(
        'blur',
        (e) => {
          const el = e.target;
          if (!el.checkValidity || el.type === 'checkbox') return;
          const st = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
          st.hasBlurred = true;
          dirtyState.set(el, st);
          if (st.hasInteracted) updateFallback(el, true);
        },
        true
      );

      bookingForm.addEventListener('input', (e) => {
        const el = e.target;
        if (!el.checkValidity || el.type === 'checkbox') return;
        const st = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
        st.hasInteracted = true;
        dirtyState.set(el, st);
        if (st.hasBlurred) updateFallback(el);
      });

      bookingForm.addEventListener(
        'invalid',
        (e) => {
          const el = e.target;
          dirtyState.set(el, { hasInteracted: true, hasBlurred: true });
          announced.add(el);
          updateFallback(el);
        },
        true
      );
    } else {
      bookingForm.addEventListener(
        'blur',
        (e) => {
          if (e.target.validity?.valid) e.target.classList.remove('user-invalid-fallback');
          syncAria(e.target, true);
        },
        true
      );
      bookingForm.addEventListener('input', (e) => {
        if (e.target.validity?.valid) e.target.classList.remove('user-invalid-fallback');
        if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
      });
      bookingForm.addEventListener(
        'invalid',
        (e) => {
          e.target.classList.add('user-invalid-fallback');
          announced.add(e.target);
          syncAria(e.target);
        },
        true
      );
    }

    bookingForm.addEventListener('reset', () => {
      setTimeout(() => {
        bookingForm.querySelectorAll('input[type="text"], input[type="tel"]').forEach((el) => {
          dirtyState.delete(el);
          el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
          syncAria(el);
        });
      });
    });

    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!bookingForm.checkValidity()) {
        const firstInvalid = bookingForm.querySelector(':invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const name = bookingForm.querySelector('#full-name').value.trim();
      const phone = bookingForm.querySelector('#phone-number').value.trim();
      const selectedServices = [...bookingForm.querySelectorAll('input[name="services[]"]:checked')].map(
        (cb) => cb.value
      );

      if (formSuccess) {
        const serviceSummary = selectedServices.length
          ? ` về dịch vụ: ${selectedServices.join(', ')}`
          : '';
        formSuccess.textContent = `Cảm ơn ${name}! Yêu cầu đặt lịch tư vấn${serviceSummary} với số điện thoại ${phone} đã được ghi nhận. Bác sĩ Nha Khoa Trồng Răng Sài Gòn sẽ liên hệ hỗ trợ miễn phí trong thời gian sớm nhất (Hotline: 1900 5373).`;
        formSuccess.hidden = false;
      }

      bookingForm.reset();
    });
  }
})();
