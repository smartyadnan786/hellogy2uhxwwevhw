let processes = [];
let processIdCounter = 1;
const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#14b8a6', '#f43f5e', '#84cc16'];

// DOM Elements
const algorithmSelect = document.getElementById('algorithm');
const quantumContainer = document.getElementById('quantum-container');
const processForm = document.getElementById('process-form');
const processBody = document.getElementById('process-body');
const simulateBtn = document.getElementById('simulate-btn');
const resetBtn = document.getElementById('reset-btn');
const resultsSection = document.getElementById('results-section');
const ganttChart = document.getElementById('gantt-chart');
const resultBody = document.getElementById('result-body');
const avgTatEl = document.getElementById('avg-tat');
const avgWtEl = document.getElementById('avg-wt');

// Event Listeners
algorithmSelect.addEventListener('change', (e) => {
    if (e.target.value === 'rr') {
        quantumContainer.classList.remove('hidden');
    } else {
        quantumContainer.classList.add('hidden');
    }
});

processForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const at = parseInt(document.getElementById('arrival-time').value);
    const bt = parseInt(document.getElementById('burst-time').value);
    const pr = parseInt(document.getElementById('priority').value) || 1;

    processes.push({
        id: `P${processIdCounter++}`,
        at: at,
        bt: bt,
        pr: pr,
        color: colors[(processIdCounter - 2) % colors.length]
    });

    updateProcessTable();
    processForm.reset();
    document.getElementById('priority').value = 1;
});

resetBtn.addEventListener('click', () => {
    processes = [];
    processIdCounter = 1;
    updateProcessTable();
    resultsSection.classList.add('hidden');
});

simulateBtn.addEventListener('click', () => {
    const algo = algorithmSelect.value;
    let schedule = [];
    
    // Copy processes for simulation
    let procs = JSON.parse(JSON.stringify(processes));

    if (algo === 'fcfs') {
        schedule = simulateFCFS(procs);
    } else if (algo === 'sjf') {
        schedule = simulateSJF(procs);
    } else if (algo === 'rr') {
        const quantum = parseInt(document.getElementById('quantum').value) || 2;
        schedule = simulateRR(procs, quantum);
    }

    renderResults(schedule, procs);
});

// Update Input Table
function updateProcessTable() {
    processBody.innerHTML = '';
    processes.forEach((p, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${p.id}</strong></td>
            <td>${p.at}</td>
            <td>${p.bt}</td>
            <td>${p.pr}</td>
            <td><button class="btn danger small" onclick="removeProcess(${index})">Remove</button></td>
        `;
        processBody.appendChild(tr);
    });

    simulateBtn.disabled = processes.length === 0;
}

function removeProcess(index) {
    processes.splice(index, 1);
    updateProcessTable();
}

// Simulators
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

function simulateSJF(procs) {
    // Non-Preemptive SJF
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
                }
                if (procs[i].bt === min_bt) {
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

function simulateRR(procs, quantum) {
    procs.sort((a, b) => a.at - b.at);
    let time = 0;
    let schedule = [];
    let readyQueue = [];
    let procsRemaining = procs.map(p => ({ ...p, rem_bt: p.bt }));
    let n = procsRemaining.length;
    let completed = 0;
    let currentIdx = 0; // next process to arrive
    
    // Add first process(es) arriving at time 0
    while(currentIdx < n && procsRemaining[currentIdx].at <= time) {
        readyQueue.push(procsRemaining[currentIdx]);
        currentIdx++;
    }

    while (completed < n) {
        if (readyQueue.length === 0) {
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

            // Enqueue newly arrived processes during this execution
            while(currentIdx < n && procsRemaining[currentIdx].at <= time) {
                readyQueue.push(procsRemaining[currentIdx]);
                currentIdx++;
            }

            if (p.rem_bt > 0) {
                readyQueue.push(p);
            } else {
                // Find original process and set finish time
                const origProc = procs.find(pr => pr.id === p.id);
                origProc.ft = time;
                completed++;
            }
        }
    }

    // Merge adjacent same-ID blocks for cleaner Gantt chart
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

// Rendering
function renderResults(schedule, completedProcs) {
    resultsSection.classList.remove('hidden');
    
    // Calculate Metrics
    let totalTat = 0;
    let totalWt = 0;
    let validProcs = 0;

    resultBody.innerHTML = '';
    
    // We sort the output table by ID to make it readable
    let displayProcs = [...completedProcs].sort((a,b) => {
        return parseInt(a.id.replace('P','')) - parseInt(b.id.replace('P',''));
    });

    displayProcs.forEach(p => {
        const tat = p.ft - p.at;
        const wt = tat - p.bt;
        totalTat += tat;
        totalWt += wt;
        validProcs++;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${p.id}</strong></td>
            <td>${p.at}</td>
            <td>${p.bt}</td>
            <td>${p.ft}</td>
            <td>${tat}</td>
            <td>${wt}</td>
        `;
        resultBody.appendChild(tr);
    });

    avgTatEl.textContent = (totalTat / validProcs).toFixed(2);
    avgWtEl.textContent = (totalWt / validProcs).toFixed(2);

    // Render Gantt
    ganttChart.innerHTML = '';
    const totalTime = schedule[schedule.length - 1].end;
    
    schedule.forEach((block, index) => {
        const div = document.createElement('div');
        const duration = block.end - block.start;
        const flexBasis = (duration / totalTime) * 100;
        
        div.className = block.id === 'IDLE' ? 'gantt-block gantt-empty' : 'gantt-block';
        div.style.width = `${flexBasis}%`;
        if (block.id !== 'IDLE') {
            div.style.backgroundColor = block.color;
        }

        let innerHTML = `<span>${block.id}</span>`;
        if (index === 0) {
            innerHTML += `<span class="start-time">${block.start}</span>`;
        }
        innerHTML += `<span class="time-label">${block.end}</span>`;
        
        div.innerHTML = innerHTML;
        ganttChart.appendChild(div);
    });

    resultsSection.scrollIntoView({ behavior: 'smooth' });
}
