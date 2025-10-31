// Demo logic for 91 Club style prediction game
(function(){
  // Elements
  const balanceEl = document.getElementById('balance');
  const betAmountEl = document.getElementById('betAmount');
  const placeBetBtn = document.getElementById('placeBetBtn');
  const resetDemoBtn = document.getElementById('resetDemoBtn');
  const messageEl = document.getElementById('message');
  const historyList = document.getElementById('historyList');
  const numberChoices = document.getElementById('numberChoices');
  const modeSelect = document.getElementById('modeSelect');
  const manualControls = document.getElementById('manualControls');
  const manualNumber = document.getElementById('manualNumber');
  const manualColor = document.getElementById('manualColor');
  const setManualBtn = document.getElementById('setManualBtn');
  const usernameDisplay = document.getElementById('username');
  const changeUserBtn = document.getElementById('changeUserBtn');

  // State (stored in localStorage for demo persistence)
  const STORAGE_KEY = 'demo91_state_v1';
  const defaultState = {
    username: 'Bhoi123',
    balance: 10000,
    history: [],
    manualResult: { number:7, color:'red' }
  };
  let state = loadState();

  // Initialize UI
  function init(){
    usernameDisplay.textContent = state.username;
    updateBalanceUI();
    renderNumbers();
    renderHistory();
    bindChoices();
    toggleManual();
  }

  function loadState(){
    try{
      const raw = localStorage.getItem(STORAGE_KEY);
      if(raw) return JSON.parse(raw);
    }catch(e){}
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultState));
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  }

  function saveState(){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function updateBalanceUI(){
    balanceEl.textContent = '₹' + Number(state.balance).toLocaleString('en-IN');
  }

  function renderNumbers(){
    numberChoices.innerHTML = '';
    for(let i=1;i<=10;i++){
      const btn = document.createElement('button');
      btn.className = 'choice';
      btn.textContent = i;
      btn.dataset.type = 'number';
      btn.dataset.value = i;
      numberChoices.appendChild(btn);
    }
  }

  // bind dynamic choice buttons
  function bindChoices(){
    document.querySelectorAll('.choice').forEach(btn=>{
      btn.addEventListener('click', ()=> {
        // toggle selection for same type except number (only one number at a time)
        const type = btn.dataset.type;
        if(type === 'number'){
          document.querySelectorAll('.choice[data-type="number"]').forEach(b=>b.classList.remove('selected'));
          btn.classList.add('selected');
        } else {
          // toggle single selection per type
          document.querySelectorAll(\`.choice[data-type="\${type}"]\`).forEach(b=>b.classList.remove('selected'));
          btn.classList.add('selected');
        }
      });
    });
  }

  // Utilities
  function getSelected(){
    const sizeBtn = document.querySelector('.choice[data-type="size"].selected');
    const numberBtn = document.querySelector('.choice[data-type="number"].selected');
    const colorBtn = document.querySelector('.choice[data-type="color"].selected');
    return {
      size: sizeBtn ? sizeBtn.dataset.value : null,
      number: numberBtn ? Number(numberBtn.dataset.value) : null,
      color: colorBtn ? colorBtn.dataset.value : null
    };
  }

  function randomResult(){
    const number = Math.floor(Math.random()*10) + 1;
    const colors = ['red','green','violet'];
    const color = colors[Math.floor(Math.random()*colors.length)];
    return { number, color, size: number>5 ? 'big' : 'small' };
  }

  function evaluateBet(bet, result){
    // Payout rules (demo):
    // - Correct size (big/small): 1x (double total: win = bet)
    // - Correct number: 9x (win = bet * 9)  [simulating higher reward]
    // - Correct color: 2x (win = bet * 2)
    // Multiple correct picks accumulate (number > color > size priority)
    let win = 0;
    let reasons = [];

    if(bet.size && bet.size === result.size){
      win += bet.amount * 1;
      reasons.push('Size matched');
    }
    if(bet.number !== null && bet.number === result.number){
      win += bet.amount * 9;
      reasons.push('Number matched');
    }
    if(bet.color && bet.color === result.color){
      win += bet.amount * 2;
      reasons.push('Color matched');
    }
    return { win, reasons };
  }

  function appendHistory(entry){
    state.history.unshift(entry);
    if(state.history.length>20) state.history.pop();
    saveState();
    renderHistory();
  }

  function renderHistory(){
    historyList.innerHTML = '';
    state.history.forEach(h=>{
      const li = document.createElement('li');
      li.innerHTML = '<div>'+h.display+'</div><div>'+h.balanceAfter+'</div>';
      historyList.appendChild(li);
    });
  }

  // Place bet action
  placeBetBtn.addEventListener('click', ()=> {
    const betAmount = Number(betAmountEl.value) || 0;
    if(betAmount <=0) { showMessage('Bet amount must be > 0'); return; }
    if(betAmount > state.balance){ showMessage('Insufficient balance for this bet'); return; }

    const selected = getSelected();
    if(!selected.size && selected.number === null && !selected.color){
      showMessage('Select at least one bet option (size / number / color)');
      return;
    }

    // consume balance
    state.balance -= betAmount;

    // determine result
    let result = null;
    if(modeSelect.value === 'random'){
      result = randomResult();
    } else {
      result = { number: Number(manualNumber.value), color: manualColor.value, size: Number(manualNumber.value) > 5 ? 'big' : 'small' };
      state.manualResult = { number: result.number, color: result.color };
    }

    const evalRes = evaluateBet({ amount: betAmount, size: selected.size, number: selected.number, color: selected.color }, result);
    const netWin = evalRes.win;
    state.balance += netWin;

    const entry = {
      display: 'Res: #' + result.number + ' (' + result.color + ') — Picked: ' + (selected.number||selected.size||selected.color),
      balanceAfter: '₹' + Number(state.balance).toLocaleString('en-IN')
    };
    appendHistory(entry);
    updateBalanceUI();

    // show message
    if(netWin>0){
      showMessage('You WON ₹' + netWin.toLocaleString('en-IN') + ' — ' + evalRes.reasons.join(', '));
    } else {
      showMessage('No win. Result was #' + result.number + ' ('+result.color+')');
    }

    // re-bind (choice buttons removed/added)
    bindChoices();
  });

  // Reset demo
  resetDemoBtn.addEventListener('click', ()=>{
    if(!confirm('Reset demo to default state?')) return;
    state = JSON.parse(JSON.stringify(defaultState));
    saveState();
    init();
    showMessage('Demo reset.');
  });

  // Mode toggle
  modeSelect.addEventListener('change', toggleManual);
  function toggleManual(){
    if(modeSelect.value === 'manual'){
      manualControls.classList.remove('hidden');
    } else {
      manualControls.classList.add('hidden');
    }
  }
  setManualBtn.addEventListener('click', ()=>{
    const n = Number(manualNumber.value);
    if(n<1 || n>10){ alert('Number must be 1–10'); return; }
    state.manualResult = { number: n, color: manualColor.value };
    saveState();
    showMessage('Manual result set to #' + n + ' (' + manualColor.value + ')');
  });

  // username change
  changeUserBtn.addEventListener('click', ()=>{
    const u = prompt('Enter username for demo (local only)', state.username || 'Bhoi123');
    if(!u) return;
    state.username = u;
    usernameDisplay.textContent = u;
    saveState();
    showMessage('Username set to ' + u);
  });

  function showMessage(text){
    messageEl.textContent = text;
    setTimeout(()=> {
      if(messageEl.textContent === text) messageEl.textContent = '';
    }, 6000);
  }

  // init
  init();

})();