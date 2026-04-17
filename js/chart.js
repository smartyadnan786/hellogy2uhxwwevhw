// CPU Performance Graph — Static Canvas Renderer (No Chart.js)
const ChartManager = (function () {

    function renderChart(completedProcs) {
        const canvas = document.getElementById('cpu-perf-canvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');

        // Sort processes
        const procs = [...completedProcs].sort((a, b) =>
            parseInt(a.id.replace('P', '')) - parseInt(b.id.replace('P', ''))
        );

        const wts   = procs.map(p => Math.max(0, (p.ft - p.at) - p.bt));
        const tats  = procs.map(p => p.ft - p.at);
        const labels = procs.map(p => p.id);
        const n = procs.length;

        // --- Layout constants ---
        const dpr     = window.devicePixelRatio || 1;
        const W       = canvas.parentElement.clientWidth - 40;
        const ROW_H   = 28;       // height for each bar row
        const ROW_GAP = 16;       // gap between processes
        const PAD_L   = 56;
        const PAD_R   = 20;
        const PAD_TOP = 24;
        const PAD_BOT = 36;
        const H       = PAD_TOP + n * (ROW_H * 2 + ROW_GAP) + PAD_BOT + 10;

        canvas.style.width  = W + 'px';
        canvas.style.height = H + 'px';
        canvas.width  = W * dpr;
        canvas.height = H * dpr;
        ctx.scale(dpr, dpr);

        // --- Color palette ---
        const C_BG      = '#000000';
        const C_GRID    = 'rgba(0,255,65,0.06)';
        const C_AXIS    = '#0a3b14';
        const C_WT      = '#00ff41';
        const C_TAT     = '#00d4ff';
        const C_WT_BG   = 'rgba(0,255,65,0.08)';
        const C_TAT_BG  = 'rgba(0,212,255,0.08)';
        const C_TEXT    = '#1a5e2a';
        const FONT_MONO  = `${12 * (dpr >= 2 ? 1 : 1)}px 'Share Tech Mono', monospace`;
        const FONT_SMALL = `${10 * (dpr >= 2 ? 1 : 1)}px 'Share Tech Mono', monospace`;

        // Clear
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = C_BG;
        ctx.fillRect(0, 0, W, H);

        const chartW = W - PAD_L - PAD_R;
        const maxVal = Math.max(...tats, 1);

        // --- Vertical grid lines + x-axis labels ---
        const gridCount = 5;
        for (let i = 0; i <= gridCount; i++) {
            const x   = PAD_L + (chartW / gridCount) * i;
            const val = Math.round((maxVal / gridCount) * i);

            ctx.strokeStyle = C_GRID;
            ctx.lineWidth = 1;
            ctx.setLineDash([2, 6]);
            ctx.beginPath();
            ctx.moveTo(x, PAD_TOP - 4);
            ctx.lineTo(x, H - PAD_BOT);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.font = FONT_SMALL;
            ctx.textAlign = 'center';
            ctx.fillStyle = C_TEXT;
            ctx.fillText(val, x, H - PAD_BOT + 14);
        }

        // X-axis label
        ctx.font = FONT_SMALL;
        ctx.textAlign = 'center';
        ctx.fillStyle = C_TEXT;
        ctx.fillText('TIME UNITS', W / 2, H - 4);

        // Y-axis line
        ctx.strokeStyle = C_AXIS;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(PAD_L, PAD_TOP - 6);
        ctx.lineTo(PAD_L, H - PAD_BOT);
        ctx.stroke();

        // Column header
        ctx.font = FONT_SMALL;
        ctx.textAlign = 'right';
        ctx.fillStyle = C_TEXT;
        ctx.fillText('PID', PAD_L - 8, PAD_TOP - 6);

        // Legend line at top
        ctx.font = FONT_SMALL;
        ctx.fillStyle = C_TAT;
        ctx.textAlign = 'left';
        ctx.fillText('■ TAT', PAD_L + 4, PAD_TOP - 6);
        ctx.fillStyle = C_WT;
        ctx.fillText('■ WT', PAD_L + 60, PAD_TOP - 6);

        // --- Draw bars for each process ---
        procs.forEach((p, i) => {
            const wt  = wts[i];
            const tat = tats[i];
            const baseY = PAD_TOP + i * (ROW_H * 2 + ROW_GAP);

            // Process label
            ctx.font = FONT_MONO;
            ctx.textAlign = 'right';
            ctx.fillStyle = p.color || C_WT;
            ctx.fillText(labels[i], PAD_L - 8, baseY + ROW_H - 8);

            const tatW = Math.max(0, (tat / maxVal) * chartW);
            const wtW  = Math.max(0, (wt  / maxVal) * chartW);

            // == TAT bar (top row) ==
            // Background track
            ctx.fillStyle = C_TAT_BG;
            roundRect(ctx, PAD_L, baseY, chartW, ROW_H - 4, 2);
            ctx.fill();

            // Actual bar with glow
            if (tatW > 0) {
                ctx.save();
                ctx.shadowColor = C_TAT;
                ctx.shadowBlur = 8;
                ctx.fillStyle = C_TAT;
                roundRect(ctx, PAD_L, baseY, tatW, ROW_H - 4, 2);
                ctx.fill();
                ctx.restore();

                // Scanline stripe on bar for texture
                ctx.save();
                ctx.globalAlpha = 0.15;
                ctx.fillStyle = 'rgba(0,0,0,1)';
                for (let sx = PAD_L; sx < PAD_L + tatW; sx += 4) {
                    ctx.fillRect(sx, baseY, 2, ROW_H - 4);
                }
                ctx.restore();
            }

            // TAT value label
            ctx.font = FONT_SMALL;
            ctx.textAlign = 'left';
            ctx.fillStyle = C_TAT;
            const tatLabelX = PAD_L + tatW + 5;
            if (tatLabelX + 40 < W - PAD_R) {
                ctx.fillText(`${tat}`, tatLabelX, baseY + ROW_H - 8);
            } else if (tatW > 28) {
                ctx.save();
                ctx.fillStyle = '#000';
                ctx.textAlign = 'right';
                ctx.fillText(`${tat}`, PAD_L + tatW - 4, baseY + ROW_H - 8);
                ctx.restore();
            }

            // == WT bar (bottom row) ==
            const wtY = baseY + ROW_H + 2;

            // Track
            ctx.fillStyle = C_WT_BG;
            roundRect(ctx, PAD_L, wtY, chartW, ROW_H - 6, 2);
            ctx.fill();

            // Bar
            if (wtW > 0) {
                ctx.save();
                ctx.shadowColor = C_WT;
                ctx.shadowBlur = 10;
                ctx.fillStyle = C_WT;
                roundRect(ctx, PAD_L, wtY, wtW, ROW_H - 6, 2);
                ctx.fill();
                ctx.restore();
            }

            // WT value
            ctx.font = FONT_SMALL;
            ctx.fillStyle = C_WT;
            ctx.textAlign = 'left';
            if (wt === 0) {
                // Show "0" right after the axis
                ctx.fillText('0', PAD_L + 4, wtY + ROW_H - 8);
            } else {
                const wtLabelX = PAD_L + wtW + 5;
                if (wtLabelX + 30 < W - PAD_R) {
                    ctx.fillText(`${wt}`, wtLabelX, wtY + ROW_H - 8);
                } else if (wtW > 20) {
                    ctx.save();
                    ctx.fillStyle = '#000';
                    ctx.textAlign = 'right';
                    ctx.fillText(`${wt}`, PAD_L + wtW - 4, wtY + ROW_H - 8);
                    ctx.restore();
                }
            }

            // Separator between processes
            if (i < n - 1) {
                ctx.strokeStyle = 'rgba(0,255,65,0.06)';
                ctx.lineWidth = 1;
                ctx.setLineDash([]);
                ctx.beginPath();
                const sepY = baseY + ROW_H * 2 + ROW_GAP / 2;
                ctx.moveTo(PAD_L, sepY);
                ctx.lineTo(W - PAD_R, sepY);
                ctx.stroke();
            }
        });
    }

    // Helper: rounded rectangle path
    function roundRect(ctx, x, y, w, h, r) {
        if (w < 2 * r) r = w / 2;
        if (h < 2 * r) r = h / 2;
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y,     x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x,     y + h, r);
        ctx.arcTo(x,     y + h, x,     y,     r);
        ctx.arcTo(x,     y,     x + w, y,     r);
        ctx.closePath();
    }

    return { renderChart };
})();
