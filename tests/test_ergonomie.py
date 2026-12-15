#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Ergonomie v1.4 : onglet Plan allégé, navigation transversale, édition.

    python3 tests/test_ergonomie.py

Contrôle ce qui a été demandé :
  • un onglet « Plan » (sans « & métré ») placé AVANT « Métré » ;
  • un plan utilisable seul : panneaux repliables, modélisation sans fichier ;
  • des fenêtres de paramétrage réduites et pliables ;
  • les éléments de métré dans le panneau de propriétés, reliés à l'onglet Métré ;
  • planning : durées modifiables, ajout de tâche et de jalon ;
  • compétences : tout appliquer / tout annuler, plier / déplier, cocher ;
  • audit et arbitrage : chaque point mène à sa zone de correction.
"""
from pathlib import Path
import sys

RACINE = Path(__file__).resolve().parents[1]
CIBLE = RACINE / "dist" / "BatiChif.html"
ERREURS = []


def verifier(nom, condition, detail=""):
    print(("  ✓ " if condition else "  ✗ ") + nom + (("  — " + detail) if detail and not condition else ""))
    if not condition:
        ERREURS.append(nom)
    return condition


def clic_plan(page, x, y):
    page.evaluate(
        """([x, y]) => {
            const svg = document.getElementById('pm-svg');
            const r = svg.getBoundingClientRect();
            const vb = svg.viewBox.baseVal;
            svg.dispatchEvent(new MouseEvent('click', {
                clientX: r.left + (x - vb.x) / vb.width * r.width,
                clientY: r.top + (y - vb.y) / vb.height * r.height,
                bubbles: true
            }));
        }""",
        [x, y],
    )


def main():
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        nav = p.chromium.launch()
        page = nav.new_page(viewport={"width": 1500, "height": 950})
        erreurs_js = []
        page.on("pageerror", lambda e: erreurs_js.append(str(e)))
        page.goto(CIBLE.as_uri())
        page.wait_for_timeout(800)

        print("1. Ordre des onglets : Plan avant Métré")
        noms = [t.strip() for t in page.locator(".tab-btn").all_inner_texts()]
        verifier("onglet « Plan » présent", any(n.endswith("Plan") for n in noms), str(noms))
        verifier("plus de « Plan & métré »", not any("Plan & métré" in n for n in noms), str(noms))
        i_plan = noms.index([n for n in noms if n.endswith("Plan")][0])
        i_metre = noms.index([n for n in noms if "Métré" in n][0])
        verifier("Plan vient avant Métré", i_plan < i_metre, "%s / %s" % (i_plan, i_metre))

        print("2. Onglet Plan allégé : panneaux repliables")
        page.click('.tab-btn[data-tab="planmetre"]')
        page.wait_for_timeout(400)
        verifier("boutons de panneaux", page.locator("#pm-pan-gauche").count() == 1 and page.locator("#pm-pan-seul").count() == 1)
        verifier("tableaux repliés par défaut", not page.locator("#pm-bas").is_visible())
        verifier("locaux visibles", page.locator("#pm-arbo").is_visible())
        page.click("#pm-pan-gauche")
        page.wait_for_timeout(250)
        verifier("locaux repliés", not page.locator("#pm-arbo").is_visible())
        page.click("#pm-pan-gauche")
        page.wait_for_timeout(250)
        verifier("locaux réaffichés", page.locator("#pm-arbo").is_visible())
        page.click("#pm-pan-seul")
        page.wait_for_timeout(250)
        verifier("plan seul : tous les panneaux repliés",
                 not page.locator("#pm-arbo").is_visible() and not page.locator("#pm-props").is_visible()
                 and not page.locator("#pm-bas").is_visible())
        page.click("#pm-pan-seul")
        page.wait_for_timeout(250)
        verifier("panneaux rendus", page.locator("#pm-arbo").is_visible() and page.locator("#pm-props").is_visible())

        print("3. Modéliser un plan sans fichier")
        page.click("#pm-vierge")
        page.wait_for_timeout(350)
        verifier("fenêtre de création", page.locator(".pm-modale-compact").is_visible())
        page.fill("#pv-largeur", "10")
        page.fill("#pv-hauteur", "8")
        page.fill("#pv-pxm", "50")
        page.click("#pv-creer")
        page.wait_for_timeout(700)
        verifier("échelle posée", page.evaluate("() => App.planMetre.pxM()") == 50)
        plan = page.evaluate("() => App.planMetre.planActif()")
        verifier("plan actif déclaré", bool(plan and plan["nom"]), str(plan))
        pxm = page.evaluate("() => App.planMetre.pxM()")
        for dx, dy in [(0, 0), (4 * pxm, 0), (4 * pxm, 3 * pxm), (0, 3 * pxm)]:
            clic_plan(page, 50 + dx, 50 + dy)
        clic_plan(page, 50, 50)
        page.wait_for_timeout(600)
        verifier("pièce dessinée", page.evaluate("() => App.planMetre.etat().locaux.length") == 1)
        surf = page.evaluate("() => App.planMetre.totauxGlobaux().surface")
        verifier("surface ≈ 12 m²", abs(surf - 12) < 0.4, str(surf))

        print("4. Éléments de métré dans les propriétés, reliés à l'onglet Métré")
        verifier("bloc de métré du local", page.locator(".pm-pont").count() == 1)
        texte_pont = page.inner_text(".pm-tab-pont")
        verifier("sol, murs, plafond, plinthes", all(x in texte_pont for x in ["Sol", "Murs", "Plafond", "Plinthes"]), texte_pont[:80])
        verifier("utilités (prises, chauffage)", "Prises" in texte_pont and "Chauffage" in texte_pont)
        page.click("#pm-vers-metre")
        page.wait_for_timeout(900)
        verifier("onglet Métré ouvert", page.evaluate("() => document.querySelector('.tab.actif').id") == "tab-metre")
        verifier("détail du plan dans le Métré", page.locator("#mt-detail-plan").count() == 1)
        verifier("local repris dans le détail", "Local 1" in page.inner_text("#mt-detail-plan"))
        page.click("#mt-detail-plan [data-plan-local]")
        page.wait_for_timeout(800)
        verifier("retour au Plan depuis le Métré", page.evaluate("() => document.querySelector('.tab.actif').id") == "tab-planmetre")
        verifier("local sélectionné dans le Plan", page.evaluate("() => !!(App.planMetreUi.etatUi.sel && App.planMetreUi.etatUi.sel.type === 'local')"))

        print("5. Fenêtres de paramétrage réduites et pliables")
        page.click("#pm-params")
        page.wait_for_timeout(300)
        sections = page.locator("#pm-modale .pm-acc-sec").count()
        verifier("paramètres en sections pliables", sections == 4, str(sections))
        ouvertes = page.evaluate("() => Array.from(document.querySelectorAll('#pm-modale .pm-acc-sec')).filter(d => d.open).length")
        verifier("deux sections ouvertes seulement", ouvertes == 2, str(ouvertes))
        boite = page.locator("#pm-modale .pm-modale-boite").bounding_box()
        verifier("fenêtre compacte (hauteur < 84 % de l'écran)", boite["height"] < 950 * 0.86, str(boite["height"]))
        page.click("#pm-params-ok")
        page.wait_for_timeout(300)

        print("6. Planning : durées, tâches et jalons")
        page.evaluate("() => App.liaison.chiffrageParDefaut()")
        page.wait_for_timeout(800)
        page.click('.tab-btn[data-tab="planning"]')
        page.wait_for_timeout(600)
        nb0 = page.locator("[data-tache]").count()
        verifier("tâches générées", nb0 > 3, str(nb0))
        tid = page.locator("[data-tache]").first.get_attribute("data-tache")
        d0 = page.evaluate("() => App.planning.formule()")
        page.fill('[data-duree="%s"]' % tid, "7")
        page.dispatch_event('[data-duree="%s"]' % tid, "change")
        page.wait_for_timeout(500)
        d1 = page.evaluate("() => App.planning.formule()")
        verifier("durée modifiable", page.evaluate("() => App.planning.taches()[0].duree") == 7, str(page.evaluate("() => App.planning.taches()[0].duree")))
        verifier("total recalculé", d1 > d0, "%s → %s" % (d0, d1))
        page.fill("#pl-nom", "Essais et réception")
        page.fill("#pl-duree", "4")
        page.click("#pl-add")
        page.wait_for_timeout(500)
        verifier("tâche ajoutée", page.locator("[data-tache]").count() == nb0 + 1, str(page.locator("[data-tache]").count()))
        verifier("tâche nommée", page.evaluate("() => App.planning.taches().some(t => t.nom === 'Essais et réception')"))
        page.fill("#pl-nom", "Réception du chantier")
        page.click("#pl-jalon")
        page.wait_for_timeout(500)
        verifier("jalon ajouté", page.evaluate("() => App.planning.taches().filter(t => t.jalon).length") == 1)
        verifier("jalon sans durée", page.evaluate("() => App.planning.taches().filter(t => t.jalon)[0].duree") == 0)
        verifier("jalon visible dans le diagramme", page.locator(".gantt-jalon").count() == 1)
        avant = page.evaluate("() => App.planning.taches().length")
        page.locator("[data-suppr]").last.click()
        page.wait_for_timeout(400)
        verifier("suppression", page.evaluate("() => App.planning.taches().length") == avant - 1)
        page.locator("[data-monte]").nth(1).click()
        page.wait_for_timeout(400)
        verifier("réordonnancement possible", page.locator("[data-tache]").count() == avant - 1)

        print("7. Compétences : tout appliquer, tout annuler, plier, cocher")
        page.click('.tab-btn[data-tab="skills"]')
        page.wait_for_timeout(700)
        total = page.evaluate("() => App.skills.COMPETENCES.length")
        verifier("bouton « Appliquer toutes »", page.locator("#sk-tout").count() == 1)
        verifier("bouton « Annuler toutes »", page.locator("#sk-rien").count() == 1)
        verifier("case de sélection par fiche", page.locator("[data-sel-skill]").count() == total, str(page.locator("[data-sel-skill]").count()))
        page.click("#sk-tout")
        page.wait_for_timeout(700)
        verifier("toutes appliquées", page.evaluate("() => App.skills.appliqueesIds().length") == total,
                 str(page.evaluate("() => App.skills.appliqueesIds().length")))
        verifier("fiches pliées par défaut", page.locator(".sk-corps").count() == 0)
        page.click("#sk-deplier")
        page.wait_for_timeout(700)
        verifier("tout déplier", page.locator(".sk-corps").count() == total, str(page.locator(".sk-corps").count()))
        page.click("#sk-plier")
        page.wait_for_timeout(600)
        verifier("tout plier", page.locator(".sk-corps").count() == 0)
        page.locator("[data-pli]").first.click()
        page.wait_for_timeout(500)
        verifier("plier/déplier une fiche", page.locator(".sk-corps").count() == 1)
        premier = page.locator("[data-sel-skill]").first
        premier.click()
        page.wait_for_timeout(600)
        verifier("décocher une compétence", page.evaluate("() => App.skills.appliqueesIds().length") == total - 1)
        page.click("#sk-rien")
        page.wait_for_timeout(700)
        verifier("tout annuler", page.evaluate("() => App.skills.appliqueesIds().length") == 0)

        print("8. Audit : chaque point mène à sa zone de correction")
        page.click("#sk-tout")   # remettre les compétences pour retrouver des contrôles
        page.wait_for_timeout(700)
        page.click('.tab-btn[data-tab="audit"]')
        page.wait_for_timeout(900)
        nb_corriger = page.locator("[data-corriger]").count()
        verifier("boutons « Corriger »", nb_corriger > 0, str(nb_corriger))
        cible = page.locator("[data-corriger]").first.get_attribute("data-corriger")
        attendu = page.evaluate("""(id) => {
            const x = App.audit.lancer().find(z => z.id === id);
            const c = App.audit.cibleDe(x);
            return c.onglet;
        }""", cible)
        page.locator("[data-corriger]").first.click()
        page.wait_for_timeout(1000)
        actif = page.evaluate("() => document.querySelector('.tab.actif').id")
        verifier("navigation vers l'onglet attendu", actif == "tab-" + attendu, "%s ≠ tab-%s" % (actif, attendu))
        verifier("zone surlignée", page.locator(".surligne").count() >= 1)
        page.click('.tab-btn[data-tab="audit"]')
        page.wait_for_timeout(800)
        page.click(".audit-details summary")   # la liste des points est repliée par défaut
        page.wait_for_timeout(300)
        pts = page.locator("[data-pt-skill]")
        verifier("points de contrôle cliquables", pts.count() > 0, str(pts.count()))
        pts.first.click()
        page.wait_for_timeout(900)
        verifier("point de contrôle → onglet Compétences",
                 page.evaluate("() => document.querySelector('.tab.actif').id") == "tab-skills")
        verifier("fiche de la compétence ouverte", page.locator(".sk-corps").count() >= 1)

        print("9. Arbitrage : aller à la zone à régler")
        page.click('.tab-btn[data-tab="arbitrage"]')
        page.wait_for_timeout(700)
        boutons = page.locator("[data-arb-onglet]").count()
        verifier("boutons d'arbitrage", boutons > 0, str(boutons))
        voulu = page.locator("[data-arb-onglet]").first.get_attribute("data-arb-onglet")
        page.locator("[data-arb-onglet]").first.click()
        page.wait_for_timeout(900)
        verifier("navigation arbitrage → %s" % voulu,
                 page.evaluate("() => document.querySelector('.tab.actif').id") == "tab-" + voulu)

        verifier("aucune erreur JS", not erreurs_js, " | ".join(erreurs_js[:3]))
        nav.close()

    print()
    if ERREURS:
        print("%d contrôle(s) en échec : %s" % (len(ERREURS), ", ".join(ERREURS)))
        return 1
    print("Tous les contrôles d'ergonomie sont passés.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
