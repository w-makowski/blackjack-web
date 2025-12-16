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
    insuranceBet: 0,
    deck: [],
    playerHand: [],
    dealerHand: [],
    splitHand: null,
    currentHand: 'main', // 'main' or 'split'
    gamePhase: 'betting', // betting, playing, dealer, finished
    canDouble: false,
    canSplit: false,
    canSurrender: false,
    canInsurance: false,
    hasInsurance: false,
    isSplit: false,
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
    gameState.splitHand = null;
    gameState.currentHand = 'main';
    gameState.isSplit = false;
    gameState.insuranceBet = 0;
    gameState.hasInsurance = false;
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
        setMessage('Dealer has Ace - insurance available');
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
    const currentHandArray = gameState.currentHand === 'split' ? gameState.splitHand : gameState.playerHand;
    currentHandArray.push(card);
    
    renderCard(card, elements.playerCards);
    
    setTimeout(() => {
        updateDisplay();
        
        if (isBust(currentHandArray)) {
            if (gameState.isSplit && gameState.currentHand === 'main') {
                // Switch to split hand
                setMessage('Main hand bust! Playing split hand...');
                gameState.currentHand = 'split';
                setTimeout(() => {
                    updateButtons();
                    updateDisplay();
                    setMessage('Split hand - HIT or STAND?');
                }, 1500);
            } else if (gameState.isSplit && gameState.currentHand === 'split') {
                // Both hands bust
                setMessage('Both hands bust!', 'lose');
                gameState.stats.handsLost++;
                gameState.stats.totalHands++;
                gameState.stats.totalLost += gameState.currentBet * 2;
                endRound();
            } else {
                // Regular bust
                setMessage('BUST! You exceeded 21', 'lose');
                gameState.stats.handsLost++;
                gameState.stats.totalHands++;
                gameState.stats.totalLost += gameState.currentBet;
                endRound();
            }
        } else if (calculateHandValue(currentHandArray) === 21) {
            stand();
        } else {
            gameState.canSurrender = false;
            gameState.canDouble = false;
            gameState.canSplit = false;
            updateButtons();
            setMessage('HIT or STAND?');
        }
    }, 500);
}

function stand() {
    if (gameState.isSplit && gameState.currentHand === 'main') {
        // Switch to split hand
        setMessage('Playing split hand...');
        gameState.currentHand = 'split';
        setTimeout(() => {
            updateButtons();
            updateDisplay();
            setMessage('Split hand - HIT or STAND?');
        }, 1000);
        return;
    }
    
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
        setMessage('Insufficient funds to double');
        return;
    }
    
    // Double the bet
    gameState.balance -= gameState.currentBet;
    gameState.currentBet *= 2;
    updateDisplay();
    
    // Deal one card
    const card = dealCard();
    const currentHandArray = gameState.currentHand === 'split' ? gameState.splitHand : gameState.playerHand;
    currentHandArray.push(card);
    renderCard(card, elements.playerCards);
    
    setTimeout(() => {
        updateDisplay();
        
        if (isBust(currentHandArray)) {
            setMessage('BUST! You exceeded 21', 'lose');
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
    if (gameState.balance < gameState.currentBet) {
        setMessage('Insufficient funds to split');
        return;
    }
    
    // Deduct additional bet
    gameState.balance -= gameState.currentBet;
    
    // Create split hand
    gameState.splitHand = [gameState.playerHand.pop()];
    gameState.isSplit = true;
    gameState.canSplit = false;
    gameState.canDouble = false;
    gameState.canSurrender = false;
    
    // Deal additional cards to both hands
    const card1 = dealCard();
    const card2 = dealCard();
    
    gameState.playerHand.push(card1);
    gameState.splitHand.push(card2);
    
    // Clear and re-render cards
    elements.playerCards.innerHTML = '';
    gameState.playerHand.forEach(card => renderCard(card, elements.playerCards));
    
    setTimeout(() => {
        gameState.splitHand.forEach(card => renderCard(card, elements.playerCards));
        updateDisplay();
        updateButtons();
        setMessage('Split! Playing main hand first');
    }, 600);
}

function surrender() {
    // Return half the bet
    const returnAmount = Math.floor(gameState.currentBet / 2);
    gameState.balance += returnAmount;
    
    gameState.stats.handsLost++;
    gameState.stats.totalHands++;
    gameState.stats.totalLost += (gameState.currentBet - returnAmount);
    
    setMessage(`Surrendered - $${returnAmount} returned`);
    endRound();
}

function insurance() {
    const insuranceAmount = Math.floor(gameState.currentBet / 2);
    
    if (gameState.balance < insuranceAmount) {
        setMessage('Insufficient funds for insurance');
        return;
    }
    
    gameState.insuranceBet = insuranceAmount;
    gameState.balance -= insuranceAmount;
    gameState.hasInsurance = true;
    elements.insuranceBtn.disabled = true;
    elements.insuranceBtn.classList.add('hidden');
    
    saveGameState();
    updateDisplay();
    setMessage(`Insurance placed: $${insuranceAmount}`);
    
    // Check if dealer has blackjack immediately
    setTimeout(() => {
        checkDealerBlackjackForInsurance();
    }, 1500);
}

function checkDealerBlackjackForInsurance() {
    // Peek at dealer's hole card for blackjack
    const dealerValue = calculateHandValue(gameState.dealerHand);
    
    if (isBlackjack(gameState.dealerHand)) {
        // Insurance wins 2:1
        const insuranceWin = gameState.insuranceBet * 3;
        gameState.balance += insuranceWin;
        setMessage(`Dealer has Blackjack! Insurance pays $${insuranceWin - gameState.insuranceBet}`, 'win');
        
        // Continue with main hand resolution
        setTimeout(() => {
            gameState.dealerHand[1].hidden = false;
            revealDealerCard();
            
            setTimeout(() => {
                if (isBlackjack(gameState.playerHand)) {
                    // Push on main bet
                    gameState.balance += gameState.currentBet;
                    gameState.stats.pushes++;
                    setMessage('Push - both have Blackjack');
                } else {
                    // Lose main bet
                    gameState.stats.handsLost++;
                    gameState.stats.totalLost += gameState.currentBet;
                    setMessage('Dealer Blackjack - you lose', 'lose');
                }
                gameState.stats.totalHands++;
                endRound();
            }, 1500);
        }, 1500);
    } else {
        // Insurance loses
        setMessage('No dealer Blackjack - insurance lost');
        setTimeout(() => {
            setMessage('Your turn - HIT or STAND?');
            updateButtons();
        }, 1500);
    }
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
    const dealerValue = calculateHandValue(gameState.dealerHand);
    const dealerBust = isBust(gameState.dealerHand);
    
    gameState.stats.totalHands++;
    
    if (gameState.isSplit) {
        // Evaluate both hands
        const mainValue = calculateHandValue(gameState.playerHand);
        const splitValue = calculateHandValue(gameState.splitHand);
        const mainBust = isBust(gameState.playerHand);
        const splitBust = isBust(gameState.splitHand);
        
        let totalWin = 0;
        let handsWon = 0;
        let handsLost = 0;
        
        // Evaluate main hand
        if (!mainBust) {
            if (dealerBust || mainValue > dealerValue) {
                totalWin += gameState.currentBet * 2;
                handsWon++;
            } else if (mainValue < dealerValue) {
                handsLost++;
            } else {
                totalWin += gameState.currentBet; // Push
            }
        } else {
            handsLost++;
        }
        
        // Evaluate split hand
        if (!splitBust) {
            if (dealerBust || splitValue > dealerValue) {
                totalWin += gameState.currentBet * 2;
                handsWon++;
            } else if (splitValue < dealerValue) {
                handsLost++;
            } else {
                totalWin += gameState.currentBet; // Push
            }
        } else {
            handsLost++;
        }
        
        gameState.balance += totalWin;
        
        if (handsWon > handsLost) {
            gameState.stats.handsWon++;
            gameState.stats.totalWon += totalWin - (gameState.currentBet * 2);
            setMessage(`Won ${handsWon} hand(s)! +$${totalWin - (gameState.currentBet * 2)}`, 'win');
        } else if (handsLost > handsWon) {
            gameState.stats.handsLost++;
            gameState.stats.totalLost += (gameState.currentBet * 2) - totalWin;
            setMessage(`Lost ${handsLost} hand(s)`, 'lose');
        } else {
            gameState.stats.pushes++;
            setMessage('Split result: Push');
        }
        
    } else {
        // Regular hand evaluation
        const playerValue = calculateHandValue(gameState.playerHand);
        
        if (dealerBust) {
            const winAmount = gameState.currentBet * 2;
            gameState.balance += winAmount;
            gameState.stats.handsWon++;
            gameState.stats.totalWon += gameState.currentBet;
            
            if (winAmount > gameState.stats.biggestWin) {
                gameState.stats.biggestWin = winAmount;
            }
            
            setMessage(`WIN! Dealer bust. +$${gameState.currentBet}`, 'win');
        } else if (playerValue > dealerValue) {
            const winAmount = gameState.currentBet * 2;
            gameState.balance += winAmount;
            gameState.stats.handsWon++;
            gameState.stats.totalWon += gameState.currentBet;
            
            if (winAmount > gameState.stats.biggestWin) {
                gameState.stats.biggestWin = winAmount;
            }
            
            setMessage(`WIN! ${playerValue} vs ${dealerValue}. +$${gameState.currentBet}`, 'win');
        } else if (playerValue < dealerValue) {
            gameState.stats.handsLost++;
            gameState.stats.totalLost += gameState.currentBet;
            setMessage(`LOSE! ${playerValue} vs ${dealerValue}. -$${gameState.currentBet}`, 'lose');
        } else {
            gameState.balance += gameState.currentBet;
            gameState.stats.pushes++;
            setMessage(`PUSH! Both have ${playerValue}`);
        }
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
            alert('Bankruptcy! You ran out of money.');
            resetGame();
        }, 2000);
        return;
    }
    
    // Enable new round after delay
    setTimeout(() => {
        gameState.gamePhase = 'betting';
        gameState.currentBet = 0;
        gameState.insuranceBet = 0;
        gameState.hasInsurance = false;
        gameState.canDouble = false;
        gameState.canSplit = false;
        gameState.canSurrender = false;
        gameState.canInsurance = false;
        gameState.isSplit = false;
        gameState.splitHand = null;
        gameState.currentHand = 'main';
        
        updateDisplay();
        updateButtons();
        setMessage('Place your bet for next round');
    }, 3500);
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
    const currentHandArray = gameState.currentHand === 'split' ? gameState.splitHand : gameState.playerHand;
    const playerValue = calculateHandValue(currentHandArray || gameState.playerHand);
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
    elements.gameMessage.className = '';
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
    elements.doubleBtn.disabled = !canAct || !gameState.canDouble || gameState.isSplit;
    elements.surrenderBtn.disabled = !canAct || !gameState.canSurrender;
    
    // Split
    if (gameState.canSplit && canAct) {
        elements.splitBtn.classList.remove('hidden');
        elements.splitBtn.disabled = false;
    } else {
        elements.splitBtn.classList.add('hidden');
    }
    
    // Insurance
    if (gameState.canInsurance && canAct && !gameState.hasInsurance) {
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
    if (confirm('Start a new game? Current balance will be reset.')) {
        resetGame();
    }
}

function resetGame() {
    gameState.balance = 1000;
    gameState.currentBet = 0;
    gameState.insuranceBet = 0;
    gameState.hasInsurance = false;
    gameState.playerHand = [];
    gameState.dealerHand = [];
    gameState.splitHand = null;
    gameState.currentHand = 'main';
    gameState.gamePhase = 'betting';
    gameState.isSplit = false;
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
