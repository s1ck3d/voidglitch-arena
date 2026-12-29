/* NULLSPUR · Match-Logik
   Verwalten von Wellen, Rundenende, Punkten und Spielzustand.
   MVP-Modus: Wellen-Arena. Klassisches Skript: window.Match */
(function () {
  const CFG = window.SPECONFIG;

  function Match(opts) {
    this.mode = CFG.match.mode; // 'waves' oder 'tdm'
    this.onWaveStart = opts.onWaveStart || function () {};
    this.onWaveEnd = opts.onWaveEnd || function () {};
    this.onMatchEnd = opts.onMatchEnd || function () {};
    this.onPlayerKilled = opts.onPlayerKilled || function () {};
    this.onBotKilled = opts.onBotKilled || function () {};
    this.onScore = opts.onScore || function () {};

    this.reset();
  }

  Match.prototype.reset = function () {
    this.state = 'menu';       // menu | countdown | playing | waveBreak | gameover
    this.wave = 0;
    this.waveTimer = 0;
    this.breakTimer = 0;
    this.countdownTimer = 0;
    this.playerScore = 0;
    this.playerKills = 0;
    this.playerDeaths = 0;
    this.lives = CFG.player.lives;
    this.matchTime = 0;
    this.winner = null;
  };

  Match.prototype.start = function () {
    this.state = 'countdown';
    this.countdownTimer = 3.0;
    this.wave = 0;
    this.playerScore = 0;
    this.playerKills = 0;
    this.playerDeaths = 0;
    this.lives = CFG.player.lives;
    this.matchTime = 0;
    this.winner = null;
  };

  Match.prototype.update = function (dt) {
    if (this.state === 'countdown') {
      this.countdownTimer -= dt;
      if (this.countdownTimer <= 0) {
        this.state = 'playing';
        this._startNextWave();
      }
      return;
    }

    if (this.state === 'playing') {
      this.matchTime += dt;
      this.waveTimer -= dt;

      // Welle beendet wenn alle Bots tot ODER Zeit abgelaufen
      const aliveBots = this.getAliveBotCount();
      if (aliveBots === 0 || this.waveTimer <= 0) {
        this._endWave();
      }
      return;
    }

    if (this.state === 'waveBreak') {
      this.breakTimer -= dt;
      if (this.breakTimer <= 0) {
        this._startNextWave();
      }
      return;
    }
  };

  Match.prototype._startNextWave = function () {
    this.wave++;
    if (this.wave > CFG.match.wavesTotal) {
      this._endMatch('win');
      return;
    }
    this.state = 'playing';
    this.waveTimer = CFG.match.waveDuration;
    const count = CFG.match.enemiesPerWave[this.wave - 1] || CFG.match.enemiesPerWave[CFG.match.enemiesPerWave.length - 1];
    this.onWaveStart(this.wave, count);
  };

  Match.prototype._endWave = function () {
    this.state = 'waveBreak';
    this.breakTimer = CFG.match.waveBreak;
    this.playerScore += CFG.scoring.waveBonus;
    this.onScore(this.playerScore);
    this.onWaveEnd(this.wave);

    if (this.wave >= CFG.match.wavesTotal) {
      this._endMatch('win');
    }
  };

  Match.prototype._endMatch = function (result) {
    this.state = 'gameover';
    this.winner = result;
    if (result === 'win') {
      this.playerScore += CFG.scoring.winBonus;
      this.onScore(this.playerScore);
    }
    this.onMatchEnd(result, {
      wave: this.wave,
      kills: this.playerKills,
      deaths: this.playerDeaths,
      score: this.playerScore,
      time: this.matchTime
    });
  };

  Match.prototype.registerKill = function (killer, victim) {
    if (killer && killer.isPlayer) {
      killer.kills++;
      this.playerKills++;
      this.playerScore += CFG.scoring.killPoints;
      this.onScore(this.playerScore);
    }
    if (victim && victim.isPlayer) {
      this.playerDeaths++;
      this.lives--;
      victim.killedBy = killer && killer !== victim ? killer.name : '';
      this.onPlayerKilled(victim);
      if (this.lives <= 0) this._endMatch('lose'); // sonst Respawn nach dem Countdown (game.js)
    }
    this.onBotKilled(killer, victim);
  };

  Match.prototype.getAliveBotCount = function () {
    // Wird von BotManager gesetzt
    return this._aliveBotCount || 0;
  };

  Match.prototype.setAliveBotCount = function (n) {
    this._aliveBotCount = n;
  };

  Match.prototype.getHudData = function () {
    return {
      state: this.state,
      wave: this.wave,
      wavesTotal: CFG.match.wavesTotal,
      waveTimer: Math.max(0, this.waveTimer),
      breakTimer: Math.max(0, this.breakTimer),
      countdown: Math.max(0, this.countdownTimer),
      score: this.playerScore,
      kills: this.playerKills,
      deaths: this.playerDeaths,
      aliveBots: this.getAliveBotCount(),
      winner: this.winner
    };
  };

  window.Match = Match;
})();
