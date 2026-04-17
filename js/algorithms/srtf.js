// SRTF (Preemptive SJF) Algorithm
function simulateSRTF(procs) {
    let time = 0;
    let schedule = [];
    let completed = 0;
    const n = procs.length;
    let procsRemaining = procs.map(p => ({ ...p, rem_bt: p.bt }));

    let prevProcessId = null;
    let segmentStart = 0;

    let testCounter = 0;

    while (completed !== n && testCounter < 10000) {
        testCounter++;
        let idx = -1;
        let min_rem_bt = Infinity;

        // Find process with min remaining time at current time
        for (let i = 0; i < n; i++) {
            if (procsRemaining[i].at <= time && procsRemaining[i].rem_bt > 0) {
                if (procsRemaining[i].rem_bt < min_rem_bt) {
                    min_rem_bt = procsRemaining[i].rem_bt;
                    idx = i;
                } else if (procsRemaining[i].rem_bt === min_rem_bt) {
                    if (procsRemaining[i].at < procsRemaining[idx].at) {
                        idx = i;
                    }
                }
            }
        }

        if (idx !== -1) {
            let p = procsRemaining[idx];
            
            // Check context switch
            if (prevProcessId !== p.id) {
                if (prevProcessId !== null && prevProcessId !== 'IDLE') {
                    // find color
                    let color = procsRemaining.find(x => x.id === prevProcessId).color;
                    schedule.push({ id: prevProcessId, start: segmentStart, end: time, color: color });
                } else if (prevProcessId === 'IDLE') {
                    schedule.push({ id: 'IDLE', start: segmentStart, end: time, color: 'empty' });
                }
                segmentStart = time;
                prevProcessId = p.id;
            }

            p.rem_bt--;
            time++;

            if (p.rem_bt === 0) {
                completed++;
                // Record ending for current process
                schedule.push({ id: p.id, start: segmentStart, end: time, color: p.color });
                // update original 
                let orig = procs.find(x => x.id === p.id);
                orig.ft = time;
                
                prevProcessId = null; // reset for next iteration
                segmentStart = time;
            }
        } else {
            // IDLE state
            if (prevProcessId !== 'IDLE') {
                if (prevProcessId !== null) {
                    let color = procsRemaining.find(x => x.id === prevProcessId).color;
                    schedule.push({ id: prevProcessId, start: segmentStart, end: time, color: color });
                }
                segmentStart = time;
                prevProcessId = 'IDLE';
            }
            time++;
        }
    }
    
    // Merge potential identical adjacent segments just in case
    return mergeAdjacentSegments(schedule);
}

function mergeAdjacentSegments(schedule) {
    let merged = [];
    for (let i = 0; i < schedule.length; i++) {
        if (merged.length > 0 && merged[merged.length - 1].id === schedule[i].id) {
            merged[merged.length - 1].end = schedule[i].end;
        } else {
            merged.push(schedule[i]);
        }
    }
    return merged;
}
