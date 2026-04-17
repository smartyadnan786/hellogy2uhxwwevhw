// Main App Controller
document.addEventListener('DOMContentLoaded', () => {
    
    // State
    let processes = [];
    let processIdCounter = 1;
    
    // Map colors according to our CSS vars (var(--gantt-X))
    const colors = [
        'var(--gantt-1)', 'var(--gantt-2)', 'var(--gantt-3)', 'var(--gantt-4)', 
        'var(--gantt-5)', 'var(--gantt-6)', 'var(--gantt-7)', 'var(--gantt-8)', 
        'var(--gantt-9)', 'var(--gantt-10)'
    ];

    // DOM Elements
    const algorithmSelect = document.getElementById('algorithm');
    const quantumContainer = document.getElementById('quantum-container');
    const processForm = document.getElementById('process-form');
    const simulateBtn = document.getElementById('simulate-btn');
    const resetBtn = document.getElementById('reset-btn');
    const randomBtn = document.getElementById('random-btn');
    const formError = document.getElementById('form-error');

    // Initialize UI
    UIManager.updateProcessTable(processes, removeProcess);

    // Events
    const algoBadge = document.getElementById('current-algo-badge');
    const algoNames = { fcfs: 'FCFS', sjf: 'SJF', srtf: 'SRTF', rr: 'ROUND-ROBIN' };

    algorithmSelect.addEventListener('change', (e) => {
        if (e.target.value === 'rr') {
            quantumContainer.classList.remove('hidden');
            quantumContainer.classList.add('animate-slide-down');
        } else {
            quantumContainer.classList.add('hidden');
            quantumContainer.classList.remove('animate-slide-down');
        }
        if (algoBadge) algoBadge.textContent = algoNames[e.target.value] || e.target.value.toUpperCase();
    });

    processForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const atInput = document.getElementById('arrival-time').value;
        const btInput = document.getElementById('burst-time').value;
        
        // Validation
        if (atInput === '' || btInput === '' || parseInt(btInput) <= 0) {
            formError.classList.remove('hidden');
            return;
        } else {
            formError.classList.add('hidden');
        }

        const at = parseInt(atInput);
        const bt = parseInt(btInput);

        processes.push({
            id: `P${processIdCounter}`,
            at: at,
            bt: bt,
            color: colors[(processIdCounter - 1) % colors.length]
        });
        
        processIdCounter++;

        UIManager.updateProcessTable(processes, removeProcess);
        processForm.reset();
        document.getElementById('arrival-time').focus();
    });

    randomBtn.addEventListener('click', () => {
        const at = Math.floor(Math.random() * 10);
        const bt = Math.floor(Math.random() * 10) + 1;
        
        processes.push({
            id: `P${processIdCounter}`,
            at: at,
            bt: bt,
            color: colors[(processIdCounter - 1) % colors.length]
        });
        
        processIdCounter++;
        UIManager.updateProcessTable(processes, removeProcess);
        formError.classList.add('hidden');
    });

    resetBtn.addEventListener('click', () => {
        processes = [];
        processIdCounter = 1;
        UIManager.updateProcessTable(processes, removeProcess);
        UIManager.hideResults();
        processForm.reset();
        formError.classList.add('hidden');
    });

    simulateBtn.addEventListener('click', () => {
        const algo = algorithmSelect.value;
        let schedule = [];
        
        // Deep copy process array for simulation (so original stays intact for reset/re-run)
        let procs = JSON.parse(JSON.stringify(processes));

        // Router
        switch (algo) {
            case 'fcfs':
                schedule = simulateFCFS(procs); break;
            case 'sjf':
                schedule = simulateSJF(procs); break;
            case 'srtf':
                schedule = simulateSRTF(procs); break;
            case 'rr':
                const quantum = parseInt(document.getElementById('quantum').value) || 2;
                schedule = simulateRR(procs, quantum); break;
        }

        // Render Results
        UIManager.renderResults(schedule, procs);

        // Render CPU Performance Graph (static canvas)
        ChartManager.renderChart(procs);
    });

    // Callback for remove buttons
    function removeProcess(index) {
        processes.splice(index, 1);
        UIManager.updateProcessTable(processes, removeProcess);
    }
});
