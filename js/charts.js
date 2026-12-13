/**
 * 蒔光番茄 — 數據統計計算與離線 SVG 趨勢圖表
 */
(function (global) {
  'use strict';

  function getDateKeyOffset(daysAgo) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - daysAgo);
    return global.TimeBloom.Storage.getLocalDateKey(d);
  }

  function formatShortDate(dateKey) {
    const parts = dateKey.split('-');
    return `${parseInt(parts[1], 10)}/${parseInt(parts[2], 10)}`;
  }

  /**
   * 計算今日統計、累計與連續專注天數 (Streak)
   */
  function computeKPIs(sessions) {
    const todayKey = getDateKeyOffset(0);
    let todayPomos = 0;
    let todayMins = 0;
    let totalPomos = 0;
    let totalMins = 0;
    const activeDaySet = new Set();

    sessions.forEach((s) => {
      const mins = Number(s.durationMinutes) || 0;
      totalMins += mins;
      if (s.completedFull !== false) {
        totalPomos += 1;
      }
      if (s.dateKey) {
        activeDaySet.add(s.dateKey);
      }
      if (s.dateKey === todayKey) {
        todayMins += mins;
        if (s.completedFull !== false) {
          todayPomos += 1;
        }
      }
    });

    // Current streak (allowing today or yesterday as start)
    let streak = 0;
    let offset = activeDaySet.has(todayKey) ? 0 : 1;
    while (activeDaySet.has(getDateKeyOffset(offset))) {
      streak += 1;
      offset += 1;
    }

    // Best streak across history
    const sortedDays = Array.from(activeDaySet).sort();
    let bestStreak = 0;
    let run = 0;
    let prevDate = null;

    sortedDays.forEach((key) => {
      const [y, m, d] = key.split('-').map(Number);
      const curr = new Date(y, m - 1, d);
      if (prevDate) {
        const diffDays = Math.round((curr - prevDate) / 86400000);
        run = diffDays === 1 ? run + 1 : 1;
      } else {
        run = 1;
      }
      if (run > bestStreak) bestStreak = run;
      prevDate = curr;
    });

    return {
      todayPomos,
      todayMins,
      totalPomos,
      totalMins,
      totalHours: (totalMins / 60).toFixed(1),
      streak,
      bestStreak
    };
  }

  /**
   * 繪製近 N 天專注分鐘長條圖（純離線互動 SVG）
   */
  function renderTrendChart(container, sessions, days) {
    const todayKey = getDateKeyOffset(0);
    const byDay = {};

    sessions.forEach((s) => {
      if (!s.dateKey) return;
      if (!byDay[s.dateKey]) {
        byDay[s.dateKey] = { mins: 0, pomos: 0 };
      }
      byDay[s.dateKey].mins += Number(s.durationMinutes) || 0;
      if (s.completedFull !== false) {
        byDay[s.dateKey].pomos += 1;
      }
    });

    const data = [];
    for (let i = days - 1; i >= 0; i--) {
      const key = getDateKeyOffset(i);
      const entry = byDay[key] || { mins: 0, pomos: 0 };
      data.push({
        dateKey: key,
        label: formatShortDate(key),
        mins: entry.mins,
        pomos: entry.pomos,
        isToday: key === todayKey
      });
    }

    const maxMins = Math.max(30, ...data.map((d) => d.mins));
    const niceMax = Math.ceil(maxMins / 25) * 25;

    const width = 680;
    const height = 220;
    const padLeft = 40;
    const padRight = 14;
    const padTop = 18;
    const padBottom = 32;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;
    const slotW = chartW / data.length;
    const barW = Math.max(6, Math.min(34, slotW * 0.58));

    // Horizontal grid lines
    const gridSteps = [0, 0.5, 1];
    const gridSvg = gridSteps
      .map((ratio) => {
        const y = padTop + chartH * (1 - ratio);
        const val = Math.round(niceMax * ratio);
        return `
          <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="var(--border)" stroke-dasharray="${ratio === 0 ? '0' : '4 4'}"/>
          <text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--ink-muted)">${val}</text>
        `;
      })
      .join('');

    const barsSvg = data
      .map((item, idx) => {
        const barH = item.mins > 0 ? Math.max(4, (item.mins / niceMax) * chartH) : 2;
        const x = padLeft + idx * slotW + (slotW - barW) / 2;
        const y = padTop + chartH - barH;
        const showLabel =
          days <= 7 || idx === 0 || idx === data.length - 1 || idx % 5 === 0;
        const labelSvg = showLabel
          ? `<text x="${x + barW / 2}" y="${height - 10}" text-anchor="middle" font-size="11" fill="${
              item.isToday ? 'var(--tomato)' : 'var(--ink-muted)'
            }" font-weight="${item.isToday ? '700' : '400'}">${item.isToday ? '今天' : item.label}</text>`
          : '';
        return `
          <g>
            <rect
              class="chart-bar ${item.isToday ? 'is-today' : ''}"
              x="${x.toFixed(1)}"
              y="${y.toFixed(1)}"
              width="${barW.toFixed(1)}"
              height="${barH.toFixed(1)}"
              rx="${Math.min(6, barW / 2)}"
              opacity="${item.mins === 0 ? '0.25' : '1'}"
              data-idx="${idx}"
            />
            ${labelSvg}
          </g>
        `;
      })
      .join('');

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="近 ${days} 天專注趨勢圖">
        ${gridSvg}
        ${barsSvg}
      </svg>
      <div class="chart-tooltip" hidden></div>
    `;

    const tooltip = container.querySelector('.chart-tooltip');
    const bars = container.querySelectorAll('.chart-bar');

    bars.forEach((bar) => {
      const showTip = () => {
        const item = data[Number(bar.dataset.idx)];
        const rect = bar.getBoundingClientRect();
        const hostRect = container.getBoundingClientRect();
        tooltip.innerHTML = `<strong>${item.dateKey}</strong><br>${item.mins} 分鐘 · ${item.pomos} 顆番茄`;
        tooltip.style.left = `${rect.left - hostRect.left + rect.width / 2}px`;
        tooltip.style.top = `${rect.top - hostRect.top}px`;
        tooltip.hidden = false;
      };
      const hideTip = () => {
        tooltip.hidden = true;
      };
      bar.addEventListener('mouseenter', showTip);
      bar.addEventListener('mouseleave', hideTip);
      bar.addEventListener('click', showTip);
    });
  }

  global.TimeBloom = global.TimeBloom || {};
  global.TimeBloom.Charts = {
    computeKPIs,
    renderTrendChart
  };
})(window);
