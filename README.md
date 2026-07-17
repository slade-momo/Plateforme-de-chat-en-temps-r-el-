# Chat temps réel boutique-client

Plateforme de messagerie instantanée multi-utilisateurs (clients ↔ conseillers), en temps réel via WebSocket/Socket.io, avec persistance MongoDB, entièrement conteneurisée avec Docker Compose.

## Architecture

- **client/** — Application React (Vite) servie par nginx, se connecte au serveur en WebSocket
- **server/** — Serveur Node.js + Express + Socket.io, gère les salons (rooms) et la diffusion des messages
- **mongo** — Base de données MongoDB (image officielle), persistance via un volume Docker nommé

## Prérequis

- Docker ≥ 24.x
- Docker Compose ≥ v2 (`docker compose`, intégré à Docker Desktop / Docker Engine)

Aucune autre dépendance n'est nécessaire sur la machine hôte : Node.js et les paquets npm sont installés à l'intérieur des conteneurs.

## Démarrage

Depuis la racine du projet :

```bash
docker compose up --build
```

Cette commande va :
1. Construire l'image du serveur (Node.js)
2. Construire l'image du client (build React puis image nginx)
3. Démarrer MongoDB, le serveur, puis le client
4. Créer le réseau interne `chat-network` et le volume `mongo-data`

## Accès à l'application

| Service | URL | Description |
|---|---|---|
| Client (chat) | http://localhost:3000 | Interface web du chat |
| Serveur (API/health) | http://localhost:4000/health | Vérifie que le serveur répond |
| MongoDB | localhost:27017 (interne uniquement) | Non exposé à l'extérieur du réseau Docker |

## Utilisation

1. Ouvrir http://localhost:3000 dans un premier onglet, se connecter avec le rôle **Client**, salon `boutique-1`
2. Ouvrir http://localhost:3000 dans un second onglet (ou navigateur), se connecter avec le rôle **Conseiller**, même salon `boutique-1`
3. Échanger des messages : ils s'affichent en temps réel des deux côtés et sont persistés en base
4. Rafraîchir la page : l'historique des messages du salon est rechargé depuis MongoDB

## Configuration (variables d'environnement)

Définies dans `docker-compose.yml`, modifiables si besoin :

| Variable | Service | Description | Valeur par défaut |
|---|---|---|---|
| `PORT` | server | Port d'écoute du serveur | `4000` |
| `MONGO_URI` | server | URI de connexion MongoDB | `mongodb://mongo:27017/chatboutique` |
| `CLIENT_ORIGIN` | server | Origine autorisée pour CORS/Socket.io | `http://localhost:3000` |
| `VITE_SERVER_URL` | client (build) | URL du serveur utilisée par le client | `http://localhost:4000` |

## Arrêt et nettoyage

```bash
# Arrêter les conteneurs
docker compose down

# Arrêter et supprimer aussi les données MongoDB persistées
docker compose down -v
```

## Développement local (sans Docker, optionnel)

```bash
# Terminal 1 : serveur
cd server
npm install
MONGO_URI=mongodb://localhost:27017/chatboutique npm run dev

# Terminal 2 : client
cd client
npm install
npm run dev
```

## Structure du projet

```
chat-boutique/
├── docker-compose.yml
├── README.md
├── server/
│   ├── Dockerfile
│   ├── package.json
│   ├── server.js
│   └── models/
│       └── Message.js
└── client/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── App.css
        └── socket.js
```
