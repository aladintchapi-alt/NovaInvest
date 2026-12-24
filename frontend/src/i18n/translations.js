export const translations = {
  fr: {
    // Common
    'common.close': 'Fermer',
    'common.cancel': 'Annuler',
    'common.backHome': 'Retour à l’accueil',
    'common.home': 'Accueil',
    'common.days': '{count} jours',
    'common.daysShort': '{count}j',
    'common.day': 'Jour {current}/{total}',
    'common.perDay': '/ j',
    'common.perDayFull': '/ jour',
    'common.support': 'Support',
    'common.loading': 'Chargement...',
    'common.retry': 'Réessayer',
    'common.quit': 'Quitter',
    'common.demoBanner':
      'Mode démo hors-ligne actif (API injoignable) — Données simulées pour aperçu UI.',
    'common.themeToLight': 'Passer en mode clair',
    'common.themeToDark': 'Passer en mode sombre',
    'common.themeLight': 'Mode clair',
    'common.themeDark': 'Mode sombre',
    'common.switchLangLabel': 'Changer de langue',
    'common.switchingTo': 'Passage en {lang}',
    'common.orangeMoney': 'Orange Money',
    'common.mtnMomo': 'MTN MoMo',
    'common.mtnMomoFull': 'MTN Mobile Money',
    'common.documentTitle': '{siteName} — Placements Mobile Money & Rendements Quotidiens',
    'common.maintenanceTitle': 'Maintenance en cours',
    'common.maintenanceFallback':
      'Une intervention de maintenance est en cours. Les services seront rétablis prochainement.',
    'common.dismissAnnouncement': "Fermer l'annonce",
    'common.closeNotice': 'Fermer',
    'common.apiUnreachable': 'API backend injoignable',

    // Footer
    'footer.tagline':
      'Gestion de souscriptions et règlements Mobile Money (Orange Money & MTN MoMo).',
    'footer.terms': 'Conditions générales',
    'footer.privacy': 'Confidentialité',
    'footer.risk': 'Avertissement sur les risques',
    'footer.disclaimer':
      'Avertissement : tout placement comporte un risque de perte en capital. Les échéanciers et conditions sont régis par les termes contractuels du pack souscrit.',

    // Navigation (ClientLayout)
    'nav.mobileAria': 'Navigation mobile',
    'nav.clientAria': 'Navigation client',
    'nav.homeShort': 'Accueil',
    'nav.homeLong': 'Tableau de bord',
    'nav.packsShort': 'Packs',
    'nav.packsLong': 'Offres & Packs',
    'nav.tasksShort': 'Tâches',
    'nav.tasksLong': 'Mes validations',
    'nav.referralsShort': 'Réseau',
    'nav.referralsLong': 'Parrainage',
    'nav.withdrawalsShort': 'Retrait',
    'nav.withdrawalsLong': 'Retraits',
    'nav.admin': 'Administration',
    'nav.logout': 'Déconnexion',
    'nav.statusActive': 'Actif',
    'nav.statusNew': 'Nouveau',
    'nav.availableBalance': 'Solde disponible',
    'nav.activePacksCount': '{count} pack(s) actif(s)',

    // Landing Page
    'landing.navSimulator': 'Simulateur',
    'landing.navOffers': 'Offres',
    'landing.navHow': 'Comment ça marche',
    'landing.navSecurity': 'Sécurité',
    'landing.navAdmin': 'Console Admin',
    'landing.navDashboard': 'Mon espace',
    'landing.navLogin': 'Connexion',
    'landing.navRegisterShort': 'S’inscrire',
    'landing.navRegisterLong': 'Ouvrir un compte',
    'landing.heroBadge': 'Orange Money & MTN MoMo • Cameroun',
    'landing.heroTitleStart': 'Faites fructifier votre capital en toute ',
    'landing.heroTitleHighlight': 'simplicité.',
    'landing.heroSubtitle':
      'Choisissez un contrat clair sur 48 jours, validez vos tâches quotidiennes en un geste et suivez vos retraits Mobile Money en temps réel.',
    'landing.heroCtaAuthAdmin': 'Accéder à la console admin',
    'landing.heroCtaAuthClient': 'Accéder à mon espace',
    'landing.heroCtaRegister': 'Ouvrir un compte gratuit',
    'landing.heroCtaLogin': 'Se connecter',
    'landing.heroCtaSim': 'Simuler mes gains',
    'landing.chipMinTicket': 'Ticket minimum',
    'landing.chipCycle': 'Cycle fixe',
    'landing.chipWithdrawFrom': 'Retraits dès',
    'landing.simEyebrow': 'Simulateur interactif',
    'landing.simTitle': 'Estimez vos versements nets',
    'landing.simTotalLabel': 'Total reçu à l’échéance ({days} jours)',
    'landing.simInvested': 'Capital investi',
    'landing.simDaily': 'Gain journalier',
    'landing.simNet48': 'Gain net sur 48j',
    'landing.simRefBonus': 'Prime parrainage',
    'landing.simCta': 'Démarrer avec {pack}',
    'landing.offersBadge': 'Gamme de contrats',
    'landing.offersTitle': 'Six formules claires et transparentes',
    'landing.offersSubtitle':
      'Chaque offre affiche directement le capital engagé, le versement journalier et le montant total cumulé à la fin des 48 jours.',
    'landing.packContractDays': 'Contrat {days} jours',
    'landing.packSubscription': 'Souscription',
    'landing.packNetOverDays': '+{amount} de gain net sur {days} jours',
    'landing.packDaily': 'Gain journalier',
    'landing.packTotalMaturity': 'Total à l’échéance',
    'landing.packValidations': 'Validations',
    'landing.packValidationsValue': '{clicks} / jour (pause {hours}h)',
    'landing.packRefBonus': 'Prime parrainage',
    'landing.packChoose': 'Choisir {pack}',
    'landing.howBadge': 'Simple & rapide',
    'landing.howTitle': 'Comment ça fonctionne ?',
    'landing.howSubtitle':
      'Un parcours fluide conçu pour être pris en main en moins de deux minutes sur mobile.',
    'landing.step1Title': 'Activez votre pack',
    'landing.step1Text':
      'Sélectionnez une ou plusieurs formules et confirmez par Orange Money ou MTN MoMo. L’activation est immédiate dès confirmation.',
    'landing.step2Title': 'Collectez 6 tâches par jour',
    'landing.step2Text':
      'Ouvrez votre centre de validations toutes les 4 heures et cliquez pour créditer instantanément votre portefeuille.',
    'landing.step3Title': 'Retirez sur OM / MoMo',
    'landing.step3Text':
      'Dès {min}, transférez vos gains vers votre compte Orange Money ou MTN MoMo en toute simplicité.',
    'landing.sec1Title': 'Transactions sécurisées',
    'landing.sec1Desc':
      'Chaque crédit, bonus et retrait s’exécute dans une transaction base de données atomique et traçable.',
    'landing.sec2Title': 'Contrôle des bénéficiaires',
    'landing.sec2Desc':
      'Vérification du nom complet du titulaire Mobile Money et suivi transparent des preuves de paiement.',
    'landing.sec3Title': 'Support & transparence',
    'landing.sec3Desc':
      'Règles de retrait lisibles ({min} min., {max} demandes/jour) et équipe administrateur joignable.',
    'landing.finalTitle': 'Prêt à ouvrir votre espace {siteName} ?',
    'landing.finalSubtitle':
      'Inscription en 30 secondes avec votre numéro Orange Money ou MTN MoMo.',
    'landing.finalCtaAuth': 'Ouvrir mon espace',
    'landing.finalCtaGuest': 'Créer mon compte',

    // Login Page
    'login.badge': 'Espace sécurisé',
    'login.heroTitle': 'Votre portefeuille Mobile Money, clair et réactif.',
    'login.heroSubtitle':
      'Suivez vos contrats de 48 jours, validez vos 6 tâches quotidiennes et demandez vos retraits Orange Money ou MTN MoMo en quelques secondes.',
    'login.feat1Title': 'Sécurité des opérations',
    'login.feat1Desc': 'Transactions atomiques protégées par jeton JWT signé.',
    'login.feat2Title': 'Orange Money & MTN MoMo',
    'login.feat2Desc': 'Souscriptions et retraits rapides depuis votre mobile.',
    'login.feat3Title': 'Suivi en temps réel',
    'login.feat3Desc': 'Tableau de bord client clair et console de supervision dédiée.',
    'login.statTicket': 'Ticket minimum',
    'login.statCycle': 'Cycle fixe',
    'login.statPayouts': 'Règlements',
    'login.eyebrow': 'Accès sécurisé',
    'login.title': 'Connexion',
    'login.subtitle': 'Accédez à votre espace client ou à la console d’administration.',
    'login.identifierLabel': "Nom d'utilisateur ou téléphone",
    'login.identifierPlaceholder': '677112233 ou username',
    'login.passwordLabel': 'Mot de passe',
    'login.passwordPlaceholder': 'Votre mot de passe',
    'login.togglePasswordAria': 'Afficher ou masquer le mot de passe',
    'login.submit': 'Se connecter',
    'login.submitting': 'Vérification...',
    'login.noAccount': 'Pas encore de compte ?',
    'login.openAccount': 'Ouvrir un compte gratuit',
    'login.offlineHint':
      'Vérifiez que npm run dev tourne dans /backend (port 5000) ou ouvrez un aperçu UI :',
    'login.offlineHintRemote':
      'La connexion au serveur est momentanément ralentie ou interrompue. Cliquez sur Réessayer dans quelques instants.',
    'login.demoClient': 'Démo Client',
    'login.demoAdmin': 'Démo Admin',
    'login.footer': 'Connexion protégée par jeton JWT • {siteName}',
    'login.toastMissing': 'Veuillez renseigner vos identifiants.',
    'login.toastSuccess': 'Connexion confirmée, {username}',
    'login.toastOffline': 'Serveur API momentanément injoignable. Veuillez réessayer.',
    'login.toastInvalid': 'Identifiants invalides.',
    'login.toastDemo': 'Aperçu UI activé (Mode Démo {role})',

    // Register Page
    'register.badge': 'Gratuit',
    'register.heroTitle': 'Démarrez dès 3 000 FCFA sur 48 jours.',
    'register.heroSubtitle':
      'Ouvrez votre compte gratuitement et accédez à six contrats adaptés à votre budget, gérés entièrement par Mobile Money.',
    'register.feat1Title': 'Inscription en 30 secondes',
    'register.feat1Desc': 'Simple numéro Orange Money ou MTN MoMo (6XXXXXXXX).',
    'register.feat2Title': 'Retraits dès {min}',
    'register.feat2Desc': 'Jusqu’à {max} demande(s) par jour directement vers votre mobile.',
    'register.feat3Title': 'Primes de parrainage',
    'register.feat3Desc': 'Lien unique débloqué automatiquement dès votre premier pack.',
    'register.statPacksValue': '6 packs',
    'register.statPacksLabel': 'Au choix',
    'register.statMinLabel': 'Retrait min.',
    'register.statQuotaLabel': 'Quota',
    'register.eyebrow': 'Ouverture de compte',
    'register.title': 'Inscription',
    'register.subtitle': 'Créez votre compte en quelques secondes avec votre numéro Mobile Money.',
    'register.refApplied': 'Code parrain appliqué :',
    'register.usernameLabel': 'Nom d’utilisateur',
    'register.usernamePlaceholder': 'ex: samuel_cm',
    'register.phoneLabel': 'Téléphone (Orange / MTN)',
    'register.phoneHintValid': 'Valide (+237)',
    'register.phoneHintInvalid': '9 chiffres dès 6',
    'register.phoneError': 'Format attendu : 6XXXXXXXX ou +2376XXXXXXXX',
    'register.passwordLabel': 'Mot de passe',
    'register.passwordPlaceholder': 'Min. 4 car.',
    'register.showPasswordAria': 'Afficher le mot de passe',
    'register.confirmLabel': 'Confirmation',
    'register.confirmPlaceholder': 'Confirmer',
    'register.refLabel': 'Code de parrainage (facultatif)',
    'register.refPlaceholder': 'ex: NOVA12AB34',
    'register.submit': 'Créer mon compte',
    'register.submitting': 'Création en cours...',
    'register.alreadyRegistered': 'Déjà inscrit ?',
    'register.signIn': 'Se connecter',
    'register.legalPrefix': 'En ouvrant un compte, vous acceptez nos',
    'register.legalTerms': 'conditions générales',
    'register.legalAnd': 'et notre',
    'register.legalRisk': 'avertissement sur les risques',
    'register.toastUsername': 'Le nom d’utilisateur doit contenir au moins 3 caractères.',
    'register.usernameError': 'Caractères non pris en charge (3 à 60 caractères).',
    'register.toastUsernameChars':
      'Le nom d’utilisateur contient des caractères non pris en charge (3 à 60 caractères).',
    'register.toastPhone': 'Numéro invalide (ex: 677112233 ou +237 677 112 233).',
    'register.toastPassword': 'Le mot de passe doit contenir au moins 4 caractères.',
    'register.toastMismatch': 'Les mots de passe ne correspondent pas.',
    'register.toastSuccess': 'Compte créé pour {username}',
    'register.toastError': "Impossible de finaliser l'inscription.",

    // Legal Page
    'legal.eyebrow': 'Conformité • Mise à jour {date}',
    'legal.updated': 'Décembre 2026',
    'legal.termsTitle': 'Conditions générales d’utilisation',
    'legal.termsS1H': '1. Objet du service',
    'legal.termsS1B':
      '{siteName} met à disposition une interface de gestion de souscriptions à durée déterminée (48 jours par cycle contractuel) et de suivi des validations quotidiennes associées.',
    'legal.termsS2H': '2. Conditions d’accès',
    'legal.termsS2B':
      'L’inscription requiert un nom d’utilisateur unique et un numéro de téléphone mobile camerounais valide. Chaque utilisateur est responsable de la confidentialité de ses identifiants.',
    'legal.termsS3H': '3. Retraits et vérifications',
    'legal.termsS3B':
      'Les demandes de retrait sont soumises à un seuil minimum configurable ({min}) et à une limite de {max} demande(s) par jour calendaire. Le nom complet du titulaire du compte bénéficiaire doit correspondre au numéro Mobile Money fourni.',
    'legal.privacyTitle': 'Politique de confidentialité',
    'legal.privacyS1H': '1. Données collectées',
    'legal.privacyS1B':
      'Nous collectons uniquement les données nécessaires à l’exécution du service : nom d’utilisateur, numéro de téléphone, historique des souscriptions, validations de tâches et demandes de retrait.',
    'legal.privacyS2H': '2. Sécurité et conservation',
    'legal.privacyS2B':
      'Les mots de passe sont hachés de manière irréversible. Les communications API utilisent des jetons signés et les écritures financières sont journalisées sur base PostgreSQL.',
    'legal.riskTitle': 'Avertissement sur les risques',
    'legal.riskS1H': '1. Nature des engagements',
    'legal.riskS1B':
      'Tout engagement financier comporte un risque de perte en capital. Les montants journaliers et totaux affichés sur chaque contrat supposent le respect complet des validations quotidiennes sur la durée prévue.',
    'legal.riskS2H': '2. Prudence financière',
    'legal.riskS2B':
      'N’engagez jamais de fonds dont vous avez un besoin immédiat pour vos dépenses essentielles. Consultez les règles de retrait et les éventuels frais applicables avant toute souscription.',

    // Dashboard Page
    'dashboard.walletLabel': 'Portefeuille {siteName}',
    'dashboard.greeting': 'Bonjour',
    'dashboard.alreadyWithdrawn': 'Total déjà retiré :',
    'dashboard.subscribedPacksLabel': 'Vos packs actifs :',
    'dashboard.invest': 'Investir',
    'dashboard.withdraw': 'Retirer',
    'dashboard.todayEarnings': 'Gains du jour',
    'dashboard.todaySub': 'Validations enregistrées',
    'dashboard.totalEarned': 'Total cumulé',
    'dashboard.totalSub': 'Gains & parrainages',
    'dashboard.activeContracts': 'Contrats actifs',
    'dashboard.readyBadge': '{count} prêt(s)',
    'dashboard.readySub': 'Cliquez pour collecter vos gains',
    'dashboard.multiPackSub': 'Suivi multi-packs simultané',
    'dashboard.quickStartBadge': 'Démarrage rapide',
    'dashboard.quickStartTitle': 'Activez votre premier revenu quotidien en 3 étapes',
    'dashboard.quickStartDesc':
      'Simple, transparent et accessible dès 3 000 FCFA via Orange Money ou MTN MoMo.',
    'dashboard.quickStartCta': 'Choisir mon premier pack',
    'dashboard.step1Title': 'Choisissez un pack',
    'dashboard.step1Desc': 'Du Starter (3 000 F) au Diamond (30 000 F).',
    'dashboard.step2Title': 'Validez 6 tâches / jour',
    'dashboard.step2Desc': 'Un clic toutes les 4h pour créditer vos gains.',
    'dashboard.step3Title': 'Retirez dès {min}',
    'dashboard.step3Desc': 'Virement rapide vers Orange Money ou MTN MoMo.',
    'dashboard.ongoingTitle': 'Contrats en cours',
    'dashboard.openTasks': 'Ouvrir les tâches',
    'dashboard.emptyContractsTitle': 'Aucun contrat actif',
    'dashboard.emptyContractsDesc':
      'Souscrivez à un pack pour activer vos validations quotidiennes.',
    'dashboard.viewOffers': 'Consulter les offres',
    'dashboard.collectBtn': 'Collecter +{amount}',
    'dashboard.recharging': 'En recharge',
    'dashboard.todayClicks': 'Aujourd’hui : {done}/{total}',
    'dashboard.recentTitle': 'Mouvements récents',
    'dashboard.ledgerLabel': 'Journal compte',
    'dashboard.emptyTxTitle': 'Aucun mouvement',
    'dashboard.emptyTxDesc':
      'Vos souscriptions, validations quotidiennes et retraits apparaîtront ici.',
    'dashboard.loadError': 'Impossible de charger le tableau de bord.',
    'tx.DEPOSIT': 'Souscription pack',
    'tx.TASK_REWARD': 'Gain validation',
    'tx.REFERRAL_BONUS': 'Prime parrainage',
    'tx.WITHDRAWAL': 'Retrait Mobile Money',
    'tx.ADMIN_ADJUSTMENT': 'Ajustement compte',
    'status.SUCCESS': 'Validé',
    'status.PENDING': 'En attente',
    'status.FAILED': 'Échoué',
    'status.REJECTED': 'Rejeté',
    'status.APPROVED': 'Payé',

    // Packs Page (STRICT ZERO percent symbol!)
    'packs.badge': 'Contrats à terme • 48 jours',
    'packs.title': 'Offres & Packs d’investissement',
    'packs.subtitle':
      'Choisissez un ou plusieurs packs via Mobile Money. Vous pouvez prendre le même pack plusieurs fois pour augmenter vos gains.',
    'packs.gateway': 'Passerelle : {name}',
    'packs.refNoticeTitle': 'Parrainage :',
    'packs.refNoticeBody':
      'la prime (de 500 FCFA à 7 000 FCFA) est versée une seule fois au parrain lorsque le compte parrainé valide son tout premier pack.',
    'packs.activeBannerTitle': 'Vos packs actifs',
    'packs.activeBannerCta': 'Voir mes validations',
    'packs.badgeActive': 'Actif',
    'packs.badgeActiveCount': 'Actif ×{count}',
    'packs.badgeCompleted': 'Déjà souscrit',
    'packs.subscribeAgainBtn': 'Souscrire à nouveau ({pack})',
    'packs.capitalLabel': 'Capital engagé',
    'packs.netProfit': '+{amount} de gain net sur le cycle',
    'packs.dailyReward': 'Gain journalier',
    'packs.totalMaturity': 'Total à terme ({days}j)',
    'packs.validations': 'Validations',
    'packs.validationsValue': '{clicks} / jour (délai {hours}h)',
    'packs.refBonus': 'Prime parrainage',
    'packs.subscribeBtn': 'Souscrire à {pack}',
    'packs.modalBadge': 'Règlement Mobile Money',
    'packs.modalAmount': 'Montant à régler :',
    'packs.chooseOperator': 'Choisissez votre opérateur',
    'packs.payerPhone': 'Numéro payeur',
    'packs.contractSummary': 'Contrat de {days} jours • Gain journalier :',
    'packs.initiateBtn': 'Initier le paiement',
    'packs.initiating': 'Initialisation...',
    'packs.ussdTitle': 'En attente de confirmation USSD',
    'packs.ussdOM': 'Confirmez la requête sur votre téléphone (#150#).',
    'packs.ussdMTN': 'Confirmez la requête sur votre téléphone (*126#).',
    'packs.refPrefix': 'Réf :',
    'packs.sandboxTitle': 'Mode SANDBOX — Simulation webhook',
    'packs.simSuccess': 'Simuler succès',
    'packs.simFail': 'Simuler échec',
    'packs.activatedTitle': 'Contrat activé !',
    'packs.activatedDesc': 'Vos 6 validations quotidiennes sont immédiatement disponibles.',
    'packs.goTasks': 'Accéder à mes tâches',
    'packs.cancelledTitle': 'Paiement annulé',
    'packs.cancelledDesc': 'La transaction n’a pas abouti. Aucun contrat n’a été activé.',
    'packs.autoCheck': 'Vérification automatique toutes les 3 secondes',
    'packs.toastFallback': 'Catalogue hors ligne : affichage des offres de référence.',
    'packs.toastNeedBackend': 'Serveur backend requis pour initier un paiement Mobile Money.',
    'packs.toastConfirmed': 'Paiement confirmé. Votre contrat est actif.',
    'packs.toastFailed': 'Le paiement a échoué ou a été annulé.',
    'packs.toastInvalidPhone': 'Numéro Mobile Money invalide.',
    'packs.toastInitError': "Erreur lors de l'initiation du paiement.",
    'packs.toastSandboxOk': 'Paiement SANDBOX confirmé.',
    'packs.toastSandboxFail': 'Paiement SANDBOX annulé.',
    'packs.toastSimError': 'Échec de la simulation.',

    // Tasks Page
    'tasks.title': 'Centre de validations',
    'tasks.readyCount': '{count} prête(s)',
    'tasks.subtitle':
      '6 validations par période de 24h • Intervalle strict de 4h entre deux clics',
    'tasks.balanceLabel': 'Solde disponible',
    'tasks.filterAll': 'Tous',
    'tasks.filterReady': 'Prêts à collecter',
    'tasks.filterCooldown': 'En recharge',
    'tasks.filterCompleted': 'Terminés',
    'tasks.rules':
      'Chaque clic verse exactement un sixième du gain journalier de votre pack, avec un ajustement au centime près lors de la 6e validation du cycle.',
    'tasks.emptyNoPacksTitle': 'Aucun contrat actif',
    'tasks.emptyNoPacksDesc':
      'Souscrivez à une offre pour démarrer vos validations quotidiennes.',
    'tasks.emptyFilterTitle': 'Aucune tâche pour ce filtre',
    'tasks.emptyFilterDesc': 'Sélectionnez un autre filtre ci-dessus.',
    'tasks.viewOffers': 'Consulter les offres',
    'tasks.statusDone': 'Terminé',
    'tasks.statusReady': 'Prêt',
    'tasks.dailyValidations': 'Validations du jour',
    'tasks.cycleProgress': 'Cycle : {done}/{total} clics',
    'tasks.completedBanner': 'Cycle de {days} jours achevé',
    'tasks.collecting': 'Validation...',
    'tasks.collectBtn': 'Collecter +{amount}',
    'tasks.cooldownBtn': 'Disponible dans {time}',
    'tasks.toastLoadError': 'Impossible de charger vos tâches.',
    'tasks.toastCredited': '+{amount} crédités',
    'tasks.toastDemoCredited': '+[Démo] {amount} crédités',
    'tasks.toastClickError': 'Validation impossible.',

    // Referrals Page
    'referrals.badge': 'Primes d’introduction',
    'referrals.title': 'Programme de parrainage',
    'referrals.subtitle':
      'Recevez une prime unique dès qu’un compte parrainé s’inscrit avec votre lien et valide son tout premier pack.',
    'referrals.lockedTitle': 'Lien de parrainage verrouillé',
    'referrals.lockedDesc':
      'Votre lien unique se génère automatiquement dès la souscription et l’activation de votre premier pack d’investissement.',
    'referrals.viewOffers': 'Consulter les offres',
    'referrals.activeLink': 'Lien de parrainage actif',
    'referrals.yourCode': 'Votre code :',
    'referrals.copyBtn': 'Copier le lien',
    'referrals.whatsappBtn': 'Partager WhatsApp',
    'referrals.shareText': 'Rejoignez {siteName} avec mon lien de parrainage : {link}',
    'referrals.kpiRegistered': 'Comptes parrainés',
    'referrals.kpiPendingSub': '{count} en attente du 1er pack',
    'referrals.kpiValidated': 'Comptes validés',
    'referrals.kpiValidatedSub': 'Ayant activé leur 1er pack',
    'referrals.kpiCommissions': 'Commissions perçues',
    'referrals.kpiCommissionsSub': 'Prime unique par compte parrainé',
    'referrals.tableTitle': 'Comptes parrainés',
    'referrals.emptyTitle': 'Aucun compte parrainé enregistré',
    'referrals.emptyDesc':
      'Partagez votre lien une fois débloqué pour suivre vos comptes parrainés ici.',
    'referrals.colUser': 'Compte parrainé',
    'referrals.colDate': 'Date',
    'referrals.colStatus': 'Statut',
    'referrals.colBonus': 'Prime',
    'referrals.statusValidated': 'Validé',
    'referrals.statusRegistered': 'Inscrit',
    'referrals.scaleTitle': 'Barème des primes',
    'referrals.scaleSub': 'Souscription {amount}',
    'referrals.toastLoadError': 'Impossible de charger les données de parrainage.',
    'referrals.toastCopied': 'Lien de parrainage copié.',
    'referrals.toastCopyError': 'Copie impossible.',

    // Withdrawals Page
    'withdrawals.badge': 'Règlements Mobile Money',
    'withdrawals.title': 'Retraits',
    'withdrawals.subtitle':
      'Retirez vos gains directement vers votre compte Orange Money ou MTN MoMo en toute simplicité.',
    'withdrawals.kpiBalance': 'Solde retirable',
    'withdrawals.kpiMin': 'Seuil minimum',
    'withdrawals.kpiFees': 'Frais : {fee}',
    'withdrawals.kpiQuota': 'Quota journalier',
    'withdrawals.kpiRemaining': '{count} demande(s) restante(s) aujourd’hui',
    'withdrawals.formTitle': 'Nouvelle demande',
    'withdrawals.operatorLabel': 'Opérateur de réception',
    'withdrawals.amountLabel': 'Montant (FCFA)',
    'withdrawals.amountPlaceholder': 'Min. {min} FCFA',
    'withdrawals.feePreview': 'Frais ({fee}) :',
    'withdrawals.netPreview': 'Net reçu : {amount}',
    'withdrawals.phoneLabel': 'Numéro bénéficiaire',
    'withdrawals.nameLabel': 'Nom complet exact du titulaire',
    'withdrawals.namePlaceholder': 'ex: Jean Paul Kamga',
    'withdrawals.checkHint':
      'Vérifiez l’orthographe exacte du nom enregistré sur votre compte Mobile Money. Après soumission, vos informations sont vérifiées et votre paiement est versé sous 24h maximum si tout est conforme.',
    'withdrawals.submit': 'Soumettre la demande',
    'withdrawals.submitting': 'Transmission...',
    'withdrawals.historyTitle': 'Historique',
    'withdrawals.historyCount': '{count} demande(s)',
    'withdrawals.emptyTitle': 'Aucune demande de retrait',
    'withdrawals.emptyDesc': 'Vos demandes apparaîtront ici avec leur statut de traitement.',
    'withdrawals.pendingVerificationNote':
      'Vérification des informations en cours • Traitement sous 24h maximum',
    'withdrawals.submittedBannerTitle': 'Demande de retrait enregistrée',
    'withdrawals.submittedBannerDesc':
      'La vérification de vos informations est en cours. Votre retrait de {amount} sera traité et versé directement sur votre compte Mobile Money sous 24h maximum si toutes les informations sont exactes.',
    'withdrawals.rejectReason': 'Motif :',
    'withdrawals.refundedNote': '(solde recrédité)',
    'withdrawals.paidNote': 'Versé sur votre compte',
    'withdrawals.proofLink': 'Preuve de paiement',
    'withdrawals.toastLoadError': 'Impossible de charger les retraits.',
    'withdrawals.toastDemo': 'Démarrez le backend pour enregistrer une demande réelle.',
    'withdrawals.toastMin': 'Montant minimum : {min}.',
    'withdrawals.toastBalance': 'Solde insuffisant.',
    'withdrawals.toastQuota': 'Quota journalier atteint ({max} retraits max/jour).',
    'withdrawals.toastPhone': 'Numéro bénéficiaire invalide.',
    'withdrawals.toastName': 'Renseignez le nom complet exact du titulaire du compte.',
    'withdrawals.toastSuccess':
      'Demande enregistrée. Vérification en cours — versement sous 24h maximum si les informations sont conformes.',
    'withdrawals.toastError': 'Échec de la demande de retrait.',
    'withdrawals.kpiMaxWithdrawable': 'Plafond retirable',
    'withdrawals.capRuleActive': 'De {min} à 80 % du solde (dès {threshold})',
    'withdrawals.capRuleFree': 'Dès {min}, jusqu’à 100 % (< {threshold})',
    'withdrawals.capInfoActive':
      'Retrait minimum : {min} pour tous les comptes. Avec votre solde actuel, vous pouvez retirer entre {min} et {max} (80 % max afin de conserver 20 % sur le compte).',
    'withdrawals.capInfoFree':
      'Retrait minimum : {min} pour tous les comptes. En dessous de {threshold} de solde, vous pouvez retirer jusqu’à 100 % de votre solde. À partir de {threshold}, les retraits restent possibles dès {min} jusqu’à 80 % du solde.',
    'withdrawals.toastExceedsCap': 'Montant maximum retirable : {max} (80 % de votre solde).',
    'withdrawals.toastCannotEmpty48':
      'Vous ne pouvez pas vider complètement votre compte avant la fin de votre contrat de 48 jours.',
    'withdrawals.preset.HIGH_DEMAND_SATURATION':
      'En raison d’une forte vague de retraits, le système est momentanément saturé. Nos équipes régulent actuellement les opérations afin de rétablir un traitement rapide et sécurisé pour tous.',
    'withdrawals.preset.OPERATOR_MAINTENANCE':
      'Une maintenance technique est actuellement en cours chez nos partenaires Orange Money et MTN MoMo. Les demandes de retrait reprendront dès la stabilisation complète des passerelles.',
    'withdrawals.preset.SECURITY_AUDIT':
      'Par mesure de sécurité et de contrôle de conformité, les demandes de retrait sont temporairement suspendues afin de vérifier l’intégrité des opérations en cours.',
    'withdrawals.preset.LIQUIDITY_REBALANCING':
      'Nos équipes procèdent actuellement à un rééquilibrage des comptes de règlement Mobile Money pour assurer le paiement rapide de toutes vos demandes.',
    'withdrawals.pausedTitle': 'Service de retrait momentanément indisponible',
    'withdrawals.pausedReasonLabel': 'Motif de l’indisponibilité',
    'withdrawals.pausedCountdownLabel': 'Le service sera de nouveau disponible dans',
    'withdrawals.pausedReopenDate': 'Prévue le {date}',
    'withdrawals.pausedNoCountdown':
      'Le service est momentanément interrompu. Vous serez automatiquement notifié dès sa réouverture.',
    'withdrawals.pausedIndefinite':
      'Nos équipes travaillent activement au rétablissement du service. Vous serez automatiquement notifié dès sa réouverture.',
    'withdrawals.pausedFormDisabled':
      'L’envoi de nouvelles demandes est temporairement suspendu. Votre solde reste en sécurité et votre historique ci-contre demeure consultable.',
    'withdrawals.notifPausedTitle': 'Service de retrait suspendu',
    'withdrawals.notifPausedToast':
      'Information retraits : le service est momentanément indisponible. {reason}',
    'withdrawals.notifResumedTitle': 'Service de retrait de nouveau disponible',
    'withdrawals.notifResumedDesc':
      'Bonne nouvelle ! Vous pouvez à nouveau soumettre vos demandes de retrait Mobile Money.',
    'withdrawals.notifViewDetails': 'Voir les détails',
    'withdrawals.notifWithdrawNow': 'Faire un retrait',

    // Errors (non-technical, contextual, bilingual)
    'errors.LOGIN_USERNAME_NOT_FOUND':
      'Nom d’utilisateur introuvable. Vérifiez votre saisie ou essayez votre numéro de téléphone.',
    'errors.LOGIN_PHONE_NOT_FOUND':
      'Aucun compte n’est associé à ce numéro de téléphone. Vérifiez le numéro ou créez un compte.',
    'errors.LOGIN_PHONE_INVALID_OR_NOT_FOUND':
      'Ce numéro de téléphone semble incomplet ou n’est lié à aucun compte. Saisissez les 9 chiffres (ex. 677 11 22 33).',
    'errors.LOGIN_WRONG_PASSWORD':
      'Le mot de passe saisi est incorrect. Vérifiez votre saisie et réessayez.',
    'errors.INVALID_CREDENTIALS':
      'Identifiant ou mot de passe incorrect. Vérifiez vos informations et réessayez.',
    'errors.ACCOUNT_BLOCKED':
      'Votre compte est temporairement suspendu. Contactez le support pour obtenir de l’aide.',
    'errors.USERNAME_ALREADY_EXISTS':
      'Ce nom d’utilisateur est déjà pris. Choisissez-en un autre (ex. en ajoutant un chiffre).',
    'errors.PHONE_ALREADY_EXISTS':
      'Ce numéro de téléphone possède déjà un compte. Connectez-vous ou utilisez un autre numéro.',
    'errors.USER_ALREADY_EXISTS':
      'Un compte existe déjà avec ce nom d’utilisateur ou ce numéro de téléphone.',
    'errors.INVALID_REFERRAL_CODE':
      'Ce code de parrainage n’est pas reconnu. Vérifiez-le auprès de votre parrain ou laissez le champ vide.',
    'errors.REFERRAL_GEN_ERROR':
      'Impossible de finaliser la création du compte pour le moment. Réessayez dans quelques instants.',
    'errors.INVALID_PHONE':
      'Numéro de téléphone invalide. Utilisez un numéro mobile valide à 9 chiffres commençant par 6 (ex. 677 11 22 33).',
    'errors.UNAUTHORIZED': 'Votre session a expiré. Veuillez vous reconnecter pour continuer.',
    'errors.INVALID_TOKEN': 'Votre session a expiré. Veuillez vous reconnecter pour continuer.',
    'errors.SESSION_EXPIRED': 'Votre session a expiré. Veuillez vous reconnecter pour continuer.',
    'errors.FORBIDDEN': 'Vous n’avez pas l’autorisation d’effectuer cette action.',
    'errors.USER_NOT_FOUND': 'Ce compte est introuvable. Veuillez vous reconnecter.',
    'errors.NETWORK_OFFLINE':
      'Connexion au serveur impossible. Vérifiez votre accès Internet et réessayez.',
    'errors.REQUEST_TIMEOUT':
      'La connexion est trop lente et la demande a expiré. Veuillez réessayer.',
    'errors.MAINTENANCE_MODE':
      'La plateforme est actuellement en maintenance. Merci de réessayer dans quelques instants.',
    'errors.RATE_LIMIT_EXCEEDED':
      'Vous avez effectué trop de requêtes en peu de temps. Patientez quelques instants avant de réessayer.',
    'errors.RATE_LIMIT_AUTH':
      'Trop de tentatives de connexion. Patientez quelques minutes avant de réessayer.',
    'errors.RATE_LIMIT_CLICK':
      'Vous validez trop rapidement. Patientez quelques secondes avant de réessayer.',
    'errors.RATE_LIMIT_WITHDRAWAL':
      'Trop de demandes de retrait en peu de temps. Veuillez réessayer plus tard.',
    'errors.SERVER_ERROR':
      'Un incident technique temporaire est survenu. Merci de réessayer dans quelques instants.',
    'errors.INTERNAL_ERROR':
      'Un incident technique temporaire est survenu. Merci de réessayer dans quelques instants.',
    'errors.GENERIC': 'Une erreur est survenue. Veuillez réessayer.',
    'errors.VALIDATION_GENERIC':
      'Certaines informations saisies ne sont pas valides. Vérifiez les champs et réessayez.',
    'errors.PACK_NOT_FOUND':
      'Ce pack n’est plus disponible pour le moment. Actualisez la page pour voir les offres actives.',
    'errors.SUBSCRIPTION_NOT_FOUND':
      'Ce contrat est introuvable. Actualisez la page pour synchroniser vos packs.',
    'errors.SUBSCRIPTION_NOT_ACTIVE': 'Ce pack n’est plus actif et ne peut plus être validé.',
    'errors.MAX_CLICKS_REACHED': 'Toutes les tâches de ce pack ont déjà été complétées.',
    'errors.COOLDOWN_ACTIVE':
      'Temps de recharge en cours. Prochaine validation disponible dans {time}.',
    'errors.COOLDOWN_ACTIVE_SHORT':
      'Temps de recharge en cours. Patientez jusqu’à la fin du compte à rebours.',
    'errors.DAILY_LIMIT_REACHED':
      'Vous avez déjà effectué vos {count} validations sur 24h pour ce pack. Revenez dans {time}.',
    'errors.DAILY_LIMIT_REACHED_SHORT':
      'Limite quotidienne de validations atteinte pour ce pack. Réessayez plus tard.',
    'errors.PAYMENT_CONFIG_ERROR':
      'Le service de paiement Mobile Money est temporairement indisponible. Réessayez dans quelques instants.',
    'errors.UNSUPPORTED_AGGREGATOR':
      'Le service de paiement Mobile Money est temporairement indisponible. Réessayez dans quelques instants.',
    'errors.AMOUNT_MISMATCH':
      'Le montant reçu ne correspond pas au prix du pack. Contactez le support si vous avez été débité.',
    'errors.TRANSACTION_NOT_FOUND':
      'Opération de paiement introuvable. Actualisez la page ou recommencez la souscription.',
    'errors.INVALID_TRANSACTION_TYPE':
      'Opération de paiement introuvable. Actualisez la page ou recommencez la souscription.',
    'errors.INVALID_AMOUNT': 'Veuillez saisir un montant valide supérieur à 0 FCFA.',
    'errors.BELOW_MIN_WITHDRAWAL': 'Le montant minimum pour un retrait est de {min}.',
    'errors.BELOW_MIN_WITHDRAWAL_GENERIC':
      'Le montant saisi est inférieur au minimum autorisé pour un retrait.',
    'errors.INSUFFICIENT_BALANCE':
      'Votre solde disponible ({balance}) est insuffisant pour ce retrait.',
    'errors.INSUFFICIENT_BALANCE_GENERIC':
      'Votre solde disponible est insuffisant pour effectuer ce retrait.',
    'errors.DAILY_WITHDRAWAL_LIMIT':
      'Vous avez atteint votre limite quotidienne de {max} retrait(s). Réessayez demain.',
    'errors.DAILY_WITHDRAWAL_LIMIT_GENERIC':
      'Vous avez atteint votre limite quotidienne de retraits. Réessayez demain.',
    'errors.EXCEEDS_MAX_WITHDRAWABLE':
      'Vous pouvez retirer au maximum {max} (80 % de votre solde disponible de {balance}) afin de conserver 20 % sur votre compte.',
    'errors.EXCEEDS_MAX_WITHDRAWABLE_GENERIC':
      'Vous ne pouvez pas vider complètement votre compte avant la fin de votre contrat de 48 jours.',
    'errors.WITHDRAWALS_DISABLED':
      'Le service de retrait est momentanément indisponible. {reason}',
    'errors.WITHDRAWALS_DISABLED_GENERIC':
      'Le service de retrait est momentanément indisponible. Veuillez réessayer plus tard.',
    'errors.UPLOAD_ERROR':
      'Le fichier envoyé est trop volumineux ou son format n’est pas pris en charge (JPG, PNG, WebP).',
    'errors.LIMIT_FILE_SIZE':
      'Le fichier envoyé est trop volumineux ou son format n’est pas pris en charge (JPG, PNG, WebP).',
    'errors.NOT_FOUND': 'L’élément demandé est introuvable.',
    'errors.RECORD_NOT_FOUND': 'L’élément demandé est introuvable.',
    'errors.UNIQUE_CONSTRAINT': 'Ces informations sont déjà enregistrées dans le système.',
    'errors.field.identifierRequired':
      'Veuillez saisir votre nom d’utilisateur ou votre numéro de téléphone.',
    'errors.field.passwordRequired': 'Veuillez saisir votre mot de passe.',
    'errors.field.passwordMin': 'Le mot de passe doit contenir au moins 4 caractères.',
    'errors.field.passwordMax': 'Le mot de passe est trop long.',
    'errors.field.passwordMismatch': 'Les deux mots de passe ne correspondent pas.',
    'errors.field.usernameMin': 'Le nom d’utilisateur doit contenir au moins 3 caractères.',
    'errors.field.usernameMax': 'Le nom d’utilisateur ne doit pas dépasser 60 caractères.',
    'errors.field.usernameChars':
      'Certains caractères du nom d’utilisateur ne sont pas autorisés (lettres, chiffres, espaces, . _ - @ + acceptés).',
    'errors.field.phoneInvalid':
      'Numéro invalide. Saisissez 9 chiffres commençant par 6 (ex. 677 11 22 33).',
    'errors.field.operatorInvalid':
      'Choisissez un opérateur valide (Orange Money ou MTN MoMo).',
    'errors.field.recipientNameRequired':
      'Renseignez le nom complet exact du titulaire du compte Mobile Money.',
    'errors.field.recipientNameMax':
      'Le nom du titulaire est trop long (100 caractères max).',
  },
  en: {
    // Common
    'common.close': 'Close',
    'common.cancel': 'Cancel',
    'common.backHome': 'Back to home',
    'common.home': 'Home',
    'common.days': '{count} days',
    'common.daysShort': '{count}d',
    'common.day': 'Day {current}/{total}',
    'common.perDay': '/ d',
    'common.perDayFull': '/ day',
    'common.support': 'Support',
    'common.loading': 'Loading...',
    'common.retry': 'Retry',
    'common.quit': 'Exit',
    'common.demoBanner':
      'Offline demo mode active (API unreachable) — Simulated data for UI preview.',
    'common.themeToLight': 'Switch to light mode',
    'common.themeToDark': 'Switch to dark mode',
    'common.themeLight': 'Light mode',
    'common.themeDark': 'Dark mode',
    'common.switchLangLabel': 'Switch language',
    'common.switchingTo': 'Switching to {lang}',
    'common.orangeMoney': 'Orange Money',
    'common.mtnMomo': 'MTN MoMo',
    'common.mtnMomoFull': 'MTN Mobile Money',
    'common.documentTitle': '{siteName} — Mobile Money Plans & Daily Returns',
    'common.maintenanceTitle': 'Maintenance in progress',
    'common.maintenanceFallback':
      'Scheduled maintenance is currently underway. Services will resume shortly.',
    'common.dismissAnnouncement': 'Dismiss announcement',
    'common.closeNotice': 'Close',
    'common.apiUnreachable': 'Backend API unreachable',

    // Footer
    'footer.tagline':
      'Subscription management and Mobile Money payouts (Orange Money & MTN MoMo).',
    'footer.terms': 'Terms of service',
    'footer.privacy': 'Privacy policy',
    'footer.risk': 'Risk disclosure',
    'footer.disclaimer':
      'Disclaimer: every investment carries a risk of capital loss. Schedules and conditions are governed by the terms of the subscribed plan.',

    // Navigation (ClientLayout)
    'nav.mobileAria': 'Mobile navigation',
    'nav.clientAria': 'Client navigation',
    'nav.homeShort': 'Home',
    'nav.homeLong': 'Dashboard',
    'nav.packsShort': 'Plans',
    'nav.packsLong': 'Offers & Plans',
    'nav.tasksShort': 'Tasks',
    'nav.tasksLong': 'Daily tasks',
    'nav.referralsShort': 'Network',
    'nav.referralsLong': 'Referrals',
    'nav.withdrawalsShort': 'Withdraw',
    'nav.withdrawalsLong': 'Withdrawals',
    'nav.admin': 'Admin console',
    'nav.logout': 'Sign out',
    'nav.statusActive': 'Active',
    'nav.statusNew': 'New',
    'nav.availableBalance': 'Available balance',
    'nav.activePacksCount': '{count} active plan(s)',

    // Landing Page
    'landing.navSimulator': 'Simulator',
    'landing.navOffers': 'Plans',
    'landing.navHow': 'How it works',
    'landing.navSecurity': 'Security',
    'landing.navAdmin': 'Admin Console',
    'landing.navDashboard': 'My space',
    'landing.navLogin': 'Sign in',
    'landing.navRegisterShort': 'Sign up',
    'landing.navRegisterLong': 'Open account',
    'landing.heroBadge': 'Orange Money & MTN MoMo • Cameroon',
    'landing.heroTitleStart': 'Grow your capital with complete ',
    'landing.heroTitleHighlight': 'simplicity.',
    'landing.heroSubtitle':
      'Choose a clear 48-day plan, complete your daily tasks in one tap, and track your Mobile Money withdrawals in real time.',
    'landing.heroCtaAuthAdmin': 'Open admin console',
    'landing.heroCtaAuthClient': 'Go to my dashboard',
    'landing.heroCtaRegister': 'Open a free account',
    'landing.heroCtaLogin': 'Sign in',
    'landing.heroCtaSim': 'Simulate returns',
    'landing.chipMinTicket': 'Minimum ticket',
    'landing.chipCycle': 'Fixed cycle',
    'landing.chipWithdrawFrom': 'Withdrawals from',
    'landing.simEyebrow': 'Interactive simulator',
    'landing.simTitle': 'Estimate your net payouts',
    'landing.simTotalLabel': 'Total received at maturity ({days} days)',
    'landing.simInvested': 'Invested capital',
    'landing.simDaily': 'Daily reward',
    'landing.simNet48': 'Net gain over 48d',
    'landing.simRefBonus': 'Referral bonus',
    'landing.simCta': 'Start with {pack}',
    'landing.offersBadge': 'Contract lineup',
    'landing.offersTitle': 'Six clear and transparent plans',
    'landing.offersSubtitle':
      'Each plan directly displays the committed capital, daily payout, and total cumulative amount at the end of 48 days.',
    'landing.packContractDays': '{days}-day contract',
    'landing.packSubscription': 'Subscription',
    'landing.packNetOverDays': '+{amount} net gain over {days} days',
    'landing.packDaily': 'Daily reward',
    'landing.packTotalMaturity': 'Total at maturity',
    'landing.packValidations': 'Validations',
    'landing.packValidationsValue': '{clicks} / day ({hours}h pause)',
    'landing.packRefBonus': 'Referral bonus',
    'landing.packChoose': 'Choose {pack}',
    'landing.howBadge': 'Simple & fast',
    'landing.howTitle': 'How does it work?',
    'landing.howSubtitle':
      'A streamlined experience designed to be picked up in under two minutes on mobile.',
    'landing.step1Title': 'Activate your plan',
    'landing.step1Text':
      'Select one or more plans and confirm with Orange Money or MTN MoMo. Activation is immediate once confirmed.',
    'landing.step2Title': 'Collect 6 tasks per day',
    'landing.step2Text':
      'Open your tasks center every 4 hours and tap to credit your wallet instantly.',
    'landing.step3Title': 'Withdraw via OM / MoMo',
    'landing.step3Text':
      'Starting at {min}, transfer your earnings straight to your Orange Money or MTN MoMo account effortlessly.',
    'landing.sec1Title': 'Secure transactions',
    'landing.sec1Desc':
      'Every credit, bonus, and withdrawal runs inside an atomic, auditable database transaction.',
    'landing.sec2Title': 'Beneficiary verification',
    'landing.sec2Desc':
      'Full Mobile Money account name verification and transparent tracking of payout proofs.',
    'landing.sec3Title': 'Support & transparency',
    'landing.sec3Desc':
      'Clear withdrawal rules ({min} min., {max} requests/day) and a reachable admin team.',
    'landing.finalTitle': 'Ready to open your {siteName} space?',
    'landing.finalSubtitle':
      'Sign up in 30 seconds with your Orange Money or MTN MoMo number.',
    'landing.finalCtaAuth': 'Open my space',
    'landing.finalCtaGuest': 'Create my account',

    // Login Page
    'login.badge': 'Secure access',
    'login.heroTitle': 'Your Mobile Money portfolio, clear and responsive.',
    'login.heroSubtitle':
      'Track your 48-day contracts, complete your 6 daily tasks, and request Orange Money or MTN MoMo withdrawals in seconds.',
    'login.feat1Title': 'Protected operations',
    'login.feat1Desc': 'Atomic transactions secured by signed JWT tokens.',
    'login.feat2Title': 'Orange Money & MTN MoMo',
    'login.feat2Desc': 'Fast subscriptions and payouts right from your phone.',
    'login.feat3Title': 'Real-time tracking',
    'login.feat3Desc': 'Clean client dashboard and dedicated supervision console.',
    'login.statTicket': 'Min. ticket',
    'login.statCycle': 'Fixed cycle',
    'login.statPayouts': 'Payouts',
    'login.eyebrow': 'Secure access',
    'login.title': 'Sign in',
    'login.subtitle': 'Access your client dashboard or the administration console.',
    'login.identifierLabel': 'Username or phone number',
    'login.identifierPlaceholder': '677112233 or username',
    'login.passwordLabel': 'Password',
    'login.passwordPlaceholder': 'Your password',
    'login.togglePasswordAria': 'Show or hide password',
    'login.submit': 'Sign in',
    'login.submitting': 'Verifying...',
    'login.noAccount': "Don't have an account yet?",
    'login.openAccount': 'Open a free account',
    'login.offlineHint':
      'Make sure npm run dev is running inside /backend (port 5000) or open a UI preview:',
    'login.offlineHintRemote':
      'Connection to the server is temporarily slow or interrupted. Please click Retry in a few moments.',
    'login.demoClient': 'Client Demo',
    'login.demoAdmin': 'Admin Demo',
    'login.footer': 'JWT-protected login • {siteName}',
    'login.toastMissing': 'Please enter your credentials.',
    'login.toastSuccess': 'Signed in as {username}',
    'login.toastOffline': 'API server temporarily unreachable. Please try again.',
    'login.toastInvalid': 'Invalid credentials.',
    'login.toastDemo': 'UI preview enabled (Demo Mode {role})',

    // Register Page
    'register.badge': 'Free',
    'register.heroTitle': 'Start from 3,000 FCFA over 48 days.',
    'register.heroSubtitle':
      'Open your account for free and access six plans tailored to your budget, fully powered by Mobile Money.',
    'register.feat1Title': 'Sign up in 30 seconds',
    'register.feat1Desc': 'Just use your Orange Money or MTN MoMo number (6XXXXXXXX).',
    'register.feat2Title': 'Withdrawals from {min}',
    'register.feat2Desc': 'Up to {max} request(s) per day directly to your mobile wallet.',
    'register.feat3Title': 'Referral bonuses',
    'register.feat3Desc': 'Your unique link unlocks automatically with your first plan.',
    'register.statPacksValue': '6 plans',
    'register.statPacksLabel': 'Available',
    'register.statMinLabel': 'Min. withdraw',
    'register.statQuotaLabel': 'Quota',
    'register.eyebrow': 'Create account',
    'register.title': 'Sign up',
    'register.subtitle': 'Create your account in seconds with your Mobile Money number.',
    'register.refApplied': 'Referral code applied:',
    'register.usernameLabel': 'Username',
    'register.usernamePlaceholder': 'e.g. samuel_cm',
    'register.phoneLabel': 'Phone (Orange / MTN)',
    'register.phoneHintValid': 'Valid (+237)',
    'register.phoneHintInvalid': '9 digits from 6',
    'register.phoneError': 'Expected format: 6XXXXXXXX or +2376XXXXXXXX',
    'register.passwordLabel': 'Password',
    'register.passwordPlaceholder': 'Min. 4 chars',
    'register.showPasswordAria': 'Show password',
    'register.confirmLabel': 'Confirm',
    'register.confirmPlaceholder': 'Confirm',
    'register.refLabel': 'Referral code (optional)',
    'register.refPlaceholder': 'e.g. NOVA12AB34',
    'register.submit': 'Create my account',
    'register.submitting': 'Creating account...',
    'register.alreadyRegistered': 'Already have an account?',
    'register.signIn': 'Sign in',
    'register.legalPrefix': 'By opening an account, you accept our',
    'register.legalTerms': 'terms of service',
    'register.legalAnd': 'and our',
    'register.legalRisk': 'risk disclosure',
    'register.toastUsername': 'Username must be at least 3 characters long.',
    'register.usernameError': 'Unsupported characters (3 to 60 characters).',
    'register.toastUsernameChars':
      'Username contains unsupported characters (3 to 60 characters).',
    'register.toastPhone': 'Invalid phone number (e.g. 677112233 or +237 677 112 233).',
    'register.toastPassword': 'Password must be at least 4 characters long.',
    'register.toastMismatch': 'Passwords do not match.',
    'register.toastSuccess': 'Account created for {username}',
    'register.toastError': 'Unable to complete registration.',

    // Legal Page
    'legal.eyebrow': 'Compliance • Updated {date}',
    'legal.updated': 'December 2026',
    'legal.termsTitle': 'Terms of Service',
    'legal.termsS1H': '1. Purpose of the service',
    'legal.termsS1B':
      '{siteName} provides a management interface for fixed-term subscriptions (48 days per contract cycle) and tracking of associated daily validations.',
    'legal.termsS2H': '2. Access conditions',
    'legal.termsS2B':
      'Registration requires a unique username and a valid Cameroonian mobile phone number. Each user is responsible for keeping their credentials confidential.',
    'legal.termsS3H': '3. Withdrawals and checks',
    'legal.termsS3B':
      'Withdrawal requests are subject to a configurable minimum threshold ({min}) and a limit of {max} request(s) per calendar day. The full name of the beneficiary account holder must match the provided Mobile Money number.',
    'legal.privacyTitle': 'Privacy Policy',
    'legal.privacyS1H': '1. Data collected',
    'legal.privacyS1B':
      'We only collect the data needed to run the service: username, phone number, subscription history, task validations, and withdrawal requests.',
    'legal.privacyS2H': '2. Security and retention',
    'legal.privacyS2B':
      'Passwords are irreversibly hashed. API communications use signed tokens and financial entries are logged in PostgreSQL.',
    'legal.riskTitle': 'Risk Disclosure',
    'legal.riskS1H': '1. Nature of commitments',
    'legal.riskS1B':
      'Every financial commitment carries a risk of capital loss. Daily and total amounts shown on each contract assume full completion of daily validations over the expected period.',
    'legal.riskS2H': '2. Financial prudence',
    'legal.riskS2B':
      'Never commit funds needed immediately for essential expenses. Review withdrawal rules and any applicable fees before subscribing.',

    // Dashboard Page
    'dashboard.walletLabel': '{siteName} Wallet',
    'dashboard.greeting': 'Hello',
    'dashboard.alreadyWithdrawn': 'Total withdrawn:',
    'dashboard.subscribedPacksLabel': 'Your active plans:',
    'dashboard.invest': 'Invest',
    'dashboard.withdraw': 'Withdraw',
    'dashboard.todayEarnings': "Today's earnings",
    'dashboard.todaySub': 'Recorded validations',
    'dashboard.totalEarned': 'Total earned',
    'dashboard.totalSub': 'Earnings & referrals',
    'dashboard.activeContracts': 'Active contracts',
    'dashboard.readyBadge': '{count} ready',
    'dashboard.readySub': 'Tap to collect your rewards',
    'dashboard.multiPackSub': 'Multi-plan live tracking',
    'dashboard.quickStartBadge': 'Quick start',
    'dashboard.quickStartTitle': 'Activate your first daily income in 3 steps',
    'dashboard.quickStartDesc':
      'Simple, transparent, and accessible from 3,000 FCFA via Orange Money or MTN MoMo.',
    'dashboard.quickStartCta': 'Pick my first plan',
    'dashboard.step1Title': 'Pick a plan',
    'dashboard.step1Desc': 'From Starter (3,000 F) to Diamond (30,000 F).',
    'dashboard.step2Title': 'Validate 6 tasks / day',
    'dashboard.step2Desc': 'One tap every 4h to credit your rewards.',
    'dashboard.step3Title': 'Withdraw from {min}',
    'dashboard.step3Desc': 'Fast payout to Orange Money or MTN MoMo.',
    'dashboard.ongoingTitle': 'Active contracts',
    'dashboard.openTasks': 'Open tasks',
    'dashboard.emptyContractsTitle': 'No active contract',
    'dashboard.emptyContractsDesc':
      'Subscribe to a plan to activate your daily validations.',
    'dashboard.viewOffers': 'Browse plans',
    'dashboard.collectBtn': 'Collect +{amount}',
    'dashboard.recharging': 'Recharging',
    'dashboard.todayClicks': 'Today: {done}/{total}',
    'dashboard.recentTitle': 'Recent activity',
    'dashboard.ledgerLabel': 'Account ledger',
    'dashboard.emptyTxTitle': 'No activity yet',
    'dashboard.emptyTxDesc':
      'Your subscriptions, daily validations, and withdrawals will appear here.',
    'dashboard.loadError': 'Unable to load dashboard.',
    'tx.DEPOSIT': 'Plan subscription',
    'tx.TASK_REWARD': 'Task reward',
    'tx.REFERRAL_BONUS': 'Referral bonus',
    'tx.WITHDRAWAL': 'Mobile Money withdrawal',
    'tx.ADMIN_ADJUSTMENT': 'Account adjustment',
    'status.SUCCESS': 'Confirmed',
    'status.PENDING': 'Pending',
    'status.FAILED': 'Failed',
    'status.REJECTED': 'Rejected',
    'status.APPROVED': 'Paid',

    // Packs Page (STRICT ZERO percent symbol!)
    'packs.badge': 'Fixed-term contracts • 48 days',
    'packs.title': 'Investment Plans & Offers',
    'packs.subtitle':
      'Pick one or more plans with Mobile Money. You can also purchase the same plan multiple times to increase your earnings.',
    'packs.gateway': 'Gateway: {name}',
    'packs.refNoticeTitle': 'Referrals:',
    'packs.refNoticeBody':
      'the bonus (500 FCFA to 7,000 FCFA) is paid once to the sponsor when the referred account activates their very first plan.',
    'packs.activeBannerTitle': 'Your active plans',
    'packs.activeBannerCta': 'View my tasks',
    'packs.badgeActive': 'Active',
    'packs.badgeActiveCount': 'Active ×{count}',
    'packs.badgeCompleted': 'Previously active',
    'packs.subscribeAgainBtn': 'Subscribe again ({pack})',
    'packs.capitalLabel': 'Committed capital',
    'packs.netProfit': '+{amount} net gain over the cycle',
    'packs.dailyReward': 'Daily reward',
    'packs.totalMaturity': 'Total at maturity ({days}d)',
    'packs.validations': 'Validations',
    'packs.validationsValue': '{clicks} / day ({hours}h interval)',
    'packs.refBonus': 'Referral bonus',
    'packs.subscribeBtn': 'Subscribe to {pack}',
    'packs.modalBadge': 'Mobile Money Payment',
    'packs.modalAmount': 'Amount due:',
    'packs.chooseOperator': 'Choose your operator',
    'packs.payerPhone': 'Payer phone number',
    'packs.contractSummary': '{days}-day contract • Daily reward:',
    'packs.initiateBtn': 'Initiate payment',
    'packs.initiating': 'Initializing...',
    'packs.ussdTitle': 'Waiting for USSD confirmation',
    'packs.ussdOM': 'Confirm the prompt on your phone (#150#).',
    'packs.ussdMTN': 'Confirm the prompt on your phone (*126#).',
    'packs.refPrefix': 'Ref:',
    'packs.sandboxTitle': 'SANDBOX Mode — Webhook simulation',
    'packs.simSuccess': 'Simulate success',
    'packs.simFail': 'Simulate failure',
    'packs.activatedTitle': 'Contract activated!',
    'packs.activatedDesc': 'Your 6 daily validations are immediately available.',
    'packs.goTasks': 'Go to my tasks',
    'packs.cancelledTitle': 'Payment cancelled',
    'packs.cancelledDesc': 'The transaction did not complete. No contract was activated.',
    'packs.autoCheck': 'Automatic check every 3 seconds',
    'packs.toastFallback': 'Offline catalog: displaying reference plans.',
    'packs.toastNeedBackend': 'Backend server required to initiate a Mobile Money payment.',
    'packs.toastConfirmed': 'Payment confirmed. Your contract is active.',
    'packs.toastFailed': 'Payment failed or was cancelled.',
    'packs.toastInvalidPhone': 'Invalid Mobile Money phone number.',
    'packs.toastInitError': 'Error while initiating payment.',
    'packs.toastSandboxOk': 'SANDBOX payment confirmed.',
    'packs.toastSandboxFail': 'SANDBOX payment cancelled.',
    'packs.toastSimError': 'Simulation failed.',

    // Tasks Page
    'tasks.title': 'Tasks Center',
    'tasks.readyCount': '{count} ready',
    'tasks.subtitle': '6 validations per 24h cycle • Strict 4h cooldown between clicks',
    'tasks.balanceLabel': 'Available balance',
    'tasks.filterAll': 'All',
    'tasks.filterReady': 'Ready to collect',
    'tasks.filterCooldown': 'Recharging',
    'tasks.filterCompleted': 'Completed',
    'tasks.rules':
      'Each click credits exactly one-sixth of your plan’s daily reward, with an exact cent adjustment on the 6th click of the cycle.',
    'tasks.emptyNoPacksTitle': 'No active contract',
    'tasks.emptyNoPacksDesc': 'Subscribe to a plan to start your daily validations.',
    'tasks.emptyFilterTitle': 'No tasks match this filter',
    'tasks.emptyFilterDesc': 'Select another filter above.',
    'tasks.viewOffers': 'Browse plans',
    'tasks.statusDone': 'Completed',
    'tasks.statusReady': 'Ready',
    'tasks.dailyValidations': 'Daily validations',
    'tasks.cycleProgress': 'Cycle: {done}/{total} clicks',
    'tasks.completedBanner': '{days}-day cycle completed',
    'tasks.collecting': 'Validating...',
    'tasks.collectBtn': 'Collect +{amount}',
    'tasks.cooldownBtn': 'Available in {time}',
    'tasks.toastLoadError': 'Unable to load your tasks.',
    'tasks.toastCredited': '+{amount} credited',
    'tasks.toastDemoCredited': '+[Demo] {amount} credited',
    'tasks.toastClickError': 'Unable to validate task.',

    // Referrals Page
    'referrals.badge': 'Referral bonuses',
    'referrals.title': 'Referral Program',
    'referrals.subtitle':
      'Earn a one-time bonus when a referred account signs up with your link and activates their very first plan.',
    'referrals.lockedTitle': 'Referral link locked',
    'referrals.lockedDesc':
      'Your unique link unlocks automatically once your first investment plan is subscribed and activated.',
    'referrals.viewOffers': 'Browse plans',
    'referrals.activeLink': 'Active referral link',
    'referrals.yourCode': 'Your code:',
    'referrals.copyBtn': 'Copy link',
    'referrals.whatsappBtn': 'Share on WhatsApp',
    'referrals.shareText': 'Join {siteName} using my referral link: {link}',
    'referrals.kpiRegistered': 'Referred accounts',
    'referrals.kpiPendingSub': '{count} awaiting first plan',
    'referrals.kpiValidated': 'Validated accounts',
    'referrals.kpiValidatedSub': 'Activated their first plan',
    'referrals.kpiCommissions': 'Total commissions',
    'referrals.kpiCommissionsSub': 'One-time bonus per referred account',
    'referrals.tableTitle': 'Referred accounts',
    'referrals.emptyTitle': 'No referred accounts yet',
    'referrals.emptyDesc': 'Share your link once unlocked to track your referred accounts here.',
    'referrals.colUser': 'Referred account',
    'referrals.colDate': 'Date',
    'referrals.colStatus': 'Status',
    'referrals.colBonus': 'Bonus',
    'referrals.statusValidated': 'Validated',
    'referrals.statusRegistered': 'Signed up',
    'referrals.scaleTitle': 'Bonus schedule',
    'referrals.scaleSub': 'Subscription {amount}',
    'referrals.toastLoadError': 'Unable to load referral data.',
    'referrals.toastCopied': 'Referral link copied.',
    'referrals.toastCopyError': 'Copy failed.',

    // Withdrawals Page
    'withdrawals.badge': 'Mobile Money Payouts',
    'withdrawals.title': 'Withdrawals',
    'withdrawals.subtitle':
      'Withdraw your earnings directly to your Orange Money or MTN MoMo account effortlessly.',
    'withdrawals.kpiBalance': 'Withdrawable balance',
    'withdrawals.kpiMin': 'Minimum amount',
    'withdrawals.kpiFees': 'Fees: {fee}',
    'withdrawals.kpiQuota': 'Daily quota',
    'withdrawals.kpiRemaining': '{count} request(s) remaining today',
    'withdrawals.formTitle': 'New request',
    'withdrawals.operatorLabel': 'Receiving operator',
    'withdrawals.amountLabel': 'Amount (FCFA)',
    'withdrawals.amountPlaceholder': 'Min. {min} FCFA',
    'withdrawals.feePreview': 'Fees ({fee}):',
    'withdrawals.netPreview': 'Net received: {amount}',
    'withdrawals.phoneLabel': 'Beneficiary number',
    'withdrawals.nameLabel': 'Exact account holder name',
    'withdrawals.namePlaceholder': 'e.g. Jean Paul Kamga',
    'withdrawals.checkHint':
      'Double-check the exact spelling of the name registered on your Mobile Money account. Once submitted, your details are verified and your payout is sent within 24h maximum if everything matches.',
    'withdrawals.submit': 'Submit request',
    'withdrawals.submitting': 'Sending...',
    'withdrawals.historyTitle': 'History',
    'withdrawals.historyCount': '{count} request(s)',
    'withdrawals.emptyTitle': 'No withdrawal requests',
    'withdrawals.emptyDesc': 'Your requests will appear here with their processing status.',
    'withdrawals.pendingVerificationNote':
      'Details verification in progress • Processed within 24h maximum',
    'withdrawals.submittedBannerTitle': 'Withdrawal request recorded',
    'withdrawals.submittedBannerDesc':
      'We are verifying your account details. Your {amount} withdrawal will be processed and sent directly to your Mobile Money account within 24h maximum if all details are accurate.',
    'withdrawals.rejectReason': 'Reason:',
    'withdrawals.refundedNote': '(balance refunded)',
    'withdrawals.paidNote': 'Sent to your account',
    'withdrawals.proofLink': 'Payment proof',
    'withdrawals.toastLoadError': 'Unable to load withdrawals.',
    'withdrawals.toastDemo': 'Start the backend server to submit a real request.',
    'withdrawals.toastMin': 'Minimum amount: {min}.',
    'withdrawals.toastBalance': 'Insufficient balance.',
    'withdrawals.toastQuota': 'Daily quota reached ({max} withdrawals max/day).',
    'withdrawals.toastPhone': 'Invalid beneficiary phone number.',
    'withdrawals.toastName': 'Enter the exact full name of the account holder.',
    'withdrawals.toastSuccess':
      'Request submitted. Verification in progress — payout sent within 24h maximum if details are accurate.',
    'withdrawals.toastError': 'Withdrawal request failed.',
    'withdrawals.kpiMaxWithdrawable': 'Max withdrawable',
    'withdrawals.capRuleActive': 'From {min} up to 80% of balance (from {threshold})',
    'withdrawals.capRuleFree': 'From {min}, up to 100% (< {threshold})',
    'withdrawals.capInfoActive':
      'Minimum withdrawal: {min} for all accounts. With your current balance, you can withdraw between {min} and {max} (80% max so 20% stays in your account).',
    'withdrawals.capInfoFree':
      'Minimum withdrawal: {min} for all accounts. Below a {threshold} balance, you can withdraw up to 100% of your balance. From {threshold} upwards, withdrawals remain available from {min} up to 80% of your balance.',
    'withdrawals.toastExceedsCap': 'Maximum withdrawable amount: {max} (80% of your balance).',
    'withdrawals.toastCannotEmpty48':
      'You cannot completely empty your account before the end of your 48-day contract.',
    'withdrawals.preset.HIGH_DEMAND_SATURATION':
      'Due to a high wave of withdrawal requests, the system is temporarily saturated. Our teams are currently regulating operations to restore fast and secure processing for everyone.',
    'withdrawals.preset.OPERATOR_MAINTENANCE':
      'Technical maintenance is currently underway with our Orange Money and MTN MoMo partners. Withdrawal requests will resume once the gateways stabilize.',
    'withdrawals.preset.SECURITY_AUDIT':
      'As a security and compliance precaution, withdrawal requests are temporarily paused while we verify the integrity of ongoing operations.',
    'withdrawals.preset.LIQUIDITY_REBALANCING':
      'Our teams are currently rebalancing our Mobile Money settlement accounts to ensure fast payouts for all requests.',
    'withdrawals.pausedTitle': 'Withdrawal service temporarily unavailable',
    'withdrawals.pausedReasonLabel': 'Reason for pause',
    'withdrawals.pausedCountdownLabel': 'The service will be available again in',
    'withdrawals.pausedReopenDate': 'Scheduled for {date}',
    'withdrawals.pausedNoCountdown':
      'The service is temporarily paused. You will be notified automatically as soon as it reopens.',
    'withdrawals.pausedIndefinite':
      'Our teams are actively working to restore the service. You will be notified automatically as soon as it reopens.',
    'withdrawals.pausedFormDisabled':
      'Submitting new requests is temporarily paused. Your balance remains safe and your history remains accessible.',
    'withdrawals.notifPausedTitle': 'Withdrawal service paused',
    'withdrawals.notifPausedToast':
      'Withdrawal notice: the service is temporarily unavailable. {reason}',
    'withdrawals.notifResumedTitle': 'Withdrawal service is back online',
    'withdrawals.notifResumedDesc':
      'Good news! You can submit Mobile Money withdrawal requests again.',
    'withdrawals.notifViewDetails': 'View details',
    'withdrawals.notifWithdrawNow': 'Withdraw now',

    // Errors (non-technical, contextual, bilingual)
    'errors.LOGIN_USERNAME_NOT_FOUND':
      'Username not found. Check your entry or try signing in with your phone number.',
    'errors.LOGIN_PHONE_NOT_FOUND':
      'No account is linked to this phone number. Check the number or create a new account.',
    'errors.LOGIN_PHONE_INVALID_OR_NOT_FOUND':
      'This phone number looks incomplete or is not linked to any account. Enter all 9 digits (e.g. 677 11 22 33).',
    'errors.LOGIN_WRONG_PASSWORD':
      'The password you entered is incorrect. Please check your entry and try again.',
    'errors.INVALID_CREDENTIALS':
      'Incorrect username or password. Please check your details and try again.',
    'errors.ACCOUNT_BLOCKED':
      'Your account is temporarily suspended. Please contact support for assistance.',
    'errors.USERNAME_ALREADY_EXISTS':
      'This username is already taken. Please choose another one (e.g. add a number).',
    'errors.PHONE_ALREADY_EXISTS':
      'This phone number already has an account. Sign in instead or use a different number.',
    'errors.USER_ALREADY_EXISTS':
      'An account already exists with this username or phone number.',
    'errors.INVALID_REFERRAL_CODE':
      'This referral code was not recognized. Check it with your referrer or leave the field blank.',
    'errors.REFERRAL_GEN_ERROR':
      'We could not finish creating your account right now. Please try again in a moment.',
    'errors.INVALID_PHONE':
      'Invalid phone number. Enter a valid 9-digit mobile number starting with 6 (e.g. 677 11 22 33).',
    'errors.UNAUTHORIZED': 'Your session has expired. Please sign in again to continue.',
    'errors.INVALID_TOKEN': 'Your session has expired. Please sign in again to continue.',
    'errors.SESSION_EXPIRED': 'Your session has expired. Please sign in again to continue.',
    'errors.FORBIDDEN': 'You do not have permission to perform this action.',
    'errors.USER_NOT_FOUND': 'This account could not be found. Please sign in again.',
    'errors.NETWORK_OFFLINE':
      'Unable to reach the server. Check your internet connection and try again.',
    'errors.REQUEST_TIMEOUT':
      'The connection is too slow and the request timed out. Please try again.',
    'errors.MAINTENANCE_MODE':
      'The platform is currently undergoing maintenance. Please try again shortly.',
    'errors.RATE_LIMIT_EXCEEDED':
      'Too many requests in a short time. Please wait a moment before trying again.',
    'errors.RATE_LIMIT_AUTH':
      'Too many sign-in attempts. Please wait a few minutes before trying again.',
    'errors.RATE_LIMIT_CLICK':
      'You are clicking too fast. Please wait a few seconds before trying again.',
    'errors.RATE_LIMIT_WITHDRAWAL':
      'Too many withdrawal requests in a short time. Please try again later.',
    'errors.SERVER_ERROR':
      'A temporary technical issue occurred. Please try again in a few moments.',
    'errors.INTERNAL_ERROR':
      'A temporary technical issue occurred. Please try again in a few moments.',
    'errors.GENERIC': 'Something went wrong. Please try again.',
    'errors.VALIDATION_GENERIC':
      'Some of the details entered are not valid. Please check the fields and try again.',
    'errors.PACK_NOT_FOUND':
      'This plan is no longer available right now. Refresh the page to view active plans.',
    'errors.SUBSCRIPTION_NOT_FOUND':
      'This contract could not be found. Refresh the page to sync your plans.',
    'errors.SUBSCRIPTION_NOT_ACTIVE':
      'This plan is no longer active and cannot be validated.',
    'errors.MAX_CLICKS_REACHED': 'All tasks for this plan have already been completed.',
    'errors.COOLDOWN_ACTIVE':
      'Cooldown active. Your next validation will be available in {time}.',
    'errors.COOLDOWN_ACTIVE_SHORT':
      'Cooldown active. Please wait until the countdown finishes.',
    'errors.DAILY_LIMIT_REACHED':
      'You have completed all {count} validations for this plan in the last 24h. Come back in {time}.',
    'errors.DAILY_LIMIT_REACHED_SHORT':
      'Daily validation limit reached for this plan. Please try again later.',
    'errors.PAYMENT_CONFIG_ERROR':
      'The Mobile Money payment service is temporarily unavailable. Please try again shortly.',
    'errors.UNSUPPORTED_AGGREGATOR':
      'The Mobile Money payment service is temporarily unavailable. Please try again shortly.',
    'errors.AMOUNT_MISMATCH':
      'The payment amount does not match the plan price. Contact support if you were charged.',
    'errors.TRANSACTION_NOT_FOUND':
      'Payment transaction not found. Refresh the page or restart your subscription.',
    'errors.INVALID_TRANSACTION_TYPE':
      'Payment transaction not found. Refresh the page or restart your subscription.',
    'errors.INVALID_AMOUNT': 'Please enter a valid amount greater than 0 FCFA.',
    'errors.BELOW_MIN_WITHDRAWAL': 'The minimum withdrawal amount is {min}.',
    'errors.BELOW_MIN_WITHDRAWAL_GENERIC':
      'The entered amount is below the minimum allowed for a withdrawal.',
    'errors.INSUFFICIENT_BALANCE':
      'Your available balance ({balance}) is insufficient for this withdrawal.',
    'errors.INSUFFICIENT_BALANCE_GENERIC':
      'Your available balance is insufficient for this withdrawal.',
    'errors.DAILY_WITHDRAWAL_LIMIT':
      'You have reached your daily limit of {max} withdrawal(s). Please try again tomorrow.',
    'errors.DAILY_WITHDRAWAL_LIMIT_GENERIC':
      'You have reached your daily withdrawal limit. Please try again tomorrow.',
    'errors.EXCEEDS_MAX_WITHDRAWABLE':
      'You can withdraw up to {max} (80% of your available balance of {balance}) so 20% remains in your account.',
    'errors.EXCEEDS_MAX_WITHDRAWABLE_GENERIC':
      'You cannot completely empty your account before the end of your 48-day contract.',
    'errors.WITHDRAWALS_DISABLED':
      'The withdrawal service is temporarily unavailable. {reason}',
    'errors.WITHDRAWALS_DISABLED_GENERIC':
      'The withdrawal service is temporarily unavailable. Please try again later.',
    'errors.UPLOAD_ERROR':
      'The uploaded file is too large or its format is unsupported (JPG, PNG, WebP).',
    'errors.LIMIT_FILE_SIZE':
      'The uploaded file is too large or its format is unsupported (JPG, PNG, WebP).',
    'errors.NOT_FOUND': 'The requested item could not be found.',
    'errors.RECORD_NOT_FOUND': 'The requested item could not be found.',
    'errors.UNIQUE_CONSTRAINT': 'This information is already registered in the system.',
    'errors.field.identifierRequired': 'Please enter your username or phone number.',
    'errors.field.passwordRequired': 'Please enter your password.',
    'errors.field.passwordMin': 'Password must be at least 4 characters long.',
    'errors.field.passwordMax': 'Password is too long.',
    'errors.field.passwordMismatch': 'Both passwords do not match.',
    'errors.field.usernameMin': 'Username must be at least 3 characters long.',
    'errors.field.usernameMax': 'Username must not exceed 60 characters.',
    'errors.field.usernameChars':
      'Some characters in the username are not allowed (letters, numbers, spaces, . _ - @ + are accepted).',
    'errors.field.phoneInvalid':
      'Invalid phone number. Enter 9 digits starting with 6 (e.g. 677 11 22 33).',
    'errors.field.operatorInvalid':
      'Please choose a valid operator (Orange Money or MTN MoMo).',
    'errors.field.recipientNameRequired':
      'Enter the exact full name of the Mobile Money account holder.',
    'errors.field.recipientNameMax':
      'Account holder name is too long (100 characters max).',
  },
};

export function translate(lang, key, vars = {}) {
  const dict = translations[lang] || translations.fr;
  const template = dict[key] ?? translations.fr[key] ?? key;
  return String(template).replace(/\{(\w+)\}/g, (_, token) =>
    vars[token] !== undefined && vars[token] !== null ? String(vars[token]) : `{${token}}`,
  );
}
