// seed-linux-course.mjs
// Run with: node scripts/seed-linux-course.mjs

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://qaerncjumffcdgjcmjua.supabase.co'
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFhZXJuY2p1bWZmY2RnamNtanVhIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NTcxOTE5NSwiZXhwIjoyMDkxMjk1MTk1fQ.NHkYGzlmBec78eY0O2MsZDtLx1u4l-zPo0grmGvJCxI'
const ADMIN_EMAIL = 'info@pixelbaobab.com'

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
})

// ─── Get admin profile ────────────────────────────────────────────────────────
const { data: adminProfile, error: profileErr } = await supabase
  .from('profiles')
  .select('id')
  .eq('email', ADMIN_EMAIL)
  .single()

if (profileErr || !adminProfile) {
  console.error('❌ Admin profile not found:', profileErr?.message)
  process.exit(1)
}

const AUTHOR_ID = adminProfile.id
console.log('✅ Admin found:', AUTHOR_ID)

// ─── Create course ────────────────────────────────────────────────────────────
const { data: course, error: courseErr } = await supabase
  .from('courses')
  .insert({
    title: 'Linux — Les Commandes',
    description: 'Maîtrisez les commandes Linux essentielles : navigation, gestion de fichiers, éditeurs de texte (Nano, Vim) et outils système. Cours complet pour débutants et intermédiaires.',
    subject: 'Linux / Système',
    level: 'Débutant',
    duration_minutes: 120,
    cover_color: '#34d399',
    tags: ['linux', 'bash', 'terminal', 'commandes', 'vim', 'nano', 'système'],
    status: 'published',
    author_id: AUTHOR_ID,
  })
  .select()
  .single()

if (courseErr) { console.error('❌ Course error:', courseErr.message); process.exit(1) }
console.log('✅ Course created:', course.id)

const COURSE_ID = course.id

// ─── Slides ───────────────────────────────────────────────────────────────────
const slides = [
  // 0 ─ TITLE
  {
    position: 0,
    type: 'title',
    title: 'Linux — Les Commandes',
    content: {
      overline: 'Linux / Système',
      subtitle: 'Maîtrisez les commandes essentielles du terminal Linux : navigation, fichiers, processus, éditeurs.',
      meta: [
        { label: 'Niveau', value: 'Débutant' },
        { label: 'Durée', value: '120 min' },
        { label: 'Outil', value: 'Terminal / WSL' },
      ],
    },
    speaker_notes: 'Introduction générale. Présenter le plan : histoire, commandes de base, nano, vim, exercices.',
  },

  // 1 ─ HISTOIRE
  {
    position: 1,
    type: 'concept',
    title: 'Histoire de Linux',
    content: {
      body: 'Linux est un système d\'exploitation open-source créé par Linus Torvalds en 1991, inspiré de Minix (Andrew Tanenbaum, 1987) et de Unix (AT&T, 1970). La première distribution Debian date de 1993. En 2002, l\'environnement graphique KDE rend Linux accessible au grand public.',
      points: [
        { icon: '🖥️', title: 'Unix (1970)', desc: 'AT&T — premier système en ligne de commande performant.' },
        { icon: '📚', title: 'Minix (1987)', desc: 'Andrew Tanenbaum crée un mini Unix pour l\'enseignement.' },
        { icon: '🐧', title: 'Linux (1991)', desc: 'Linus Torvalds réécrit un OS inspiré de Minix, code source libre.' },
        { icon: '🖱️', title: 'KDE (2002)', desc: 'Bureau graphique convivial, Linux devient accessible à tous.' },
      ],
    },
    speaker_notes: 'Insister sur la philosophie open-source et la communauté.',
  },

  // 2 ─ À PROPOS
  {
    position: 2,
    type: 'concept',
    title: 'Pourquoi apprendre Linux ?',
    content: {
      body: 'Linux détient plus de 90 % des serveurs cloud dans le monde et représente 55,9 % des environnements des développeurs professionnels (enquête StackOverflow). C\'est le système d\'exploitation le plus utilisé dans le cloud, l\'embarqué et le gaming (Steam Deck, Proton).',
      points: [
        { icon: '☁️', title: 'Cloud dominant', desc: '+90 % des serveurs d\'infrastructure et d\'hébergement tournent sous Linux.' },
        { icon: '👨‍💻', title: 'Développeurs', desc: '55,9 % des devs pro utilisent Linux selon StackOverflow.' },
        { icon: '🎮', title: 'Gaming', desc: 'Steam Deck, Proton — adoption en hausse dans le gaming.' },
        { icon: '🔐', title: 'Sécurité', desc: 'Meilleure sécurité, open-source, gestionnaire de paquets puissant.' },
      ],
    },
    speaker_notes: 'Motiver les étudiants sur l\'importance de Linux dans le monde pro.',
  },

  // 3 ─ QU'EST-CE QU'UNE COMMANDE
  {
    position: 3,
    type: 'concept',
    title: "Qu'est-ce qu'une commande Linux ?",
    content: {
      body: 'Une commande Linux est un programme ou utilitaire qui s\'exécute en ligne de commande. Une ligne de commande accepte des lignes de texte et les traite en instructions pour l\'ordinateur.',
      points: [
        { icon: '⚙️', title: 'Programme', desc: 'Chaque commande est un programme exécutable sur le système.' },
        { icon: '🚩', title: 'Flags', desc: 'Options passées avec - (court) ou -- (long). Ex: ls -l ou ls --help' },
        { icon: '📥', title: 'Arguments', desc: 'L\'entrée de la commande. Ex: chemin d\'un fichier ou texte à traiter.' },
        { icon: '🖱️', title: 'GUI = CLI', desc: 'Toute interface graphique est une abstraction de commandes CLI.' },
      ],
      sideCode: '# Structure d\'une commande Linux\n# commande [flags] [arguments]\n\nls -l /home/user\n# │   │  └── argument (chemin)\n# │   └──── flag (format long)\n# └──────── commande\n\n# Obtenir de l\'aide\nls --help\nman ls',
      sideLanguage: 'bash',
    },
    speaker_notes: 'Expliquer la différence entre flag court (-l) et flag long (--list).',
  },

  // 4 ─ DÉBUTER SUR LINUX / WSL
  {
    position: 4,
    type: 'concept',
    title: 'Comment bien débuter sur Linux',
    content: {
      body: 'Avant de commencer, lancez un terminal (Ctrl + Alt + T sur Linux). Sur Windows, utilisez WSL (Windows Subsystem for Linux) pour exécuter un environnement Linux sans machine virtuelle.',
      points: [
        { icon: '💻', title: 'Linux natif', desc: 'Ouvrir le terminal avec Ctrl + Alt + T ou via le gestionnaire d\'applications.' },
        { icon: '🪟', title: 'WSL sur Windows', desc: 'wsl --install Ubuntu dans PowerShell admin. Ou télécharger Ubuntu 22.04 LTS.' },
        { icon: '🍎', title: 'macOS', desc: 'Utiliser Terminal.app ou iTerm2 — même syntaxe bash/zsh.' },
        { icon: '📖', title: 'Manuel', desc: 'Toutes les commandes ont un manuel : man <commande>' },
      ],
      sideCode: '# Installer WSL (Windows)\nwsl --install Ubuntu\n\n# Vérifier la version WSL\nwsl --list --verbose\n\n# Ouvrir un terminal Linux\n# Ctrl + Alt + T (Linux)\n# PowerShell > wsl (Windows)',
      sideLanguage: 'bash',
    },
    speaker_notes: 'Vérifier que tous les étudiants ont accès à un terminal avant de continuer.',
  },

  // 5 ─ COMMANDE LS
  {
    position: 5,
    type: 'code',
    title: 'La commande "ls"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# ls — List directory contents
# Affiche les fichiers et dossiers du répertoire courant

ls                    # Affichage simple
ls -l                 # Format long (permissions, propriétaire, taille)
ls -a                 # Tous les fichiers (y compris cachés .*)
ls -lh                # Format long + tailles lisibles (Ko, Mo, Go)
ls -la                # Long + cachés (combinaison)
ls /home/user         # Lister un répertoire spécifique
ls *.txt              # Lister uniquement les .txt

# Exemple de sortie ls -lh :
# -rw-r--r-- 1 user user 4.2K mai  8 10:30 fichier.txt
# drwxr-xr-x 2 user user 4.0K mai  8 09:00 Documents/
# │           │  └── taille
# │           └── propriétaire
# └── permissions (r=lire, w=écrire, x=exécuter)`,
      note: '💡 Utilise ls --help pour voir toutes les options disponibles.',
    },
    speaker_notes: 'Faire pratiquer ls dans différents répertoires.',
  },

  // 6 ─ COMMANDE SUDO
  {
    position: 6,
    type: 'code',
    title: 'Commande "sudo"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# sudo — SuperUser DO
# Exécute une commande en tant que super-utilisateur (root)

# Installer un paquet
sudo apt install vim

# Mettre à jour la liste des paquets
sudo apt update

# Mettre à jour tous les paquets installés
sudo apt-get upgrade

# Mettre à jour et upgrader en une commande
sudo apt update && sudo apt upgrade -y

# Ouvrir un fichier système en écriture
sudo nano /etc/hosts

# Se connecter en tant que root (à éviter en production)
sudo su

# NB : sudo demandera votre mot de passe admin
# Les 5 minutes suivantes, sudo ne redemande pas`,
      note: '⚠️ Utilisez sudo uniquement quand c\'est nécessaire. Une mauvaise commande sudo peut endommager le système.',
    },
    speaker_notes: 'Insister sur les risques : ne jamais faire sudo rm -rf / sans comprendre.',
  },

  // 7 ─ COMMANDE CD
  {
    position: 7,
    type: 'code',
    title: 'La commande "cd"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# cd — Change Directory
# Change le répertoire courant

cd /home/user          # Va vers /home/user (chemin absolu)
cd Documents           # Va dans le sous-dossier Documents (relatif)
cd ..                  # Remonte d'un niveau dans l'arborescence
cd ../..               # Remonte de deux niveaux
cd ~                   # Va vers le répertoire personnel (~)
cd                     # Identique à cd ~ (sans argument)
cd -                   # Retourne au répertoire précédent

# Exemples pratiques
cd /var/log            # Aller dans les logs système
cd ~/Downloads         # Aller dans Téléchargements
cd ..                  # Remonter
pwd                    # Afficher où on est maintenant

# Astuce : utiliser Tab pour l'autocomplétion
cd Doc[TAB]            # Complète en "Documents/"`,
      note: '💡 Combine cd avec pwd pour toujours savoir où tu es dans l\'arborescence.',
    },
    speaker_notes: 'Faire naviguer les étudiants dans l\'arborescence avec cd et pwd.',
  },

  // 8 ─ COMMANDES PWD & CP
  {
    position: 8,
    type: 'code',
    title: 'Commandes "pwd" et "cp"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# pwd — Print Working Directory
# Affiche le chemin absolu du répertoire courant

pwd
# Sortie : /home/john/Documents

# ────────────────────────────────────────────
# cp — Copy
# Copie des fichiers et répertoires

cp fichier.txt copie.txt          # Copie fichier.txt en copie.txt
cp fichier.txt /home/user/        # Copie dans un répertoire
cp -r dossier/ dossier_copie/     # Copie récursive d'un dossier
cp -i fichier.txt dest.txt        # Demande confirmation si dest existe
cp -v fichier.txt dest.txt        # Mode verbeux (affiche les actions)

# Copier plusieurs fichiers dans un dossier
cp fichier1.txt fichier2.txt /destination/

# Copier en conservant les permissions et dates
cp -p fichier.txt backup.txt`,
      note: '💡 cp -r est obligatoire pour copier des dossiers (récursif).',
    },
    speaker_notes: 'pwd est essentiel pour se repérer. cp -r pour les dossiers.',
  },

  // 9 ─ COMMANDES RM & MV
  {
    position: 9,
    type: 'code',
    title: 'Commandes "rm" et "mv"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# rm — Remove
# Supprime des fichiers et répertoires (IRRÉVERSIBLE !)

rm fichier.txt            # Supprime un fichier
rm -r dossier/            # Supprime un dossier et son contenu
rm -f fichier.txt         # Force la suppression sans confirmation
rm -rf dossier/           # Force + récursif (dangereux !)
rm -i fichier.txt         # Demande confirmation avant chaque suppression

# ⚠️ JAMAIS : rm -rf /  (supprime tout le système !)

# ────────────────────────────────────────────
# mv — Move (déplace ou renomme)

mv fichier.txt nouveau_nom.txt    # Renomme fichier.txt
mv fichier.txt /home/user/        # Déplace dans un autre dossier
mv dossier/ /destination/         # Déplace un dossier
mv -i source.txt dest.txt         # Confirmation si dest existe
mv fichier1.txt fichier2.txt /dossier/  # Déplace plusieurs fichiers`,
      note: '⚠️ rm est PERMANENT. Il n\'y a pas de corbeille. Préférez rm -i pour confirmer.',
    },
    speaker_notes: 'Attention sur rm -rf. Faire d\'abord des tests sur des fichiers de test.',
  },

  // 10 ─ COMMANDE MKDIR
  {
    position: 10,
    type: 'code',
    title: 'Commande "mkdir"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# mkdir — Make Directory
# Crée un ou plusieurs répertoires

mkdir mon_dossier                 # Crée un dossier
mkdir -p parent/enfant/petit      # Crée l'arborescence complète (-p)
mkdir images/ videos/ docs/       # Crée plusieurs dossiers à la fois
mkdir -m 755 dossier_public       # Crée avec les permissions définies

# Exemple pratique — organiser un projet
mkdir -p mon_projet/{src,public,docs,tests}
# Crée : mon_projet/src/
#        mon_projet/public/
#        mon_projet/docs/
#        mon_projet/tests/

# ────────────────────────────────────────────
# rmdir — Remove Directory (dossier vide seulement)
rmdir dossier_vide                # Supprime un dossier vide
rmdir -p parent/enfant/           # Supprime l'arborescence si vide

# Pour supprimer un dossier non vide, utiliser rm -r`,
      note: '💡 mkdir -p est très utile pour créer toute une structure de projet en une commande.',
    },
    speaker_notes: 'Montrer la brace expansion {src,public} — très pratique.',
  },

  // 11 ─ COMMANDES TOUCH & CAT
  {
    position: 11,
    type: 'code',
    title: 'Commandes "touch" et "cat"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# touch — Crée un fichier vide ou met à jour l'horodatage
touch nouveau_fichier.txt         # Crée un fichier vide
touch fichier1.txt fichier2.txt   # Crée plusieurs fichiers
touch -t 202501010900 fichier.txt # Définit une date précise

# Utilisation courante en dev
touch index.html style.css app.js # Crée la structure d'un projet web

# ────────────────────────────────────────────
# cat — Concatenate
# Affiche, crée et concatène des fichiers

cat fichier.txt                   # Affiche le contenu
cat fichier1.txt fichier2.txt     # Affiche les deux fichiers
cat -n fichier.txt                # Affiche avec numéros de ligne
cat > nouveau.txt                 # Crée un fichier (Ctrl+D pour terminer)
cat >> fichier.txt                # Ajoute du contenu à la fin (append)

# Concatener deux fichiers en un seul
cat fichier1.txt fichier2.txt > fusion.txt

# Voir un fichier sans ouvrir d'éditeur
cat /etc/hostname                 # Affiche le nom de l'hôte`,
      note: '💡 cat est parfait pour un aperçu rapide. Pour les grands fichiers, utilisez less ou more.',
    },
    speaker_notes: 'cat est souvent utilisé avec des pipes | pour filtrer du contenu.',
  },

  // 12 ─ COMMANDES UNZIP & ZIP
  {
    position: 12,
    type: 'code',
    title: 'Commandes "zip" et "unzip"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# unzip — Extraire une archive .zip
unzip images.zip                  # Extrait dans le répertoire courant
unzip images.zip -d /destination/ # Extrait dans un dossier spécifique
unzip -l images.zip               # Liste le contenu sans extraire
unzip -o images.zip               # Écrase sans demander confirmation

# ────────────────────────────────────────────
# zip — Créer une archive .zip
zip archive.zip fichier.txt       # Compresse un fichier
zip archive.zip *.txt             # Compresse tous les .txt
zip -r archive.zip dossier/       # Compresse un dossier (récursif)
zip -r projet.zip src/ docs/      # Compresse plusieurs dossiers

# ────────────────────────────────────────────
# tar — Alternative à zip (plus courant sur Linux)
tar -czf archive.tar.gz dossier/  # Crée une archive .tar.gz
tar -xzf archive.tar.gz           # Extrait une archive .tar.gz
tar -tzf archive.tar.gz           # Liste le contenu

# Installer unzip si absent
sudo apt install unzip`,
      note: '💡 Sur Linux, tar.gz est plus courant que .zip. Les deux s\'utilisent couramment.',
    },
    speaker_notes: 'Montrer les deux formats. tar est le standard Linux, zip pour la compatibilité Windows.',
  },

  // 13 ─ COMMANDE ECHO
  {
    position: 13,
    type: 'code',
    title: 'Commande "echo"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# echo — Affiche du texte ou des variables

echo "Bonjour le monde"           # Affiche du texte
echo $HOME                        # Affiche la variable HOME
echo $USER                        # Affiche l'utilisateur courant
echo $PATH                        # Affiche le PATH système

# Variables personnalisées
variable="Bonjour"
echo $variable                    # Affiche : Bonjour

# Séquences d'échappement avec -e
echo -e "Ligne 1\nLigne 2"       # Retour à la ligne
echo -e "Colonne1\tColonne2"     # Tabulation

# Écrire dans un fichier
echo "Hello" > fichier.txt        # Crée/écrase fichier.txt
echo "Nouvelle ligne" >> fichier.txt  # Ajoute à la fin (append)

# Afficher sans saut de ligne
echo -n "Sans retour à la ligne"

# Utilisation dans les scripts shell
NOM="Alice"
echo "Bonjour, $NOM ! Tu es connecté sur $(hostname)"`,
      note: '💡 echo est essentiel dans les scripts bash pour afficher des messages et des logs.',
    },
    speaker_notes: 'Montrer la différence entre > (écrase) et >> (append). Très important !',
  },

  // 14 ─ COMMANDES ALIAS & UNALIAS
  {
    position: 14,
    type: 'code',
    title: 'Commandes "alias" et "unalias"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# alias — Créer des raccourcis de commandes

# Créer un alias temporaire (valable dans la session)
alias ll='ls -l'
alias la='ls -la'
alias cls='clear'
alias update='sudo apt update && sudo apt upgrade -y'

# Utiliser l'alias
ll                                # Équivaut à ls -l

# Lister tous les alias actifs
alias

# ────────────────────────────────────────────
# unalias — Supprimer un alias

unalias ll                        # Supprime l'alias ll
unalias -a                        # Supprime TOUS les alias

# ────────────────────────────────────────────
# Rendre les alias permanents (dans ~/.bashrc)
echo "alias ll='ls -l'" >> ~/.bashrc
echo "alias la='ls -la'" >> ~/.bashrc
source ~/.bashrc                  # Recharge la config

# Exemples d'alias utiles
alias ..='cd ..'
alias ...='cd ../..'
alias grep='grep --color=auto'
alias df='df -h'`,
      note: '💡 Pour rendre un alias permanent, l\'ajouter dans ~/.bashrc puis faire source ~/.bashrc',
    },
    speaker_notes: 'Les alias sont un vrai gain de productivité. Montrer comment les rendre permanents.',
  },

  // 15 ─ COMMANDE SHUTDOWN
  {
    position: 15,
    type: 'code',
    title: 'Commande "shutdown"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# shutdown — Éteindre, redémarrer ou planifier l'arrêt

# Éteindre immédiatement
sudo shutdown now
sudo poweroff                     # Alias rapide

# Éteindre avec un délai (en minutes)
sudo shutdown +10                 # Dans 10 minutes
sudo shutdown 20:30               # À 20h30 précises

# Redémarrer
sudo shutdown -r now              # Redémarre immédiatement
sudo reboot                       # Alias rapide

# Annuler un arrêt planifié
sudo shutdown -c

# Envoyer un message aux utilisateurs connectés
sudo shutdown +15 "Sauvegardez votre travail, arrêt dans 15 min"

# Mettre en veille (suspend)
sudo systemctl suspend

# Hiberner
sudo systemctl hibernate`,
      note: '💡 Sur WSL (Windows), shutdown n\'arrête pas Windows — utilisez l\'interface graphique.',
    },
    speaker_notes: 'shutdown -c pour annuler est souvent oublié. Utile en production.',
  },

  // 16 ─ COMMANDES PS & KILL
  {
    position: 16,
    type: 'code',
    title: 'Commandes "ps" et "kill"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# ps — Process Status
# Affiche les processus de la session en cours

ps                                # Processus de la session
ps aux                            # Tous les processus du système
ps aux | grep firefox             # Chercher un processus spécifique

# Sortie de ps :
# PID   TTY    TIME     CMD
# 17181 pts/0  00:00:00 bash
# 12189 pts/0  00:00:00 ps

# ────────────────────────────────────────────
# kill — Terminer un processus

kill 1234                         # Envoie SIGTERM au PID 1234
kill -9 1234                      # SIGKILL (force) — irréversible
killall firefox                   # Tue tous les processus "firefox"
pkill firefox                     # Identique à killall

# Trouver le PID d'un programme
pgrep firefox                     # Retourne le PID
pidof bash                        # Retourne le PID de bash

# top / htop — Gestionnaire de processus interactif
top                               # Affichage basique
htop                              # Version améliorée (sudo apt install htop)`,
      note: '⚠️ kill -9 force la terminaison sans nettoyage. Préférez kill simple d\'abord.',
    },
    speaker_notes: 'Montrer ps aux | grep pour chercher un processus. Très utilisé en pratique.',
  },

  // 17 ─ COMMANDE GREP
  {
    position: 17,
    type: 'code',
    title: 'La commande "grep"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# grep — Global Regular Expression Print
# Recherche des lignes correspondant à un motif

grep "stat" site.html             # Cherche "stat" dans site.html
grep -i "linux" fichier.txt       # -i : insensible à la casse
grep -n "erreur" log.txt          # -n : affiche les numéros de ligne
grep -c "stat" site.html          # -c : compte les occurrences (→ 10)
grep -v "commentaire" code.js     # -v : inverse (lignes sans le motif)
grep -r "TODO" src/               # -r : recherche récursive dans dossier
grep -l "API_KEY" .               # -l : liste les fichiers contenant le motif

# Avec expressions régulières
grep "^import" app.js             # Lignes commençant par "import"
grep "\.js$" liste.txt            # Lignes finissant par ".js"
grep "[0-9]" fichier.txt          # Lignes contenant un chiffre

# Combiné avec d'autres commandes (pipe)
ps aux | grep firefox             # Filtrer les processus
cat log.txt | grep "ERROR"        # Filtrer les erreurs d'un log
ls -la | grep "^d"                # Lister uniquement les dossiers`,
      note: '💡 grep est l\'un des outils les plus puissants de Linux. Maîtrisez-le !',
    },
    speaker_notes: 'Les pipes avec grep sont ESSENTIELS. Montrer ps aux | grep, cat log | grep.',
  },

  // 18 ─ COMMANDES WHICH & MAN
  {
    position: 18,
    type: 'code',
    title: 'Commandes "which" et "man"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# which — Localise un exécutable dans le PATH

which bash                        # → /bin/bash
which python                      # → /usr/bin/python
which node                        # → /usr/local/bin/node
which git                         # → /usr/bin/git

# Vérifier si une commande est installée
which docker || echo "docker non installé"

# ────────────────────────────────────────────
# man — Manual Pages
# Affiche la documentation complète d'une commande

man ls                            # Manuel de ls
man 5 passwd                      # Section 5 (formats de fichiers)
man -k "copy file"                # Rechercher dans les manuels

# Navigation dans man :
# Flèches / PgUp / PgDn  — naviguer
# /motif                  — rechercher
# n                       — occurrence suivante
# q                       — quitter

# Sections du manuel man :
# NAME        — nom et description courte
# SYNOPSIS    — usage et options
# DESCRIPTION — explication détaillée
# EXAMPLES    — exemples d'utilisation
# SEE ALSO    — commandes connexes

# Alternative rapide
ls --help                         # Aide condensée (moins détaillé que man)`,
      note: '💡 man est votre meilleur ami sur Linux. Prenez l\'habitude de lire la doc !',
    },
    speaker_notes: 'Montrer comment naviguer dans man. Beaucoup d\'étudiants ne savent pas quitter avec q.',
  },

  // 19 ─ COMMANDES HTOP & WC
  {
    position: 19,
    type: 'code',
    title: 'Commandes "htop" et "wc"',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# htop — Moniteur de processus interactif
sudo apt install htop             # Installation si absent
htop                              # Lance le moniteur

# Navigation dans htop :
# Flèches Haut/Bas  — naviguer entre les processus
# F5                — vue arborescente
# F6                — trier (CPU, RAM...)
# F9                — tuer un processus
# q                 — quitter

# ────────────────────────────────────────────
# wc — Word Count
# Compte lignes, mots, caractères dans un fichier

wc fichier.txt                    # Lignes, mots, caractères
wc -l fichier.txt                 # Compte uniquement les lignes
wc -w fichier.txt                 # Compte uniquement les mots
wc -c fichier.txt                 # Compte uniquement les octets
wc -m fichier.txt                 # Compte les caractères (multioctets)

# Exemple
wc example.txt
# → 45  240  1500 example.txt
#   │   │    └── caractères
#   │   └── mots
#   └── lignes

# Combiner avec d'autres commandes
ls | wc -l                        # Compter le nombre de fichiers
cat log.txt | grep "ERROR" | wc -l  # Compter les erreurs`,
      note: '💡 wc -l est très utile pour compter des résultats de commandes via des pipes.',
    },
    speaker_notes: 'htop est plus intuitif que top. wc est très utile combiné avec grep.',
  },

  // 20 ─ NANO INTRODUCTION
  {
    position: 20,
    type: 'concept',
    title: 'Nano — L\'éditeur de texte du débutant',
    content: {
      body: 'Nano est l\'éditeur de texte le plus simple à utiliser en ligne de commande. Il est idéal pour débuter sur Linux. Contrairement à Vim, il n\'a pas de modes — vous tapez du texte directement.',
      points: [
        { icon: '✏️', title: 'Simple', desc: 'Pas de modes : tu ouvres, tu tapes, tu sauvegardes. C\'est tout.' },
        { icon: '📋', title: 'Raccourcis', desc: 'Affichés en bas de l\'écran. ^ = Ctrl. Ex: ^X = Ctrl+X pour quitter.' },
        { icon: '📝', title: 'Éditeur de texte brut', desc: 'Pour .sh, .py, .conf, .txt — pas un traitement de texte.' },
        { icon: '🔤', title: 'Alternatives', desc: 'Vim (puissant, complexe) et Emacs (extensible). Nano est le bon départ.' },
      ],
      sideCode: '# Ouvrir nano\nnano\n\n# Ouvrir ou créer un fichier\nnano fichier.txt\nnano /etc/hosts\n\n# Options utiles\nnano -m fichier.txt   # Activer la souris\nnano -i fichier.txt   # Indentation auto\nnano -A fichier.txt   # Retour intelligent\n\n# Tout à la fois\nnano -miA salut.txt',
      sideLanguage: 'bash',
    },
    speaker_notes: 'Faire ouvrir nano à tous les étudiants avant de continuer.',
  },

  // 21 ─ RACCOURCIS NANO
  {
    position: 21,
    type: 'code',
    title: 'Raccourcis clavier de Nano',
    content: {
      filename: 'nano — raccourcis',
      language: 'bash',
      code: `# Raccourcis clavier Nano
# ^ = Ctrl | M- = Alt

# ─── Navigation ───────────────────────────
# Flèches du clavier     — se déplacer
# Ctrl + A               — début de ligne
# Ctrl + E               — fin de ligne
# Ctrl + Y               — page précédente
# Ctrl + V               — page suivante

# ─── Édition ──────────────────────────────
# Ctrl + K               — couper la ligne (et copier dans presse-papier)
# Ctrl + U               — coller la ligne coupée
# Ctrl + C               — afficher la position du curseur (ligne:colonne)

# ─── Recherche ────────────────────────────
# Ctrl + W               — rechercher dans le fichier
# Entrée                 — occurrence suivante (même recherche)
# Ctrl + C               — annuler la recherche

# ─── Fichier ──────────────────────────────
# Ctrl + O               — enregistrer (WriteOut)
# Ctrl + X               — quitter Nano
#   → o puis Entrée      — enregistrer et quitter
#   → n                  — quitter sans enregistrer
#   → Ctrl + C           — annuler la sortie

# ─── Affichage ────────────────────────────
# Echap puis X           — masquer/afficher la barre d'aide`,
      note: '💡 Ctrl + G affiche l\'aide complète directement dans Nano.',
    },
    speaker_notes: 'Faire pratiquer : ouvrir un fichier, éditer, sauvegarder, quitter.',
  },

  // 22 ─ PARAMÈTRES NANO
  {
    position: 22,
    type: 'code',
    title: 'Paramètres de la commande Nano',
    content: {
      filename: 'terminal',
      language: 'bash',
      code: `# Ouvrir Nano avec un fichier
nano salut.txt                    # Ouvre ou crée salut.txt

# Si le fichier n'existe pas → Nano le crée à l'enregistrement

# ─── Paramètres utiles ────────────────────
nano -m fichier.txt               # Active l'utilisation de la souris
nano -i fichier.txt               # Indentation automatique
nano -A fichier.txt               # Retour intelligent au début de ligne
nano -miA fichier.txt             # Les trois à la fois (recommandé)

nano +15 fichier.txt              # Ouvre directement à la ligne 15
nano -v fichier.txt               # Mode lecture seule (view only)

# ─── Rendre les options permanentes ───────
# Éditez ~/.nanorc
nano ~/.nanorc

# Ajoutez dans ~/.nanorc :
# set mouse
# set autoindent
# set smarthome
# include /usr/share/nano/*.nanorc   # Coloration syntaxique

# ─── Exemple : éditer /etc/hosts ──────────
sudo nano -miA /etc/hosts`,
      note: '💡 Créez un ~/.nanorc pour personnaliser Nano et avoir les options par défaut.',
    },
    speaker_notes: 'Le fichier ~/.nanorc est très utile. Montrer la coloration syntaxique.',
  },

  // 23 ─ VIM INTRODUCTION
  {
    position: 23,
    type: 'concept',
    title: 'Vim — Éditeur de texte modal',
    content: {
      body: 'Vim (Vi IMproved) est un éditeur de texte très puissant, disponible sur toutes les distributions Linux. Contrairement à Nano, Vim est modal : les touches ont des actions différentes selon le mode actif.',
      points: [
        { icon: '🎯', title: 'Mode Normal', desc: 'Mode par défaut. Navigation et modification rapide du document.' },
        { icon: '✏️', title: 'Mode Insertion', desc: 'Appuyer sur "i" ou "Insert". Saisie de texte classique. Echap pour revenir.' },
        { icon: '🖥️', title: 'Mode Commande', desc: 'Appuyer sur ":". Permet d\'enregistrer (:w), quitter (:q), chercher (/).' },
        { icon: '🔷', title: 'Mode Visuel', desc: 'Appuyer sur "v". Sélectionner du texte. Personnage, Ligne ou Bloc.' },
      ],
      sideCode: '# Ouvrir Vim\nvim fichier.txt\n\n# Workflow basique dans Vim :\n# 1. vim fichier.txt    → s\'ouvre en mode Normal\n# 2. i                  → passe en mode Insertion\n# 3. Taper votre texte\n# 4. Echap              → retour en mode Normal\n# 5. :w                 → enregistrer\n# 6. :q                 → quitter\n# ou :wq               → enregistrer + quitter\n# ou :q!               → quitter sans enregistrer',
      sideLanguage: 'bash',
    },
    speaker_notes: 'Le concept de modes est LA difficulté de Vim. Prendre le temps de bien l\'expliquer.',
  },

  // 24 ─ COMMANDES VIM
  {
    position: 24,
    type: 'code',
    title: 'Les commandes de Vim',
    content: {
      filename: 'vim — commandes',
      language: 'bash',
      code: `# ─── Mode Normal (navigation) ────────────
h  j  k  l              # ←  ↓  ↑  →  (déplacement)
w                        # Mot suivant
b                        # Mot précédent
0                        # Début de ligne
$                        # Fin de ligne
gg                       # Première ligne du fichier
G                        # Dernière ligne du fichier
:15                      # Aller à la ligne 15

# ─── Mode Normal (édition) ────────────────
dd                       # Couper (supprimer) la ligne
yy                       # Copier la ligne en mémoire
p                        # Coller après le curseur
u                        # Annuler (undo)
Ctrl + r                 # Rétablir (redo)
x                        # Supprimer le caractère sous le curseur
4x                       # Supprimer 4 caractères
dw                       # Supprimer le mot
D                        # Supprimer jusqu'à la fin de ligne

# ─── Mode Commande (:) ────────────────────
:w                       # Enregistrer
:q                       # Quitter (si pas de modifications)
:wq  ou  :x             # Enregistrer et quitter
:q!                      # Quitter sans enregistrer
:mks                     # Créer un fichier Session.vim
:r fichier.txt           # Insérer le contenu d'un fichier

# ─── Mode Commande (recherche) ────────────
/motif                   # Rechercher "motif"
n                        # Occurrence suivante
N                        # Occurrence précédente
:%s/ancien/nouveau/g     # Remplacer partout dans le fichier`,
      note: '💡 :help dans Vim ouvre la documentation intégrée très complète.',
    },
    speaker_notes: 'Ne pas tout faire mémoriser. Se concentrer sur :wq, dd, yy, p, u.',
  },

  // 25 ─ MANIPULATION VIM
  {
    position: 25,
    type: 'code',
    title: 'Vim — Manipulation avancée',
    content: {
      filename: 'vim — avancé',
      language: 'bash',
      code: `# ─── Ouvrir plusieurs fichiers ──────────
vim fichier1.txt fichier2.txt
# :n             → fichier suivant
# :N (Shift+n)   → fichier précédent

# ─── Split — ouvrir 2 fichiers dans un terminal
vim fichier1.txt
:split fichier2.txt          # Divise l'écran horizontalement
# Ctrl + w + w               # Passer d'une fenêtre à l'autre

:vsplit fichier2.txt         # Divise verticalement

# ─── Fermeture ─────────────────────────────
:q                           # Quitte la fenêtre active
:close                       # Ferme la fenêtre active (vim reste ouvert)
:only                        # Ferme toutes sauf la fenêtre active
:qa                          # Quitte toutes les fenêtres

# ─── Mode Visuel (sélection) ───────────────
v                            # Mode visuel caractère
V                            # Mode visuel ligne
Ctrl + v                     # Mode visuel bloc (rectangle)
# Puis : y (copier) | d (supprimer) | > (indenter)

# ─── Macro (automatisation) ────────────────
qa                           # Enregistre une macro dans "a"
q                            # Arrête l'enregistrement
@a                           # Exécute la macro "a"
10@a                         # Exécute 10 fois`,
      note: '💡 Vim a son propre langage de script (VimScript) pour automatiser des tâches complexes.',
    },
    speaker_notes: 'Le split est très utile pour comparer deux fichiers. Montrer :vsplit.',
  },

  // 26 ─ EXERCICE
  {
    position: 26,
    type: 'exercise',
    title: 'Exercice — Commandes Linux',
    content: {
      level: 'Débutant',
      duration: '30 min',
      steps: [
        'Aller dans le répertoire /home/root/ avec la commande cd',
        'Cloner le repository fourni par le formateur et l\'envoyer sur Teams',
        'Installer les paquets "Pluma" et "figlet" avec sudo apt install, vérifier qu\'ils fonctionnent',
        'Lister le répertoire et vérifier si un dossier "bashrc" existe avec ls -la',
        'Naviguer vers ~/.bashrc et lister son contenu avec ls -la',
        'Afficher sur le terminal le contenu du répertoire bashrc avec cat ou less',
        'Afficher les fichiers cachés en une ligne de commande (me montrer avant de valider)',
        'Copier le répertoire cloné dans le dossier Bureau (cp -r)',
        'Ouvrir le fichier .bashrc des fichiers cachés avec Nano ou Vim',
        'Modifier le fichier .bashrc à votre guise, le copier dans le fichier caché',
        'Enregistrer, fermer le terminal, ouvrir un nouveau (Ctrl+Alt+T) et voir si la magie opère',
      ],
      tip: '💡 Pour les fichiers cachés : ls -la | grep "^\\." — ils commencent par un point.',
    },
    speaker_notes: 'Exercice pratique complet. Superviser chaque étudiant individuellement.',
  },

  // 27 ─ RÉCAPITULATIF
  {
    position: 27,
    type: 'resource',
    title: 'Récapitulatif des commandes Linux',
    content: {
      resources: [
        { type: 'Navigation', title: 'ls, cd, pwd', desc: 'Lister, changer de répertoire, afficher le chemin courant', url: '' },
        { type: 'Fichiers', title: 'cp, mv, rm, mkdir, touch', desc: 'Copier, déplacer, supprimer, créer dossiers et fichiers', url: '' },
        { type: 'Affichage', title: 'cat, echo, grep', desc: 'Afficher contenu, texte et recherche dans les fichiers', url: '' },
        { type: 'Système', title: 'sudo, ps, kill, htop', desc: 'Droits admin, gestion des processus, moniteur système', url: '' },
        { type: 'Archives', title: 'zip, unzip, tar', desc: 'Compression et extraction d\'archives', url: '' },
        { type: 'Utilitaires', title: 'man, which, wc, alias', desc: 'Manuel, localiser, compter, raccourcis personnalisés', url: '' },
        { type: 'Éditeurs', title: 'nano, vim', desc: 'nano (débutant) et vim (avancé) pour éditer des fichiers texte', url: '' },
        { type: 'Réseau', title: 'shutdown, reboot', desc: 'Arrêter et redémarrer la machine', url: '' },
      ],
    },
    speaker_notes: 'Tableau de référence. À partager avec les étudiants.',
  },
]

// ─── Insert slides ────────────────────────────────────────────────────────────
const slidesToInsert = slides.map(s => ({ ...s, course_id: COURSE_ID }))

const { error: slidesErr } = await supabase.from('slides').insert(slidesToInsert)

if (slidesErr) {
  console.error('❌ Slides error:', slidesErr.message)
  process.exit(1)
}

console.log(`✅ ${slides.length} slides créées pour le cours "Linux — Les Commandes"`)
console.log(`🔗 Cours ID : ${COURSE_ID}`)
console.log(`\n→ Accéder à : /admin/courses/${COURSE_ID}`)
