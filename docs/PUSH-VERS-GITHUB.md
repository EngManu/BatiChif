# Pousser BatiChif vers GitHub

➡️ **La procédure complète est dans [`PUBLIER-SUR-GITHUB.md`](PUBLIER-SUR-GITHUB.md).**

Dépôt visé : **https://github.com/EngManu/BatiChif.git**

En deux commandes, une fois l'authentification en place (`gh auth login && gh auth setup-git`) :

```bash
cd "Agent IA/BatiChif"
./scripts/publier-github.sh --publier --force
```

Le script explique d'abord ce qu'il va faire (diagnostic sans écriture), refuse de
remplacer la branche distante sans `--force`, et n'enregistre aucun jeton.
