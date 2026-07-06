(function () {
  const dataEl = document.getElementById('calendar-events-data');
  if (!dataEl) return;

  const calendarEvents = JSON.parse(dataEl.textContent);
  const eventMap = {};
  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const MS_PER_DAY = 24 * 60 * 60 * 1000;

  function normalizeDate(dateObj) {
    const d = new Date(dateObj);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function toIso(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseDate(dateStr) {
    return normalizeDate(new Date(`${dateStr}T00:00:00`));
  }

  function addDays(dateObj, days) {
    const result = new Date(dateObj);
    result.setDate(result.getDate() + days);
    return normalizeDate(result);
  }

  function dayDiff(fromDate, toDate) {
    return Math.round((toDate.getTime() - fromDate.getTime()) / MS_PER_DAY);
  }

  function formatLongDate(dateObj) {
    return dateObj.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function expandEvents() {
    calendarEvents.forEach((event) => {
      const start = parseDate(event.start_date);
      const end = event.end_date ? parseDate(event.end_date) : start;
      const isSpan = dayDiff(start, end) > 0;
      const startIso = toIso(start);
      const endIso = toIso(end);

      for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
        const key = toIso(d);
        if (!eventMap[key]) {
          eventMap[key] = [];
        }

        let spanPosition = 'single';
        if (isSpan) {
          if (key === startIso) {
            spanPosition = 'start';
          } else if (key === endIso) {
            spanPosition = 'end';
          } else {
            spanPosition = 'mid';
          }
        }

        eventMap[key].push({
          ...event,
          isSpan,
          spanPosition,
          category: event.category || 'hackathon',
        });
      }
    });
  }

  function getTodayDate() {
    return normalizeDate(new Date());
  }

  function relativeTextForEvent(event, todayDate) {
    const start = parseDate(event.start_date);
    const end = event.end_date ? parseDate(event.end_date) : start;
    const toStart = dayDiff(todayDate, start);
    const toEnd = dayDiff(todayDate, end);

    if (toStart > 0) {
      return `In ${toStart} day${toStart === 1 ? '' : 's'}`;
    }
    if (toStart === 0) {
      return 'Starts today';
    }
    if (toEnd >= 0) {
      return 'Happening now';
    }

    const endedAgo = Math.abs(toEnd);
    return `Ended ${endedAgo} day${endedAgo === 1 ? '' : 's'} ago`;
  }

  function getNextOrCurrentEvent(todayDate) {
    const candidates = calendarEvents
      .map((event) => {
        const start = parseDate(event.start_date);
        const end = event.end_date ? parseDate(event.end_date) : start;
        return { ...event, _start: start, _end: end };
      })
      .filter((event) => dayDiff(todayDate, event._end) >= 0)
      .sort((a, b) => a._start - b._start);

    return candidates[0] || null;
  }

  function renderTodayBanner(todayDate) {
    const banner = document.getElementById('today-banner');
    const todayLabel = formatLongDate(todayDate);
    const nextEvent = getNextOrCurrentEvent(todayDate);

    if (!banner) return;

    if (!nextEvent) {
      banner.innerHTML = `<strong>Today:</strong> ${todayLabel}`;
      return;
    }

    const relative = relativeTextForEvent(nextEvent, todayDate);
    banner.innerHTML = `<strong>Today:</strong> ${todayLabel} &nbsp;|&nbsp; <strong>Next:</strong> ${nextEvent.title} (${relative})`;
  }

  function findFirstEventInMonth(year, month) {
    const first = calendarEvents
      .map((event) => parseDate(event.start_date))
      .filter((dateObj) => dateObj.getFullYear() === year && dateObj.getMonth() === month)
      .sort((a, b) => a - b)[0];

    return first ? toIso(first) : null;
  }

  function pickDefaultSelectionForMonth(year, month, todayDate) {
    if (todayDate.getFullYear() === year && todayDate.getMonth() === month) {
      return toIso(todayDate);
    }

    return findFirstEventInMonth(year, month) || toIso(new Date(year, month, 1));
  }

  function renderAgenda(isoDate, todayDate) {
    const agenda = document.getElementById('agenda');
    if (!agenda) return;

    const events = (eventMap[isoDate] || []).slice().sort((a, b) => a.title.localeCompare(b.title));
    const headingDate = formatLongDate(parseDate(isoDate));

    let html = `<h4>${headingDate}</h4>`;

    if (!events.length) {
      html += `<div class="agenda-item"><span class="eng">No events.</span><span class="chn">暂无事件。</span></div>`;
      agenda.innerHTML = html;
      return;
    }

    events.forEach((event) => {
      html += `<div class="agenda-item">
          <div><span class="eng">${event.title}</span><span class="chn">${event.title_chn || event.title}</span></div>
          <div class="agenda-date">${event.start_date}${event.end_date ? ' -> ' + event.end_date : ''}</div>
          <div class="countdown-pill">${relativeTextForEvent(event, todayDate)}</div>
        </div>`;
    });

    agenda.innerHTML = html;
  }

  function getMonthRange(year, month) {
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    return { first, last };
  }

  expandEvents();

  const todayDate = getTodayDate();
  const firstCalendarDate =
    calendarEvents.length > 0 ? parseDate(calendarEvents[0].start_date) : todayDate;

  let viewDate = new Date(firstCalendarDate.getFullYear(), firstCalendarDate.getMonth(), 1);
  let selectedIso = null;

  function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const title = document.getElementById('cal-title');
    if (!grid || !title) return;

    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();

    title.textContent = `${monthNames[month]} ${year}`;

    if (!selectedIso) {
      selectedIso = pickDefaultSelectionForMonth(year, month, todayDate);
    }

    const { first, last } = getMonthRange(year, month);
    const startPad = first.getDay();
    const totalDays = last.getDate();

    grid.innerHTML = '';

    for (let i = 0; i < startPad; i += 1) {
      const empty = document.createElement('div');
      empty.className = 'day-cell empty';
      grid.appendChild(empty);
    }

    const todayIso = toIso(todayDate);

    for (let day = 1; day <= totalDays; day += 1) {
      const dateObj = new Date(year, month, day);
      const iso = toIso(dateObj);
      const events = eventMap[iso] || [];

      const cell = document.createElement('button');
      cell.className = 'day-cell';
      cell.type = 'button';

      if (iso === todayIso) {
        cell.classList.add('today');
      }

      if (selectedIso === iso) {
        cell.classList.add('selected');
      }

      cell.innerHTML = `<span class="day-num">${day}</span><div class="marker-stack"></div>`;
      const markerStack = cell.querySelector('.marker-stack');

      const spanEvents = events.filter((event) => event.isSpan).slice(0, 2);
      spanEvents.forEach((event) => {
        const stripe = document.createElement('i');
        stripe.className = `stripe ${event.category} ${event.spanPosition}`;
        stripe.title = event.title;
        markerStack.appendChild(stripe);
      });

      const singleEvents = events.filter((event) => !event.isSpan).slice(0, 3);
      if (singleEvents.length > 0) {
        const dotRow = document.createElement('div');
        dotRow.className = 'dot-row';
        singleEvents.forEach((event) => {
          const dot = document.createElement('i');
          dot.className = `dot ${event.category}`;
          dot.title = event.title;
          dotRow.appendChild(dot);
        });
        markerStack.appendChild(dotRow);
      }

      cell.addEventListener('click', () => {
        selectedIso = iso;
        renderCalendar();
      });

      grid.appendChild(cell);
    }

    renderAgenda(selectedIso, todayDate);
  }

  document.getElementById('cal-prev')?.addEventListener('click', () => {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
    selectedIso = null;
    renderCalendar();
  });

  document.getElementById('cal-next')?.addEventListener('click', () => {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
    selectedIso = null;
    renderCalendar();
  });

  renderTodayBanner(todayDate);
  renderCalendar();
})();
