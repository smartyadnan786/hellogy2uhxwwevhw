// SJF Non-Preemptive Algorithm
function simulateSJF(procs) {
    let time = 0;
    let schedule = [];
    let completed = 0;
    const n = procs.length;
    let isCompleted = new Array(n).fill(false);

    while (completed !== n) {
        let idx = -1;
        let min_bt = Infinity;

        for (let i = 0; i < n; i++) {
            if (procs[i].at <= time && !isCompleted[i]) {
                if (procs[i].bt < min_bt) {
                    min_bt = procs[i].bt;
                    idx = i;
                } else if (procs[i].bt === min_bt) {
                    if (procs[i].at < procs[idx].at) {
                        idx = i;
                    }
                }
            }
        }

        if (idx !== -1) {
            schedule.push({ id: procs[idx].id, start: time, end: time + procs[idx].bt, color: procs[idx].color });
            time += procs[idx].bt;
            procs[idx].ft = time;
            isCompleted[idx] = true;
            completed++;
        } else {
            // Find next arrival time
            let next_at = Infinity;
            for (let i = 0; i < n; i++) {
                if (!isCompleted[i] && procs[i].at > time) {
                    next_at = Math.min(next_at, procs[i].at);
                }
            }
            schedule.push({ id: 'IDLE', start: time, end: next_at, color: 'empty' });
            time = next_at;
        }
    }
    return schedule;
}
