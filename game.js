// ===== CONSTANTS AND CONFIGURATION =====
const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const RANK_VALUES = {
    'A': 11, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
    'J': 10, 'Q': 10, 'K': 10
};

// ===== GAME STATE =====
let gameState = {
    balance: 1000,
    currentBet: 0,
    deck: [],
    playerHand: [],
    dealerHand: [],
    gamePhase: 'betting', // betting, playing, dealer, finished
    canDouble: false,
    canSplit: false,
    canSurrender: false,
    canInsurance: false,
    stats: {
        totalHands: 0,
        handsWon: 0,
        handsLost: 0,
        pushes: 0,
        blackjacks: 0,
        biggestWin: 0,
        totalWon: 0,
        totalLost: 0
    }
};

// ===== DOM ELEMENTS =====
const elements = {
    // Modals
    welcomeModal: document.getElementById('welcomeModal'),
    rulesModal: document.getElementById('rulesModal'),
    statsModal: document.getElementById('statsModal'),
    gameContainer: document.getElementById('gameContainer'),
    
    // Inputs
    startingMoney: document.getElementById('startingMoney'),
    
    // Displays
    balance: document.getElementById('balance'),
    currentBet: document.getElementById('currentBet'),
    dealerValue: document.getElementById('dealerValue'),
    playerValue: document.getElementById('playerValue'),
    gameMessage: document.getElementById('gameMessage'),
    
    // Card containers
    dealerCards: document.getElementById('dealerCards'),
    playerCards: document.getElementById('playerCards'),
    
    // Buttons
    startGame: document.getElementById('startGame'),
    dealBtn: document.getElementById('dealBtn'),
    hitBtn: document.getElementById('hitBtn'),
    standBtn: document.getElementById('standBtn'),
    doubleBtn: document.getElementById('doubleBtn'),
    splitBtn: document.getElementById('splitBtn'),
    surrenderBtn: document.getElementById('surrenderBtn'),
    insuranceBtn: document.getElementById('insuranceBtn'),
    
    // Chips
    chipsArea: document.getElementById('chipsArea'),
    
    // Stats
    totalHands: document.getElementById('totalHands'),
    handsWon: document.getElementById('handsWon'),
    handsLost: document.getElementById('handsLost'),
    pushes: document.getElementById('pushes'),
    blackjacks: document.getElementById('blackjacks'),
    winRate: document.getElementById('winRate'),
    biggestWin: document.getElementById('biggestWin'),
    netProfit: document.getElementById('netProfit')
};

// ===== INITIALIZATION =====
function init() {
    loadGameState();
    setupEventListeners();
}

function setupEventListeners() {
    // Start game
    elements.startGame.addEventListener('click', startNewGame);
    
    // Action buttons
    elements.dealBtn.addEventListener('click', dealCards);
    elements.hitBtn.addEventListener('click', hit);
    elements.standBtn.addEventListener('click', stand);
    elements.doubleBtn.addEventListener('click', doubleDown);
    elements.splitBtn.addEventListener('click', split);
    elements.surrenderBtn.addEventListener('click', surrender);
    elements.insuranceBtn.addEventListener('click', insurance);
    
    // Chips
    const chips = elements.chipsArea.querySelectorAll('.chip[data-value]');
    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            const value = parseInt(chip.dataset.value);
            placeBet(value);
        });
    });
    
    // Clear bet
    const clearChip = elements.chipsArea.querySelector('.chip-clear');
    clearChip.addEventListener('click', clearBet);
    
    // Enter key on starting money
    elements.startingMoney.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') startNewGame();
    });
}

// ===== GAME STATE MANAGEMENT =====
function loadGameState() {
    const saved = localStorage.getItem('blackjackGame');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            gameState.balance = data.balance || 1000;
            gameState.stats = data.stats || gameState.stats;
        } catch (e) {
            console.error('Error loading game state:', e);
        }
    }
}

function saveGameState() {
    localStorage.setItem('blackjackGame', JSON.stringify({
        balance: gameState.balance,
        stats: gameState.stats
    }));
}

function startNewGame() {
    const startingMoney = parseInt(elements.startingMoney.value);
    
    if (startingMoney < 100 || startingMoney > 100000) {
        alert('Enter an amount between $100 and $100,000');
        return;
    }
    
    gameState.balance = startingMoney;
    saveGameState();
    
    elements.welcomeModal.classList.remove('active');
    elements.gameContainer.classList.remove('hidden');
    
    updateDisplay();
    setMessage('Place a bet to start');
}

// ===== DECK MANAGEMENT =====
function createDeck(numDecks = 6) {
    const deck = [];
    for (let d = 0; d < numDecks; d++) {
        for (let suit of SUITS) {
            for (let rank of RANKS) {
                deck.push({ rank, suit });
            }
        }
    }
    return shuffleDeck(deck);
}

function shuffleDeck(deck) {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

function dealCard(hidden = false) {
    if (gameState.deck.length < 20) {
        gameState.deck = createDeck(6);
    }
    const card = gameState.deck.pop();
    card.hidden = hidden;
    return card;
}

// ===== CALCULATIONS =====
function calculateHandValue(hand) {
    let value = 0;
    let aces = 0;
    
    for (let card of hand) {
        if (card.hidden) continue;
        
        if (card.rank === 'A') {
            aces++;
            value += 11;
        } else {
            value += RANK_VALUES[card.rank];
        }
    }
    
    // Adjust for aces
    while (value > 21 && aces > 0) {
        value -= 10;
        aces--;
    }
    
    return value;
}

function isBlackjack(hand) {
    return hand.length === 2 && calculateHandValue(hand) === 21;
}

function isBust(hand) {
    return calculateHandValue(hand) > 21;
}

function isSoftHand(hand) {
    let value = 0;
    let hasAce = false;
    
    for (let card of hand) {
        if (card.hidden) continue;
        if (card.rank === 'A') hasAce = true;
        value += RANK_VALUES[card.rank];
    }
    
    return hasAce && value <= 21 && (value - 10) < 21;
}

// ===== BETTING =====
function placeBet(amount) {
    if (gameState.gamePhase !== 'betting') {
        setMessage('Cannot place bet during dealing');
        return;
    }
    
    if (gameState.currentBet + amount > gameState.balance) {
        setMessage('Insufficient funds');
        return;
    }
    
    if (gameState.currentBet + amount > 10000) {
        setMessage('Maximum bet is $10,000');
        return;
    }
    
    gameState.currentBet += amount;
    updateDisplay();
    
    if (gameState.currentBet >= 5) {
        elements.dealBtn.disabled = false;
        setMessage('Click DEAL to start');
    }
}

function clearBet() {
    if (gameState.gamePhase !== 'betting') return;
    
    gameState.currentBet = 0;
    elements.dealBtn.disabled = true;
    updateDisplay();
    setMessage('Place a bet to start');
}

// ===== DEALING CARDS =====
function dealCards() {
    if (gameState.currentBet < 5) {
        setMessage('Minimum bet is $5');
        return;
    }
    
    if (gameState.currentBet > gameState.balance) {
        setMessage('Insufficient funds');
        return;
    }
    
    // Deduct bet
    gameState.balance -= gameState.currentBet;
    
    // Reset
    gameState.playerHand = [];
    gameState.dealerHand = [];
    elements.playerCards.innerHTML = '';
    elements.dealerCards.innerHTML = '';
    
    // Create new deck if needed
    if (!gameState.deck.length) {
        gameState.deck = createDeck(6);
    }
    
    // Change phase
    gameState.gamePhase = 'playing';
    
    // Deal cards with animation
    setTimeout(() => {
        gameState.playerHand.push(dealCard());
        renderCard(gameState.playerHand[0], elements.playerCards);
    }, 200);
    
    setTimeout(() => {
        gameState.dealerHand.push(dealCard());
        renderCard(gameState.dealerHand[0], elements.dealerCards);
    }, 500);
    
    setTimeout(() => {
        gameState.playerHand.push(dealCard());
        renderCard(gameState.playerHand[1], elements.playerCards);
    }, 800);
    
    setTimeout(() => {
        gameState.dealerHand.push(dealCard(true));
        renderCard(gameState.dealerHand[1], elements.dealerCards);
        
        // Check game conditions
        checkInitialConditions();
    }, 1100);
    
    updateDisplay();
    disableButtons();
    setMessage('Dealing cards...');
}

function checkInitialConditions() {
    const playerBlackjack = isBlackjack(gameState.playerHand);
    const dealerUpCard = gameState.dealerHand[0];
    
    // Check for player blackjack
    if (playerBlackjack) {
        // Reveal dealer card
        gameState.dealerHand[1].hidden = false;
        revealDealerCard();
        
        setTimeout(() => {
            const dealerBlackjack = isBlackjack(gameState.dealerHand);
            
            if (dealerBlackjack) {
                // Push
                gameState.balance += gameState.currentBet;
                gameState.stats.pushes++;
                gameState.stats.totalHands++;
                setMessage('Push - both have Blackjack!', 'info');
            } else {
                // Player wins with blackjack (3:2)
                const winAmount = Math.floor(gameState.currentBet * 2.5);
                gameState.balance += winAmount;
                gameState.stats.handsWon++;
                gameState.stats.blackjacks++;
                gameState.stats.totalHands++;
                gameState.stats.totalWon += (winAmount - gameState.currentBet);
                
                if (winAmount > gameState.stats.biggestWin) {
                    gameState.stats.biggestWin = winAmount;
                }
                
                setMessage(`BLACKJACK! You win $${winAmount - gameState.currentBet}!`, 'blackjack');
            }
            
            endRound();
        }, 1000);
        
        return;
    }
    
    // Check for insurance
    if (dealerUpCard.rank === 'A') {
        gameState.canInsurance = true;
        elements.insuranceBtn.classList.remove('hidden');
        elements.insuranceBtn.disabled = false;
        setMessage('Dealer has an Ace - insurance available');
    } else {
        setMessage('Your turn - HIT or STAND?');
    }
    
    // Check for other options
    gameState.canSurrender = true;
    gameState.canDouble = gameState.balance >= gameState.currentBet;
    
    // Check for split
    if (gameState.playerHand[0].rank === gameState.playerHand[1].rank &&
        gameState.balance >= gameState.currentBet) {
        gameState.canSplit = true;
    }
    
    updateButtons();
    updateDisplay();
}

// ===== PLAYER ACTIONS =====
function hit() {
    const card = dealCard();
    gameState.playerHand.push(card);
    renderCard(card, elements.playerCards);
    
    setTimeout(() => {
        updateDisplay();
        
        if (isBust(gameState.playerHand)) {
            setMessage('YOU LOSE! You exceeded 21', 'lose');
            gameState.stats.handsLost++;
            gameState.stats.totalHands++;
            gameState.stats.totalLost += gameState.currentBet;
            endRound();
        } else if (calculateHandValue(gameState.playerHand) === 21) {
            stand();
        } else {
            gameState.canSurrender = false;
            gameState.canDouble = false;
            updateButtons();
            setMessage('HIT or STAND?');
        }
    }, 500);
}

function stand() {
    gameState.gamePhase = 'dealer';
    disableButtons();
    setMessage('Dealer\'s turn...');
    
    // Reveal dealer's hidden card
    gameState.dealerHand[1].hidden = false;
    revealDealerCard();
    
    setTimeout(() => {
        playDealerHand();
    }, 1000);
}

function doubleDown() {
    if (gameState.balance < gameState.currentBet) {
        setMessage('Insufficient funds to double down');
        return;
    }
    
    // Double the bet
    gameState.balance -= gameState.currentBet;
    gameState.currentBet *= 2;
    updateDisplay();
    
    // Deal one card
    const card = dealCard();
    gameState.playerHand.push(card);
    renderCard(card, elements.playerCards);
    
    setTimeout(() => {
        updateDisplay();
        
        if (isBust(gameState.playerHand)) {
            setMessage('YOU LOSE! You exceeded 21', 'lose');
            gameState.stats.handsLost++;
            gameState.stats.totalHands++;
            gameState.stats.totalLost += gameState.currentBet;
            endRound();
        } else {
            stand();
        }
    }, 500);
}

function split() {
    // Simplified - not fully implemented yet
    setMessage('Split will be available soon!');
    // TODO: Implement split functionality
}

function surrender() {
    // Return half the bet
    const returnAmount = Math.floor(gameState.currentBet / 2);
    gameState.balance += returnAmount;
    
    gameState.stats.handsLost++;
    gameState.stats.totalHands++;
    gameState.stats.totalLost += (gameState.currentBet - returnAmount);
    
    setMessage(`You surrendered - returned $${returnAmount}`);
    endRound();
}

function insurance() {
    // Simplified insurance
    setMessage('Insurance will be available soon!');
    elements.insuranceBtn.disabled = true;
    // TODO: Implement insurance functionality
}

// ===== DEALER'S TURN =====
function playDealerHand() {
    updateDisplay();
    
    const dealerValue = calculateHandValue(gameState.dealerHand);
    
    // Dealer must hit on 16 and stand on 17
    if (dealerValue < 17) {
        setTimeout(() => {
            const card = dealCard();
            gameState.dealerHand.push(card);
            renderCard(card, elements.dealerCards);
            
            setTimeout(() => {
                playDealerHand();
            }, 800);
        }, 1000);
    } else {
        setTimeout(() => {
            determineWinner();
        }, 1000);
    }
}

// ===== DETERMINE WINNER =====
function determineWinner() {
    const playerValue = calculateHandValue(gameState.playerHand);
    const dealerValue = calculateHandValue(gameState.dealerHand);
    const dealerBust = isBust(gameState.dealerHand);
    
    gameState.stats.totalHands++;
    
    if (dealerBust) {
        // Dealer bust - player wins
        const winAmount = gameState.currentBet * 2;
        gameState.balance += winAmount;
        gameState.stats.handsWon++;
        gameState.stats.totalWon += gameState.currentBet;
        
        if (winAmount > gameState.stats.biggestWin) {
            gameState.stats.biggestWin = winAmount;
        }
        
        setMessage(`WIN! Dealer busted. You won $${gameState.currentBet}!`, 'win');
    } else if (playerValue > dealerValue) {
        // Player wins
        const winAmount = gameState.currentBet * 2;
        gameState.balance += winAmount;
        gameState.stats.handsWon++;
        gameState.stats.totalWon += gameState.currentBet;
        
        if (winAmount > gameState.stats.biggestWin) {
            gameState.stats.biggestWin = winAmount;
        }
        
        setMessage(`WIN! ${playerValue} vs ${dealerValue}. You won $${gameState.currentBet}!`, 'win');
    } else if (playerValue < dealerValue) {
        // Dealer wins
        gameState.stats.handsLost++;
        gameState.stats.totalLost += gameState.currentBet;
        setMessage(`LOSE! ${playerValue} vs ${dealerValue}. You lost $${gameState.currentBet}.`, 'lose');
    } else {
        // Push
        gameState.balance += gameState.currentBet;
        gameState.stats.pushes++;
        setMessage(`PUSH! Both have ${playerValue}.`);
    }
    
    endRound();
}

// ===== END ROUND =====
function endRound() {
    gameState.gamePhase = 'finished';
    saveGameState();
    updateDisplay();
    disableButtons();
    
    // Check for bankruptcy
    if (gameState.balance < 5) {
        setTimeout(() => {
            alert('Bankruptcy! You have run out of money.');
            resetGame();
        }, 2000);
        return;
    }
    
    // Enable new round after delay
    setTimeout(() => {
        gameState.gamePhase = 'betting';
        gameState.currentBet = 0;
        gameState.canDouble = false;
        gameState.canSplit = false;
        gameState.canSurrender = false;
        gameState.canInsurance = false;
        
        updateDisplay();
        updateButtons();
        setMessage('Place your bet for the next round');
    }, 3000);
}

// ===== RENDER CARDS =====
function renderCard(card, container) {
    const cardElement = document.createElement('div');
    cardElement.className = 'card';
    
    if (card.hidden) {
        cardElement.classList.add('hidden');
    } else {
        const color = (card.suit === '♥' || card.suit === '♦') ? 'red' : 'black';
        cardElement.classList.add(color);
        
        cardElement.innerHTML = `
            <div class="card-corner">
                <span class="card-rank">${card.rank}</span>
            </div>
            <div class="card-center">
                <span class="card-suit">${card.suit}</span>
            </div>
        `;
    }
    
    container.appendChild(cardElement);
}

function revealDealerCard() {
    const cards = elements.dealerCards.querySelectorAll('.card');
    cards.forEach((cardEl, index) => {
        if (gameState.dealerHand[index] && !gameState.dealerHand[index].hidden) {
            const card = gameState.dealerHand[index];
            const color = (card.suit === '♥' || card.suit === '♦') ? 'red' : 'black';
            
            cardEl.classList.remove('hidden');
            cardEl.classList.add(color);
            cardEl.innerHTML = `
                <div class="card-corner">
                    <span class="card-rank">${card.rank}</span>
                </div>
                <div class="card-center">
                    <span class="card-suit">${card.suit}</span>
                </div>
            `;
        }
    });
    
    updateDisplay();
}

// ===== DISPLAY UPDATE =====
function updateDisplay() {
    // Balance and bet
    elements.balance.textContent = `$${gameState.balance}`;
    elements.currentBet.textContent = `$${gameState.currentBet}`;
    
    // Hand values
    const playerValue = calculateHandValue(gameState.playerHand);
    const dealerVisibleValue = gameState.gamePhase === 'betting' || gameState.gamePhase === 'playing'
        ? (gameState.dealerHand.length > 0 ? RANK_VALUES[gameState.dealerHand[0].rank] : 0)
        : calculateHandValue(gameState.dealerHand);
    
    elements.playerValue.textContent = playerValue;
    elements.dealerValue.textContent = dealerVisibleValue;
    
    // Add animation class
    elements.playerValue.classList.add('value-update');
    setTimeout(() => elements.playerValue.classList.remove('value-update'), 400);
}

function setMessage(text, type = '') {
    elements.gameMessage.textContent = text;
    elements.gameMessage.className = 'message';
    if (type) {
        elements.gameMessage.classList.add(type);
    }
}

// ===== BUTTON MANAGEMENT =====
function updateButtons() {
    const canAct = gameState.gamePhase === 'playing';
    
    elements.dealBtn.disabled = gameState.gamePhase !== 'betting' || gameState.currentBet < 5;
    elements.hitBtn.disabled = !canAct;
    elements.standBtn.disabled = !canAct;
    elements.doubleBtn.disabled = !canAct || !gameState.canDouble;
    elements.surrenderBtn.disabled = !canAct || !gameState.canSurrender;
    
    // Split
    if (gameState.canSplit && canAct) {
        elements.splitBtn.classList.remove('hidden');
        elements.splitBtn.disabled = false;
    } else {
        elements.splitBtn.classList.add('hidden');
    }
    
    // Insurance
    if (gameState.canInsurance && canAct) {
        elements.insuranceBtn.classList.remove('hidden');
        elements.insuranceBtn.disabled = false;
    } else {
        elements.insuranceBtn.classList.add('hidden');
    }
}

function disableButtons() {
    elements.dealBtn.disabled = true;
    elements.hitBtn.disabled = true;
    elements.standBtn.disabled = true;
    elements.doubleBtn.disabled = true;
    elements.splitBtn.disabled = true;
    elements.surrenderBtn.disabled = true;
    elements.insuranceBtn.disabled = true;
}

// ===== MODALS =====
function showRules() {
    elements.rulesModal.classList.add('active');
}

function closeRules() {
    elements.rulesModal.classList.remove('active');
}

function showStats() {
    updateStatsDisplay();
    elements.statsModal.classList.add('active');
}

function closeStats() {
    elements.statsModal.classList.remove('active');
}

function updateStatsDisplay() {
    elements.totalHands.textContent = gameState.stats.totalHands;
    elements.handsWon.textContent = gameState.stats.handsWon;
    elements.handsLost.textContent = gameState.stats.handsLost;
    elements.pushes.textContent = gameState.stats.pushes;
    elements.blackjacks.textContent = gameState.stats.blackjacks;
    
    const winRate = gameState.stats.totalHands > 0
        ? ((gameState.stats.handsWon / gameState.stats.totalHands) * 100).toFixed(1)
        : 0;
    elements.winRate.textContent = `${winRate}%`;
    
    elements.biggestWin.textContent = `$${gameState.stats.biggestWin}`;
    
    const netProfit = gameState.stats.totalWon - gameState.stats.totalLost;
    elements.netProfit.textContent = `$${netProfit >= 0 ? '+' : ''}${netProfit}`;
    elements.netProfit.style.color = netProfit >= 0 ? '#4caf50' : '#f44336';
}

function resetStats() {
    if (confirm('Are you sure you want to reset all statistics?')) {
        gameState.stats = {
            totalHands: 0,
            handsWon: 0,
            handsLost: 0,
            pushes: 0,
            blackjacks: 0,
            biggestWin: 0,
            totalWon: 0,
            totalLost: 0
        };
        saveGameState();
        updateStatsDisplay();
    }
}

function newGame() {
    if (confirm('Start a new game? Your current balance will be reset.')) {
        resetGame();
    }
}

function resetGame() {
    gameState.balance = 1000;
    gameState.currentBet = 0;
    gameState.playerHand = [];
    gameState.dealerHand = [];
    gameState.gamePhase = 'betting';
    gameState.deck = createDeck(6);
    
    elements.playerCards.innerHTML = '';
    elements.dealerCards.innerHTML = '';
    
    saveGameState();
    updateDisplay();
    updateButtons();
    setMessage('Place your bet to start');
}

// ===== INITIALIZATION AFTER LOADING =====
document.addEventListener('DOMContentLoaded', init);

// Export functions for HTML onclick handlers
window.showRules = showRules;
window.closeRules = closeRules;
window.showStats = showStats;
window.closeStats = closeStats;
window.resetStats = resetStats;
window.newGame = newGame;
