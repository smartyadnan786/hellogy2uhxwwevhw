// Round Robin Algorithm
function simulateRR(procs, quantum) {
    let procsSorted = [...procs].sort((a, b) => a.at - b.at);
    let time = 0;
    let schedule = [];
    let readyQueue = [];
    let procsRemaining = procsSorted.map(p => ({ ...p, rem_bt: p.bt }));
    let n = procsRemaining.length;
    let completed = 0;
    let currentIdx = 0; // next process to arrive
    
    // Enqueue at time 0
    while(currentIdx < n && procsRemaining[currentIdx].at <= time) {
        readyQueue.push(procsRemaining[currentIdx]);
        currentIdx++;
    }

    while (completed < n) {
        if (readyQueue.length === 0) {
            // Find next arrival time
            let next_at = procsRemaining[currentIdx].at;
            schedule.push({ id: 'IDLE', start: time, end: next_at, color: 'empty' });
            time = next_at;
            while(currentIdx < n && procsRemaining[currentIdx].at <= time) {
                readyQueue.push(procsRemaining[currentIdx]);
                currentIdx++;
            }
        } else {
            let p = readyQueue.shift();
            let executeTime = Math.min(quantum, p.rem_bt);
            schedule.push({ id: p.id, start: time, end: time + executeTime, color: p.color });
            time += executeTime;
            p.rem_bt -= executeTime;

            // Enqueue newly arrived processes during this execution window
            while(currentIdx < n && procsRemaining[currentIdx].at <= time) {
                readyQueue.push(procsRemaining[currentIdx]);
                currentIdx++;
            }

            if (p.rem_bt > 0) {
                readyQueue.push(p);
            } else {
                // Done
                const origProc = procs.find(pr => pr.id === p.id);
                origProc.ft = time;
                completed++;
            }
        }
    }

    let mergedSchedule = [];
    for (let i = 0; i < schedule.length; i++) {
        if (mergedSchedule.length > 0 && mergedSchedule[mergedSchedule.length - 1].id === schedule[i].id) {
            mergedSchedule[mergedSchedule.length - 1].end = schedule[i].end;
        } else {
            mergedSchedule.push(schedule[i]);
        }
    }

    return mergedSchedule;
}
