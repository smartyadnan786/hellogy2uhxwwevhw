// UI Manager — Hacker Terminal Theme
const UIManager = (function () {

    const processBody   = document.getElementById('process-body');
    const resultBody    = document.getElementById('result-body');
    const ganttChart    = document.getElementById('gantt-chart');
    const resultsSection = document.getElementById('results-section');
    const simulateBtn   = document.getElementById('simulate-btn');
    const avgTatEl      = document.getElementById('avg-tat');
    const avgWtEl       = document.getElementById('avg-wt');

    // Metric cards
    const cardAvgWt    = document.getElementById('card-avg-wt');
    const cardAvgTat   = document.getElementById('card-avg-tat');
    const cardCpuUtil  = document.getElementById('card-cpu-util');
    const cardThroughput = document.getElementById('card-throughput');

    /* ─── Process Queue Table ─── */
    function updateProcessTable(processes, removeCallback) {
        processBody.innerHTML = '';

        if (processes.length === 0) {
            processBody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted); font-family:var(--font-mono); font-size:0.8rem; letter-spacing:0.1em;">// NO PROCESSES IN QUEUE</td></tr>`;
            simulateBtn.disabled = true;
            return;
        }

        processes.forEach((p, index) => {
            const tr = document.createElement('tr');
            tr.className = 'animate-pop';
            tr.innerHTML = `
                <td><strong style="color:${p.color}; text-shadow:0 0 8px ${p.color};">${p.id}</strong></td>
                <td>${p.at}</td>
                <td>${p.bt}</td>
                <td><button class="btn danger small" id="remove-${p.id}">KILL</button></td>
            `;
            tr.querySelector('.btn.danger').addEventListener('click', () => removeCallback(index));
            processBody.appendChild(tr);
        });

        simulateBtn.disabled = false;
    }

    /* ─── Render All Results ─── */
    function renderResults(schedule, completedProcs) {
        resultsSection.classList.remove('hidden');
        resultsSection.classList.add('animate-fade-in');

        let totalTat = 0;
        let totalWt  = 0;
        let totalBurst = 0;
        let validProcs = 0;

        resultBody.innerHTML = '';

        const displayProcs = [...completedProcs].sort((a, b) =>
            parseInt(a.id.replace('P', '')) - parseInt(b.id.replace('P', ''))
        );

        displayProcs.forEach((p, index) => {
            const tat = p.ft - p.at;
            const wt  = tat - p.bt;
            totalTat   += tat;
            totalWt    += wt;
            totalBurst += p.bt;
            validProcs++;

            const tr = document.createElement('tr');
            tr.className = 'animate-pop';
            tr.style.animationDelay = `${index * 0.04}s`;
            tr.innerHTML = `
                <td><strong style="color:${p.color}; text-shadow:0 0 6px ${p.color};">${p.id}</strong></td>
                <td>${p.at}</td>
                <td>${p.bt}</td>
                <td>${p.ft}</td>
                <td style="color:var(--secondary);">${tat}</td>
                <td style="color:var(--primary);">${wt}</td>
            `;
            resultBody.appendChild(tr);
        });

        const avgTat = totalTat / validProcs;
        const avgWt  = totalWt  / validProcs;

        // Total time = last end - first start
        const totalTime = schedule.length > 0
            ? schedule[schedule.length - 1].end - schedule[0].start
            : 1;

        // CPU Utilization = (total burst time / total time) * 100
        const cpuUtil = Math.min(100, (totalBurst / totalTime) * 100);

        // Throughput = processes / total time
        const throughput = validProcs / totalTime;

        // --- Populate summary foot ---
        avgTatEl.textContent = avgTat.toFixed(2);
        avgWtEl.textContent  = avgWt.toFixed(2);

        // --- Populate Metric Cards with animation ---
        animateValue(cardAvgWt,     avgWt.toFixed(2));
        animateValue(cardAvgTat,    avgTat.toFixed(2));
        animateValue(cardCpuUtil,   cpuUtil.toFixed(1) + '%');
        animateValue(cardThroughput, throughput.toFixed(3));

        // --- Render Gantt Chart ---
        renderGantt(schedule);

        // Smooth scroll
        setTimeout(() => {
            resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }

    /* ─── Gantt Chart ─── */
    function renderGantt(schedule) {
        ganttChart.innerHTML = '';
        const timelineWrap = document.createElement('div');
        timelineWrap.className = 'gantt-timeline-wrap';

        if (schedule.length > 0) {
            const totalTime   = schedule[schedule.length - 1].end - schedule[0].start;

            schedule.forEach((block, index) => {
                const div      = document.createElement('div');
                const duration = block.end - block.start;
                const flexBasis = (duration / totalTime) * 100;

                div.className = block.id === 'IDLE' ? 'gantt-block gantt-empty' : 'gantt-block';
                div.style.width = `${flexBasis}%`;

                if (block.id !== 'IDLE') {
                    // Semi-transparent neon background using block color
                    div.style.backgroundColor = block.color;
                    div.style.boxShadow = `inset 0 0 12px rgba(0,0,0,0.4), 0 0 8px ${block.color}55`;
                    div.style.color = '#000';
                }

                let html = `<span>${block.id}</span>`;
                if (index === 0) html += `<span class="start-time">${block.start}</span>`;
                html += `<span class="time-label">${block.end}</span>`;
                div.innerHTML = html;
                timelineWrap.appendChild(div);
            });
        }

        ganttChart.appendChild(timelineWrap);
    }

    /* ─── Helper: animated number flip ─── */
    function animateValue(el, finalVal) {
        el.style.opacity = '0';
        el.style.transform = 'scale(0.8)';
        setTimeout(() => {
            el.textContent = finalVal;
            el.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
            el.style.opacity = '1';
            el.style.transform = 'scale(1)';
        }, 150);
    }

    /* ─── Hide Results ─── */
    function hideResults() {
        resultsSection.classList.add('hidden');
        resultsSection.classList.remove('animate-fade-in');
        // Reset cards
        [cardAvgWt, cardAvgTat, cardCpuUtil, cardThroughput].forEach(el => {
            el.textContent = '--';
            el.style.opacity = '1';
            el.style.transform = 'scale(1)';
            el.style.transition = '';
        });
    }

    return {
        updateProcessTable,
        renderResults,
        hideResults
    };
})();
