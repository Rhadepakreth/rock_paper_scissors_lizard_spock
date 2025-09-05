$(document).ready(function () {
    // Variables globales du jeu
    let gameMode = 'human-cpu'; // Mode par défaut
    let currentPlayer = 1; // Pour le mode humain vs humain
    let isWaitingForPlayer2 = false;
    let player1Choice = null;
    
    // Statistiques du jeu
    let winCount = 0;
    let lossCount = 0;
    let tieCount = 0;
    let moveCount = 0;
    
    // Options de jeu
    const options = ["rock", "paper", "scissors", "lizard", "spock"];
    
    // Règles du jeu
    const winners = {
        rock: ["scissors", "lizard"],
        paper: ["rock", "spock"],
        scissors: ["paper", "lizard"],
        lizard: ["spock", "paper"],
        spock: ["rock", "scissors"]
    };
    
    // Messages pour les différents modes
    const modeMessages = {
        'human-cpu': {
            player1: 'Joueur 1',
            player2: 'CPU',
            waiting: ''
        },
        'human-human': {
            player1: 'Joueur 1',
            player2: 'Joueur 2',
            waiting: 'En attente du Joueur 2...'
        },
        'human-vulcan': {
            player1: 'Humain',
            player2: 'Vulcain',
            waiting: ''
        }
    };
    
    // Stratégies Vulcain (plus intelligentes)
    const vulcanStrategies = {
        // Stratégie basée sur l'historique du joueur
        predictive: function(playerHistory) {
            if (playerHistory.length < 3) return randomPlay(options);
            
            // Analyse des 3 derniers coups
            const recent = playerHistory.slice(-3);
            const counts = {};
            recent.forEach(choice => {
                counts[choice] = (counts[choice] || 0) + 1;
            });
            
            // Trouve le choix le plus fréquent
            const mostFrequent = Object.keys(counts).reduce((a, b) => 
                counts[a] > counts[b] ? a : b
            );
            
            // Choisit un contre optimal
            const counters = [];
            Object.keys(winners).forEach(choice => {
                if (winners[choice].includes(mostFrequent)) {
                    counters.push(choice);
                }
            });
            
            return counters.length > 0 ? 
                counters[Math.floor(Math.random() * counters.length)] : 
                randomPlay(options);
        },
        
        // Stratégie anti-pattern
        antiPattern: function(playerHistory) {
            if (playerHistory.length < 2) return randomPlay(options);
            
            // Évite les choix récents du joueur
            const recentChoices = playerHistory.slice(-2);
            const availableChoices = options.filter(choice => 
                !recentChoices.includes(choice)
            );
            
            return availableChoices.length > 0 ? 
                randomPlay(availableChoices) : 
                randomPlay(options);
        }
    };
    
    let playerHistory = [];
    let vulcanStrategy = 'predictive';
    
    // Navigation entre les pages
    function showPage(pageId) {
        $('.page').removeClass('active');
        $('#' + pageId).addClass('active');
    }
    
    // Sélection du mode de jeu
    $('.mode-btn').click(function() {
        gameMode = $(this).data('mode');
        setupGameMode();
        showPage('gamepage');
        resetGame();
    });
    
    // Configuration du mode de jeu
    function setupGameMode() {
        const mode = modeMessages[gameMode];
        $('#player1-label').text(mode.player1);
        $('#player2-label').text(mode.player2);
        
        // Met à jour les labels du tableau de score
        $('#win-label').text(mode.player1);
        $('#loss-label').text(mode.player2);
        
        // Réinitialise l'état du jeu
        currentPlayer = 1;
        isWaitingForPlayer2 = false;
        player1Choice = null;
        
        // Change la stratégie Vulcain aléatoirement
        if (gameMode === 'human-vulcan') {
            vulcanStrategy = Math.random() > 0.5 ? 'predictive' : 'antiPattern';
        }
    }
    
    // Boutons retour
    $('#back-btn').click(function() {
        showPage('homepage');
        resetGame();
    });
    
    // Bouton reset
    $('#reset-btn').click(function() {
        resetGame();
    });
    
    // Gestion du modal d'aide
    $('#help-btn').click(function() {
        $('#help-modal').addClass('show');
    });
    
    $('.close, .modal').click(function(e) {
        if (e.target === this) {
            $('#help-modal').removeClass('show');
        }
    });
    
    // Empêche la fermeture du modal en cliquant sur le contenu
    $('.modal-content').click(function(e) {
        e.stopPropagation();
    });
    
    // Gestion des clics sur les boutons de jeu
    $("section button").click(function () {
        const selection = $(this).data("play");
        
        if (gameMode === 'human-human') {
            handleHumanVsHuman(selection, $(this));
        } else {
            handleSinglePlayerMode(selection, $(this));
        }
    });
    
    // Mode Humain vs Humain
    function handleHumanVsHuman(selection, buttonElement) {
        if (!isWaitingForPlayer2) {
            // Premier joueur fait son choix
            player1Choice = selection;
            isWaitingForPlayer2 = true;
            currentPlayer = 2;
            
            // Désactive visuellement le bouton choisi
            $("section button").removeClass('selected');
            buttonElement.addClass('selected');
            
            // Affiche le message d'attente
            $(".result")
                .empty()
                .html('<div class="waiting-message">' + modeMessages[gameMode].waiting + '</div>');
        } else {
            // Deuxième joueur fait son choix
            const player2Choice = selection;
            isWaitingForPlayer2 = false;
            currentPlayer = 1;
            
            // Joue le tour
            const result = playRound(player1Choice, player2Choice);
            displayResult(result, player1Choice, player2Choice);
            
            // Remet à zéro
            player1Choice = null;
            $("section button").removeClass('selected');
        }
    }
    
    // Mode contre CPU ou Vulcain
    function handleSinglePlayerMode(selection, buttonElement) {
        let opponentChoice;
        
        if (gameMode === 'human-cpu') {
            opponentChoice = randomPlay(options);
        } else if (gameMode === 'human-vulcan') {
            opponentChoice = vulcanStrategies[vulcanStrategy](playerHistory);
            playerHistory.push(selection);
            // Garde seulement les 10 derniers coups
            if (playerHistory.length > 10) {
                playerHistory.shift();
            }
        }
        
        const result = playRound(selection, opponentChoice);
        displayResult(result, selection, opponentChoice);
        
        // Effet visuel sur le bouton
        $("section button").removeClass();
        buttonElement.addClass(result.outcome);
    }
    
    // Logique principale du jeu
    function playRound(player1Choice, player2Choice) {
        moveCount++;
        
        if (player1Choice === player2Choice) {
            tieCount++;
            return {
                outcome: 'tie',
                message: `Égalité avec ${player1Choice}`,
                player1: player1Choice,
                player2: player2Choice
            };
        }
        
        // Vérifie si le joueur 1 gagne
        if (winners[player1Choice].includes(player2Choice)) {
            winCount++;
            return {
                outcome: 'win',
                message: `${player1Choice} bat ${player2Choice}`,
                player1: player1Choice,
                player2: player2Choice
            };
        } else {
            lossCount++;
            return {
                outcome: 'loss',
                message: `${player1Choice} perd contre ${player2Choice}`,
                player1: player1Choice,
                player2: player2Choice
            };
        }
    }
    
    // Affichage du résultat
    function displayResult(result, player1Choice, player2Choice) {
        // Animation du résultat
        $(".result")
            .empty()
            .html('<div class="animated fadeInDown">' + result.message + '</div>');
        
        // Enregistre le score et l'historique
        recordScore(result.outcome, player1Choice, player2Choice);
    }
    
    // Choix aléatoire
    function randomPlay(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }
    
    // Enregistrement du score
    function recordScore(type, player1Choice, player2Choice) {
        // Ajoute à l'historique visuel dans le conteneur scrollable
        $(".history-container").prepend(
            '<div class="history-item ' +
                type +
                '"><i class="fa fa-hand-' +
                player1Choice +
                '-o"></i><i class="fa fa-hand-' +
                player2Choice +
                '-o"></i></div>'
        );
        
        // Met à jour les scores
        $(".scoreboard .win span").text(winCount);
        $(".scoreboard .tie span").text(tieCount);
        $(".scoreboard .loss span").text(lossCount);
        $(".scoreboard .move span").text(moveCount);
    }
    
    // Réinitialisation du jeu
    function resetGame() {
        winCount = 0;
        lossCount = 0;
        tieCount = 0;
        moveCount = 0;
        playerHistory = [];
        
        // Nettoie l'interface
        $(".result").empty();
        $(".history-container .history-item").remove();
        $("section button").removeClass();
        
        // Remet à zéro les scores
        $(".scoreboard .win span").text(0);
        $(".scoreboard .tie span").text(0);
        $(".scoreboard .loss span").text(0);
        $(".scoreboard .move span").text(0);
    }
    
    // Initialisation
    showPage('homepage');
});