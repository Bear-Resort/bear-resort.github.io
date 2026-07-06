        const suits = ['♠', '♥', '♦', '♣'];
        const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K'];
        const suitNames = ['spades', 'hearts', 'diamonds', 'clubs'];
        
        let selectedCards = [];
        let deck = [];
        
        // Initialize deck
        function initializeDeck() {
            deck = [];
            for (let suit of suits) {
                for (let rank of ranks) {
                    deck.push(rank + suit);
                }
            }
        }
        
        // Create card selector UI
        function createCardSelector(containerId) {
            const container = document.getElementById(containerId);
            container.innerHTML = '';
            
            for (let suit of suits) {
                for (let rank of ranks) {
                    const card = rank + suit;
                    const cardDiv = document.createElement('div');
                    cardDiv.className = `card ${suitNames[suits.indexOf(suit)]}`;
                    cardDiv.textContent = card;
                    cardDiv.dataset.card = card;
                    cardDiv.onclick = () => selectCard(card, cardDiv);
                    container.appendChild(cardDiv);
                }
            }
        }
        
        // Select/deselect card
        function selectCard(card, element) {
            if (element.classList.contains('disabled')) return;

            if (selectedCards.includes(card)) {
                selectedCards = selectedCards.filter(c => c !== card);
            } else if (selectedCards.length < 7) {
                selectedCards.push(card);
            } else {
                return;
            }
            
            updateUI();
        }
        
        // Update UI state
        function updateUI() {
            const holeCards = selectedCards.slice(0, 2);
            const communityCards = selectedCards.slice(2);
            
            // Update card pad
            document.querySelectorAll('#cardPad .card').forEach(card => {
                const cardValue = card.dataset.card;
                card.classList.remove('selected', 'disabled');
                
                if (selectedCards.includes(cardValue)) {
                    card.classList.add('selected');
                } else if (selectedCards.length >= 7) {
                    card.classList.add('disabled');
                }
            });
            
            // Update displays
            updateSelectedDisplay('holeCardsDisplay', holeCards);
            updateSelectedDisplay('communityCardsDisplay', communityCards);

            // Dynamically compute probabilities as soon as 2 hole cards exist.
            if (holeCards.length === 2) {
                calculateProbabilities();
            } else {
                document.getElementById('results').style.display = 'none';
            }
        }
        
        function updateSelectedDisplay(containerId, cards) {
            const container = document.getElementById(containerId);
            container.innerHTML = '';
            
            cards.forEach(card => {
                const cardDiv = document.createElement('div');
                const suit = card.slice(-1);
                cardDiv.className = `selected-card-display ${suitNames[suits.indexOf(suit)]}`;
                cardDiv.textContent = card;
                container.appendChild(cardDiv);
            });
        }
        
        // Card evaluation functions
        function getRankValue(rank) {
            const values = { 'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10 };
            return values[rank] || parseInt(rank);
        }
        
        function evaluateHand(cards) {
            if (cards.length < 5) return { rank: 0, name: 'Incomplete' };
            
            const ranks = cards.map(c => getRankValue(c[0]));
            const suits = cards.map(c => c.slice(-1));
            const rankCounts = {};
            
            ranks.forEach(r => rankCounts[r] = (rankCounts[r] || 0) + 1);
            const counts = Object.values(rankCounts).sort((a, b) => b - a);
            const uniqueRanks = [...new Set(ranks)].sort((a, b) => b - a);
            
            const isFlush = suits.every(s => s === suits[0]);
            const isStraight = checkStraight(uniqueRanks);
            
            // Royal Flush
            if (isFlush && isStraight && uniqueRanks[0] === 14) {
                return { rank: 9, name: 'Royal Flush' };
            }
            
            // Straight Flush
            if (isFlush && isStraight) {
                return { rank: 8, name: 'Straight Flush' };
            }
            
            // Four of a Kind
            if (counts[0] === 4) {
                return { rank: 7, name: 'Four of a Kind' };
            }
            
            // Full House
            if (counts[0] === 3 && counts[1] === 2) {
                return { rank: 6, name: 'Full House' };
            }
            
            // Flush
            if (isFlush) {
                return { rank: 5, name: 'Flush' };
            }
            
            // Straight
            if (isStraight) {
                return { rank: 4, name: 'Straight' };
            }
            
            // Three of a Kind
            if (counts[0] === 3) {
                return { rank: 3, name: 'Three of a Kind' };
            }
            
            // Two Pair
            if (counts[0] === 2 && counts[1] === 2) {
                return { rank: 2, name: 'Two Pair' };
            }
            
            // One Pair
            if (counts[0] === 2) {
                return { rank: 1, name: 'One Pair' };
            }
            
            // High Card
            return { rank: 0, name: 'High Card' };
        }
        
        function checkStraight(ranks) {
            if (ranks.length < 5) return false;
            
            // Check regular straight
            for (let i = 0; i < ranks.length - 4; i++) {
                if (ranks[i] - ranks[i + 4] === 4) return true;
            }
            
            // Check A-2-3-4-5 straight (wheel)
            if (ranks.includes(14) && ranks.includes(5) && ranks.includes(4) && 
                ranks.includes(3) && ranks.includes(2)) {
                return true;
            }
            
            return false;
        }
        
        function getBestHand(allCards) {
            if (allCards.length < 5) return { rank: 0, name: 'Incomplete' };
            
            let bestHand = { rank: -1, name: '' };
            
            // Generate all 5-card combinations
            const combinations = getCombinations(allCards, 5);
            
            for (let combo of combinations) {
                const hand = evaluateHand(combo);
                if (hand.rank > bestHand.rank) {
                    bestHand = hand;
                }
            }
            
            return bestHand;
        }
        
        function getCombinations(arr, size) {
            if (size > arr.length) return [];
            if (size === arr.length) return [arr];
            if (size === 1) return arr.map(item => [item]);
            
            const combinations = [];
            
            for (let i = 0; i < arr.length - size + 1; i++) {
                const head = arr[i];
                const tailCombos = getCombinations(arr.slice(i + 1), size - 1);
                for (let combo of tailCombos) {
                    combinations.push([head, ...combo]);
                }
            }
            
            return combinations;
        }
        
        // Monte Carlo simulation
        function calculateProbabilities() {
            const holeCards = selectedCards.slice(0, 2);
            const communityCards = selectedCards.slice(2);

            if (holeCards.length !== 2) {
                alert('Please select exactly 2 hole cards');
                return;
            }
            
            const simulations = 10000;
            const handCounts = {
                'Royal Flush': 0,
                'Straight Flush': 0,
                'Four of a Kind': 0,
                'Full House': 0,
                'Flush': 0,
                'Straight': 0,
                'Three of a Kind': 0,
                'Two Pair': 0,
                'One Pair': 0,
                'High Card': 0
            };
            
            const knownCards = [...holeCards, ...communityCards];
            const remainingDeck = deck.filter(c => !knownCards.includes(c));
            const cardsNeeded = 5 - communityCards.length;
            
            for (let i = 0; i < simulations; i++) {
                const shuffled = [...remainingDeck].sort(() => Math.random() - 0.5);
                const simulatedCommunity = [...communityCards, ...shuffled.slice(0, cardsNeeded)];
                const allCards = [...holeCards, ...simulatedCommunity];
                
                const bestHand = getBestHand(allCards);
                handCounts[bestHand.name]++;
            }
            
            displayResults(handCounts, simulations);
        }
        
        function displayResults(handCounts, total) {
            const resultsTable = document.getElementById('resultsTable');
            resultsTable.innerHTML = '';
            
            const handOrder = [
                'Royal Flush',
                'Straight Flush',
                'Four of a Kind',
                'Full House',
                'Flush',
                'Straight',
                'Three of a Kind',
                'Two Pair',
                'One Pair',
                'High Card'
            ];
            
            const sortedHands = handOrder
                .map(hand => ({
                    hand,
                    count: handCounts[hand],
                    probabilityValue: handCounts[hand] / total,
                }))
                .sort((a, b) => b.probabilityValue - a.probabilityValue);

            for (let item of sortedHands) {
                const hand = item.hand;
                const count = item.count;
                const probability = (count / total * 100).toFixed(2);
                const ratio = count > 0 ? `1 : ${(total / count).toFixed(1)}` : '1 : ∞';
                
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td><strong>${hand}</strong></td>
                    <td>${probability}%</td>
                    <td>${ratio}</td>
                    <td>
                        <div style="background-color: #333; border-radius: 3px; overflow: hidden;">
                            <div class="probability-bar" style="width: ${probability}%"></div>
                        </div>
                    </td>
                `;
                resultsTable.appendChild(row);
            }
            
            document.getElementById('results').style.display = 'block';
        }
        
        function resetCards() {
            selectedCards = [];
            updateUI();
            document.getElementById('results').style.display = 'none';
        }
        
        // Initialize
        initializeDeck();
        createCardSelector('cardPad');
        updateUI();
