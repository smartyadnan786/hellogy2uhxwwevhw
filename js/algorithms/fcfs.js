// FCFS Algorithm
function simulateFCFS(procs) {
    procs.sort((a, b) => a.at - b.at);
    let time = 0;
    let schedule = [];

    procs.forEach(p => {
        if (time < p.at) {
            schedule.push({ id: 'IDLE', start: time, end: p.at, color: 'empty' });
            time = p.at;
        }
        schedule.push({ id: p.id, start: time, end: time + p.bt, color: p.color });
        time += p.bt;
        p.ft = time; // Finish time
    });

    return schedule;
}
