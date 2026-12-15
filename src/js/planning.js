/* ===== js/planning.js ===== */
/* ============================================================
   BatiChif v6 — planning de travaux (Gantt)

   Le planning est généré depuis les ouvrages chiffrés et les cadences, puis
   reste éditable : durée de chaque tâche, ajout de tâche ou de jalon,
   réordonnancement, suppression. Les décalages sont recalculés à chaque
   modification (tâches enchaînées) et le tout est sauvegardé avec le projet.
   ============================================================ */
window.App = window.App || {};

App.planning = (function () {
  'use strict';

  const C = () => App.core;
  const ech = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const num = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n : (d == null ? 0 : d); };

  function dureeOuvrage(o) {
    if (o.duree) return o.duree;
    const d = o.lignes.reduce((s, l) => {
      const p = C().getProjet().postes.find(x => x.ref === l.ref);
      const prod = p ? C().num(p.prod, 0) : 0;
      return s + (prod > 0 ? l.qte / prod : 0);
    }, 0);
    return Math.max(1, Math.ceil(d / 8));
  }

  function taches() {
    const p = C().getProjet();
    if (!p.planning) p.planning = { debut: new Date().toISOString().slice(0, 10), taches: [] };
    if (!Array.isArray(p.planning.taches)) p.planning.taches = [];
    return p.planning.taches;
  }

  /* les tâches s'enchaînent : on recalcule les décalages après chaque édition */
  function recaler() {
    let curseur = 0;
    taches().forEach(t => {
      t.debut = curseur;
      t.duree = Math.max(0, Math.round(num(t.duree, 0)));
      curseur += t.duree;
    });
    C().sauver();
    return taches();
  }

  function generer() {
    const p = C().getProjet();
    const liste = [];
    let curseur = 0;
    C().devisParLot().forEach(n => {
      n.ouvrages.forEach(o => {
        const duree = dureeOuvrage(o);
        liste.push({ id: o.id, nom: o.designation, lot: n.lot, phase: n.lot.id, debut: curseur, duree: duree, origine: 'agents' });
        curseur += duree;
      });
      n.sous.forEach(s => s.ouvrages.forEach(o => {
        const duree = dureeOuvrage(o);
        liste.push({ id: o.id, nom: o.designation, lot: s.lot, phase: s.lot.id, debut: curseur, duree: duree, origine: 'agents' });
        curseur += duree;
      }));
    });
    p.planning.taches = liste;
    C().sauver();
    return liste;
  }

  /* ---------------- édition ---------------- */
  function majDuree(id, duree) {
    const t = taches().find(x => x.id === id);
    if (!t) return false;
    t.duree = Math.max(0, Math.round(num(duree, 0)));
    recaler();
    return true;
  }

  function renommer(id, nom) {
    const t = taches().find(x => x.id === id);
    if (!t) return false;
    t.nom = String(nom || t.nom);
    C().sauver();
    return true;
  }

  function ajouter(opts) {
    opts = opts || {};
    const p = C().getProjet();
    const liste = taches();
    const jalon = !!opts.jalon;
    const lotCode = String(opts.lot || '').trim();
    const lot = (p.lots || []).find(l => l.code === lotCode) || (p.lots || [])[0] || null;
    const t = {
      id: 't-' + (C().uid ? C().uid() : Date.now() + '-' + Math.floor(Math.random() * 1e4)),
      nom: opts.nom || (jalon ? 'Jalon' : 'Nouvelle tâche'),
      lot: lot,
      phase: lot ? lot.id : null,
      debut: 0,
      duree: jalon ? 0 : Math.max(1, Math.round(num(opts.duree, 5))),
      jalon: jalon,
      origine: 'manuel'
    };
    if (opts.position === 'debut') liste.unshift(t);
    else if (opts.position === 'fin' || !opts.position) liste.push(t);
    else {
      const i = liste.findIndex(x => x.id === opts.position);
      if (i >= 0) liste.splice(i + 1, 0, t); else liste.push(t);
    }
    recaler();
    return t;
  }

  function supprimer(id) {
    const p = C().getProjet();
    const avant = taches().length;
    p.planning.taches = taches().filter(x => x.id !== id);
    recaler();
    return p.planning.taches.length < avant;
  }

  function deplacer(id, sens) {
    const liste = taches();
    const i = liste.findIndex(x => x.id === id);
    const j = i + (sens < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= liste.length) return false;
    const tampon = liste[i];
    liste[i] = liste[j];
    liste[j] = tampon;
    recaler();
    return true;
  }

  function formule() {
    return taches().reduce((s, t) => s + num(t.duree, 0), 0);
  }

  /* ---------------- export ---------------- */
  function exporterCSV() {
    const p = C().getProjet();
    const L = [];
    L.push(['Tâche', 'Type', 'Lot', 'Début', 'Fin', 'Durée (j)', 'Origine'].join(';'));
    taches().forEach(t => {
      const d = new Date(p.planning.debut + 'T00:00:00Z');
      d.setUTCDate(d.getUTCDate() + (t.debut || 0));
      const f = new Date(p.planning.debut + 'T00:00:00Z');
      f.setUTCDate(f.getUTCDate() + (t.debut || 0) + t.duree);
      L.push([`"${String(t.nom).replace(/"/g, '""')}"`, t.jalon ? 'Jalon' : 'Tâche', t.lot ? t.lot.code : '',
        d.toISOString().slice(0, 10), f.toISOString().slice(0, 10), t.duree, t.origine || 'agents'].join(';'));
    });
    C().telecharger('planning-' + p.nom.replace(/[^\w\-]+/g, '_') + '.csv', L.join('\r\n'), 'text/csv;charset=utf-8');
  }

  /* Représentation graphique (Gantt) — partagée entre l'onglet Planning et les documents */
  function ganttHTML(opts) {
    opts = opts || {};
    const p = C().getProjet();
    const liste = taches();
    const total = liste.reduce((s, t) => s + num(t.duree, 0), 0) || 1;
    const debut = new Date((p.planning.debut || new Date().toISOString().slice(0, 10)) + 'T00:00:00Z');
    const compact = !!opts.compact;
    return liste.map(t => {
      const gauche = ((t.debut || 0) / total) * 100;
      const largeur = t.jalon ? 0.6 : Math.max(1.2, (num(t.duree, 0) / total) * 100);
      const d1 = new Date(debut); d1.setUTCDate(d1.getUTCDate() + (t.debut || 0));
      const d2 = new Date(debut); d2.setUTCDate(d2.getUTCDate() + (t.debut || 0) + num(t.duree, 0));
      const couleur = (t.lot && t.lot.couleur) ? t.lot.couleur : '#0891b2';
      const lotCode = (t.lot && t.lot.code) ? t.lot.code : '';
      return `<div class="gantt-ligne${compact ? ' gantt-compact' : ''}${t.jalon ? ' gantt-jalon' : ''}">
        <div class="gantt-nom">${t.jalon ? '◆ ' : ''}${ech(t.nom)}${compact ? '' : `<span class="gantt-lot">${ech(lotCode)}</span>`}</div>
        <div class="gantt-piste"><div class="gantt-barre${t.jalon ? ' gantt-diamant' : ''}" style="left:${gauche}%;width:${largeur}%;background:${couleur}">
          <span>${t.jalon ? 'jalon' : t.duree + ' j'}</span></div></div>
        <div class="gantt-date">${d1.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })} → ${d2.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</div>
      </div>`;
    }).join('');
  }

  function dateFin() {
    const p = C().getProjet();
    const d = new Date((p.planning.debut || new Date().toISOString().slice(0, 10)) + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + formule());
    return d.toISOString().slice(0, 10);
  }

  /* ---------------- rendu de l'onglet ---------------- */
  function rendre() {
    const zone = document.getElementById('tab-planning');
    if (!zone) return;
    const p = C().getProjet();
    if (!Array.isArray(p.planning.taches) || !p.planning.taches.length) generer();
    const liste = taches();
    const total = formule();
    const nbJalons = liste.filter(t => t.jalon).length;
    const lots = (p.lots || []).map(l => `<option value="${ech(l.code)}">${ech(l.code)} — ${ech(l.nom)}</option>`).join('');

    zone.innerHTML = `
      <div class="carte">
        <div class="carte-titre">Planning de travaux</div>
        <p class="hint">${liste.length} ligne(s) · ${total} jours ouvrés · ${nbJalons} jalon(s) · début le ${ech(p.planning.debut)} ·
        fin prévue le ${ech(dateFin())}. Les durées sont modifiables directement dans le tableau ; « Régénérer »
        recalcule tout depuis les cadences du recueil de prix (les lignes ajoutées à la main sont perdues).</p>
        <div class="rangée">
          <label>Date de début<input type="date" id="pl-debut" value="${ech(p.planning.debut)}"></label>
          <label>Ajouter<input id="pl-nom" placeholder="Nom de la tâche ou du jalon" style="min-width:240px"></label>
          <label>Lot<select id="pl-lot">${lots}</select></label>
          <label>Durée (j)<input type="number" id="pl-duree" min="1" step="1" value="5" style="max-width:90px"></label>
          <button class="btn btn-grand btn-petit" id="pl-add">＋ Tâche</button>
          <button class="btn btn-petit" id="pl-jalon">◆ Jalon</button>
          <button class="btn btn-petit" id="pl-regen">↻ Régénérer</button>
          <button class="btn btn-gris btn-petit" id="pl-csv">📋 Export CSV</button>
        </div>
      </div>

      <div class="carte">
        <div class="carte-titre">Tâches et durées</div>
        <table class="table pl-table">
          <thead><tr><th>#</th><th>Tâche</th><th>Type</th><th>Lot</th><th>Durée (j)</th><th>Début</th><th>Fin</th><th></th></tr></thead>
          <tbody>
            ${liste.map((t, i) => {
              const d = new Date(p.planning.debut + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + (t.debut || 0));
              const f = new Date(p.planning.debut + 'T00:00:00Z'); f.setUTCDate(f.getUTCDate() + (t.debut || 0) + num(t.duree, 0));
              return `<tr data-tache="${t.id}" class="${t.jalon ? 'pl-jalon' : ''}">
                <td>${i + 1}</td>
                <td><input class="pl-nom-champ" data-nom="${t.id}" value="${ech(t.nom)}"></td>
                <td>${t.jalon ? '◆ jalon' : 'tâche'}</td>
                <td>${ech(t.lot ? t.lot.code : '—')}</td>
                <td><input type="number" min="0" step="1" class="pl-duree-champ" data-duree="${t.id}" value="${num(t.duree, 0)}"></td>
                <td>${d.toLocaleDateString('fr-FR')}</td>
                <td>${f.toLocaleDateString('fr-FR')}</td>
                <td class="pl-actions">
                  <button class="btn btn-petit" data-monte="${t.id}" title="Monter">↑</button>
                  <button class="btn btn-petit" data-descend="${t.id}" title="Descendre">↓</button>
                  <button class="btn btn-petit btn-gris" data-suppr="${t.id}" title="Supprimer">✕</button>
                </td>
              </tr>`;
            }).join('') || '<tr><td colspan="8">Aucune tâche : lancez le chiffrage, puis régénérez le planning.</td></tr>'}
          </tbody>
        </table>
        <div class="hint">Un jalon a une durée de 0 jour : il marque une échéance (démarrage, réception, levée de réserves…).</div>
      </div>

      <div class="carte">
        <div class="carte-titre">Diagramme</div>
        <div class="gantt">${ganttHTML()}</div>
      </div>`;

    const $ = (s) => zone.querySelector(s);
    $('#pl-debut').onchange = (e) => { p.planning.debut = e.target.value; C().sauver(); rendre(); };
    $('#pl-regen').onclick = () => { generer(); rendre(); App.ui.toast && App.ui.toast('Planning régénéré depuis les cadences'); };
    $('#pl-csv').onclick = () => exporterCSV();
    const ajouterDepuisChamps = (jalon) => {
      const nom = $('#pl-nom').value.trim();
      const lot = $('#pl-lot').value;
      const duree = num($('#pl-duree').value, 5);
      const t = ajouter({ nom: nom || (jalon ? 'Jalon' : 'Nouvelle tâche'), lot: lot, duree: duree, jalon: jalon });
      rendre();
      App.ui.toast && App.ui.toast((jalon ? 'Jalon « ' : 'Tâche « ') + t.nom + ' » ajouté(e)');
    };
    $('#pl-add').onclick = () => ajouterDepuisChamps(false);
    $('#pl-jalon').onclick = () => ajouterDepuisChamps(true);

    zone.querySelectorAll('[data-duree]').forEach(ch => {
      ch.onchange = () => {
        majDuree(ch.dataset.duree, ch.value);
        rendre();
        App.ui.toast && App.ui.toast('Durée mise à jour : planning recalculé');
      };
    });
    zone.querySelectorAll('[data-nom]').forEach(ch => {
      ch.onchange = () => { renommer(ch.dataset.nom, ch.value); App.ui.majHeader && App.ui.majHeader(); };
    });
    zone.querySelectorAll('[data-monte]').forEach(b => { b.onclick = () => { deplacer(b.dataset.monte, -1); rendre(); }; });
    zone.querySelectorAll('[data-descend]').forEach(b => { b.onclick = () => { deplacer(b.dataset.descend, 1); rendre(); }; });
    zone.querySelectorAll('[data-suppr]').forEach(b => {
      b.onclick = () => { supprimer(b.dataset.suppr); rendre(); App.ui.toast && App.ui.toast('Ligne supprimée'); };
    });
  }

  return {
    rendre, generer, exporterCSV, dureeOuvrage, ganttHTML,
    taches, recaler, majDuree, renommer, ajouter, supprimer, deplacer, formule, dateFin
  };
})();
