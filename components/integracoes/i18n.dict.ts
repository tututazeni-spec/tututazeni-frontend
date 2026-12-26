// Dicionário EN/FR do módulo 19 — chave = texto em português usado em t('…').
// O teste i18n.test.ts garante que cada t('…') do módulo tem entrada aqui.
export const INT_DICT: Record<string, { en: string; fr: string }> = {
  '30 dias': { en: '30 days', fr: '30 jours' },
  '7 dias': { en: '7 days', fr: '7 jours' },
  '90 dias': { en: '90 days', fr: '90 jours' },
  'A chave completa só é mostrada uma vez, na criação.': {
    en: 'The full key is shown only once, when it is created.',
    fr: 'La clé complète n’est affichée qu’une seule fois, à la création.',
  },
  'API Management': { en: 'API Management', fr: 'Gestion des API' },
  'Abrir documentação interativa (Swagger)': {
    en: 'Open interactive documentation (Swagger)',
    fr: 'Ouvrir la documentation interactive (Swagger)',
  },
  'Acesso total (evitar; usar o mínimo necessário)': {
    en: 'Full access (avoid; use the minimum necessary)',
    fr: 'Accès total (à éviter ; utiliser le minimum nécessaire)',
  },
  'Adicionar mapeamento': {
    en: 'Add mapping',
    fr: 'Ajouter une correspondance',
  },
  'Agente local': { en: 'Local agent', fr: 'Agent local' },
  'Ainda não há conectores configurados. A plataforma funciona normalmente sem integrações.':
    {
      en: 'No connectors are configured yet. The platform works normally without integrations.',
      fr: 'Aucun connecteur n’est encore configuré. La plateforme fonctionne normalement sans intégrations.',
    },
  'Ainda não há envios registados.': {
    en: 'No emails have been recorded yet.',
    fr: 'Aucun envoi n’a encore été enregistré.',
  },
  'Ainda não há folhas aprovadas.': {
    en: 'There are no approved payrolls yet.',
    fr: 'Il n’y a pas encore de paie approuvée.',
  },
  'Ainda não há lotes de pagamentos.': {
    en: 'There are no payment batches yet.',
    fr: 'Il n’y a pas encore de lots de paiement.',
  },
  'Ainda não tem ligações.': {
    en: 'You have no connections yet.',
    fr: 'Vous n’avez pas encore de connexions.',
  },
  'Ainda não testado.': { en: 'Not tested yet.', fr: 'Pas encore testé.' },
  Aplicado: { en: 'Applied', fr: 'Appliqué' },
  'Aplicados às inscrições': {
    en: 'Applied to enrollments',
    fr: 'Appliqués aux inscriptions',
  },
  'Aplicar conclusões às inscrições automaticamente': {
    en: 'Apply completions to enrollments automatically',
    fr: 'Appliquer automatiquement les réussites aux inscriptions',
  },
  'Aplicação automática desligada': {
    en: 'Automatic apply is off',
    fr: 'Application automatique désactivée',
  },
  Aprovado: { en: 'Approved', fr: 'Approuvé' },
  Aprovar: { en: 'Approve', fr: 'Approuver' },
  'Aprovar lote?': { en: 'Approve batch?', fr: 'Approuver le lot ?' },
  'Assiduidade mensal': { en: 'Monthly attendance', fr: 'Assiduité mensuelle' },
  Associar: { en: 'Link', fr: 'Associer' },
  'Associação guardada.': { en: 'Link saved.', fr: 'Association enregistrée.' },
  'Associe os cursos externos a cursos do INNOVA. Os utilizadores são reconhecidos pelo e-mail ou pelo número de colaborador.':
    {
      en: 'Link external courses to INNOVA courses. Users are recognised by email or employee number.',
      fr: 'Associez les cours externes aux cours INNOVA. Les utilisateurs sont reconnus par e-mail ou numéro de collaborateur.',
    },
  Assunto: { en: 'Subject', fr: 'Objet' },
  Atenção: { en: 'Attention', fr: 'Attention' },
  Ativar: { en: 'Activate', fr: 'Activer' },
  Ativo: { en: 'Active', fr: 'Actif' },
  'Até ao mês (AAAA-MM)': {
    en: 'To month (YYYY-MM)',
    fr: 'Jusqu’au mois (AAAA-MM)',
  },
  'Autentique com o cabeçalho {h}. Rota base: {base}. Limite por omissão: {n} pedidos/minuto por chave.':
    {
      en: 'Authenticate with the {h} header. Base path: {base}. Default limit: {n} requests/minute per key.',
      fr: 'Authentifiez-vous avec l’en-tête {h}. Route de base : {base}. Limite par défaut : {n} requêtes/minute par clé.',
    },
  Ações: { en: 'Actions', fr: 'Actions' },
  Banco: { en: 'Bank', fr: 'Banque' },
  Bancária: { en: 'Banking', fr: 'Bancaire' },
  Biometria: { en: 'Biometrics', fr: 'Biométrie' },
  Bruto: { en: 'Gross', fr: 'Brut' },
  'Cada envio ou receção de dados fica registado aqui.': {
    en: 'Every data send or receive is recorded here.',
    fr: 'Chaque envoi ou réception de données est enregistré ici.',
  },
  Calendário: { en: 'Calendar', fr: 'Calendrier' },
  'Calendário da empresa': {
    en: 'Company calendar',
    fr: 'Calendrier de l’entreprise',
  },
  'Campos em falta: {list}.': {
    en: 'Missing fields: {list}.',
    fr: 'Champs manquants : {list}.',
  },
  'Canal ativo': { en: 'Active channel', fr: 'Canal actif' },
  Categoria: { en: 'Category', fr: 'Catégorie' },
  Catálogo: { en: 'Catalogue', fr: 'Catalogue' },
  'Centro de custo': { en: 'Cost centre', fr: 'Centre de coût' },
  'Chamadas hoje': { en: 'Calls today', fr: 'Appels aujourd’hui' },
  'Chamadas à API hoje': {
    en: 'API calls today',
    fr: 'Appels API aujourd’hui',
  },
  'Chave da API': { en: 'API key', fr: 'Clé API' },
  'Chave pública fornecida pelo fornecedor': {
    en: 'Public key supplied by the provider',
    fr: 'Clé publique fournie par le prestataire',
  },
  'Chaves a expirar (14 dias)': {
    en: 'Keys expiring (14 days)',
    fr: 'Clés bientôt expirées (14 jours)',
  },
  'Chaves ativas': { en: 'Active keys', fr: 'Clés actives' },
  Colaborador: { en: 'Employee', fr: 'Collaborateur' },
  Colaboradores: { en: 'Employees', fr: 'Collaborateurs' },
  'Colaboradores ativos por departamento.': {
    en: 'Active employees per department.',
    fr: 'Collaborateurs actifs par département.',
  },
  'Colaboradores fora do lote': {
    en: 'Employees left out of the batch',
    fr: 'Collaborateurs exclus du lot',
  },
  'Com erro': { en: 'With error', fr: 'En erreur' },
  'Conclusão de formação': {
    en: 'Training completion',
    fr: 'Achèvement des formations',
  },
  Concluída: { en: 'Completed', fr: 'Terminée' },
  Concluídas: { en: 'Completed', fr: 'Terminées' },
  Concluído: { en: 'Completed', fr: 'Terminé' },
  Conector: { en: 'Connector', fr: 'Connecteur' },
  'Conector guardado. Teste a ligação antes de ativar.': {
    en: 'Connector saved. Test the connection before activating.',
    fr: 'Connecteur enregistré. Testez la connexion avant de l’activer.',
  },
  Conectores: { en: 'Connectors', fr: 'Connecteurs' },
  'Conectores ativos': { en: 'Active connectors', fr: 'Connecteurs actifs' },
  'Conectores com erro': {
    en: 'Connectors with errors',
    fr: 'Connecteurs en erreur',
  },
  'Conectores configurados': {
    en: 'Configured connectors',
    fr: 'Connecteurs configurés',
  },
  'Conectores disponíveis para a sua empresa.': {
    en: 'Connectors available for your company.',
    fr: 'Connecteurs disponibles pour votre entreprise.',
  },
  'Conectores, API, banco, ERP, e-mail, calendário, LMS, BI e relógios de ponto':
    {
      en: 'Connectors, API, bank, ERP, email, calendar, LMS, BI and time clocks',
      fr: 'Connecteurs, API, banque, ERP, e-mail, calendrier, LMS, BI et pointeuses',
    },
  'Conferir antes de enviar: nada segue para o ERP sem a sua confirmação.': {
    en: 'Review before sending: nothing goes to the ERP without your confirmation.',
    fr: 'À vérifier avant l’envoi : rien n’est transmis à l’ERP sans votre confirmation.',
  },
  Configurar: { en: 'Configure', fr: 'Configurer' },
  'Configure e ative um conector ERP (ficheiro CSV ou API) para gerar lançamentos.':
    {
      en: 'Set up and activate an ERP connector (CSV file or API) to generate postings.',
      fr: 'Configurez et activez un connecteur ERP (fichier CSV ou API) pour générer des écritures.',
    },
  'Configure o conector de resultados para receber conclusões e notas de outras plataformas.':
    {
      en: 'Set up the results connector to receive completions and scores from other platforms.',
      fr: 'Configurez le connecteur de résultats pour recevoir les réussites et notes d’autres plateformes.',
    },
  'Configure o ficheiro de transferências do seu banco para gerar lotes de pagamentos.':
    {
      en: 'Set up your bank’s transfer file to generate payment batches.',
      fr: 'Configurez le fichier de virements de votre banque pour générer des lots de paiement.',
    },
  Confirmado: { en: 'Confirmed', fr: 'Confirmé' },
  'Confirmar envio': { en: 'Confirm sending', fr: 'Confirmer l’envoi' },
  'Confirme que carregou o ficheiro no portal do banco. Esta ação não se repete.':
    {
      en: 'Confirm that you uploaded the file to the bank portal. This action cannot be repeated.',
      fr: 'Confirmez que vous avez chargé le fichier sur le portail de la banque. Cette action ne se répète pas.',
    },
  'Conjuntos de dados agregados, em JSON ou CSV, lidos com uma chave de API (scope de leitura).':
    {
      en: 'Aggregated datasets, in JSON or CSV, read with an API key (read scope).',
      fr: 'Jeux de données agrégés, en JSON ou CSV, lus avec une clé API (portée lecture).',
    },
  Conta: { en: 'Account', fr: 'Compte' },
  Copiar: { en: 'Copy', fr: 'Copier' },
  'Copiar URL do conector': {
    en: 'Copy connector URL',
    fr: 'Copier l’URL du connecteur',
  },
  'Copie o URL agora: não voltará a ser mostrado. Cole-o em «Adicionar calendário por URL».':
    {
      en: 'Copy the URL now: it will not be shown again. Paste it into “Add calendar from URL”.',
      fr: 'Copiez l’URL maintenant : elle ne sera plus affichée. Collez-la dans « Ajouter un calendrier par URL ».',
    },
  'Copie o token agora': {
    en: 'Copy the token now',
    fr: 'Copiez le jeton maintenant',
  },
  'Criado em': { en: 'Created on', fr: 'Créé le' },
  'Criar ligação da empresa': {
    en: 'Create company connection',
    fr: 'Créer la connexion de l’entreprise',
  },
  'Criar ligação pessoal': {
    en: 'Create personal connection',
    fr: 'Créer une connexion personnelle',
  },
  'Crie estes registos DNS no domínio do remetente para evitar que os e-mails vão para o spam.':
    {
      en: 'Create these DNS records on the sender’s domain so emails do not end up in spam.',
      fr: 'Créez ces enregistrements DNS sur le domaine de l’expéditeur pour éviter que les e-mails n’aillent dans les spams.',
    },
  'Crie uma chave de API com permissão de leitura no separador «API Management».':
    {
      en: 'Create an API key with read permission in the “API Management” tab.',
      fr: 'Créez une clé API avec permission de lecture dans l’onglet « Gestion des API ».',
    },
  Crédito: { en: 'Credit', fr: 'Crédit' },
  Curso: { en: 'Course', fr: 'Cours' },
  'Curso externo': { en: 'External course', fr: 'Cours externe' },
  'Curso externo sem correspondência': {
    en: 'External course without a match',
    fr: 'Cours externe sans correspondance',
  },
  'Curso no INNOVA': { en: 'Course in INNOVA', fr: 'Cours dans INNOVA' },
  'Custo da empresa': { en: 'Company cost', fr: 'Coût pour l’entreprise' },
  'Custo salarial mensal': {
    en: 'Monthly payroll cost',
    fr: 'Coût salarial mensuel',
  },
  'Código do diário': { en: 'Journal code', fr: 'Code du journal' },
  'Dados biométricos': { en: 'Biometric data', fr: 'Données biométriques' },
  'Datasets REST (Power BI / Tableau)': {
    en: 'REST datasets (Power BI / Tableau)',
    fr: 'Jeux de données REST (Power BI / Tableau)',
  },
  Departamento: { en: 'Department', fr: 'Département' },
  'Departamentos → centros de custo': {
    en: 'Departments → cost centres',
    fr: 'Départements → centres de coût',
  },
  'Depois de aprovado o lote fica imutável: correções fazem-se com um novo lote.':
    {
      en: 'Once approved the batch is immutable: corrections are made with a new batch.',
      fr: 'Une fois approuvé, le lot est immuable : les corrections se font avec un nouveau lot.',
    },
  Desativar: { en: 'Deactivate', fr: 'Désactiver' },
  'Desativar conector?': {
    en: 'Deactivate connector?',
    fr: 'Désactiver le connecteur ?',
  },
  'Descarregar CSV': { en: 'Download CSV', fr: 'Télécharger le CSV' },
  'Descarregue o ficheiro antes de enviar.': {
    en: 'Download the file before sending.',
    fr: 'Téléchargez le fichier avant l’envoi.',
  },
  Desativado: { en: 'Disabled', fr: 'Désactivé' },
  Desequilibrado: { en: 'Unbalanced', fr: 'Déséquilibré' },
  Destinatário: { en: 'Recipient', fr: 'Destinataire' },
  'Detalhe da sincronização': {
    en: 'Sync details',
    fr: 'Détail de la synchronisation',
  },
  'Do mês (AAAA-MM)': { en: 'From month (YYYY-MM)', fr: 'Du mois (AAAA-MM)' },
  'Documentação da API': {
    en: 'API documentation',
    fr: 'Documentation de l’API',
  },
  'Dupla aprovação': { en: 'Dual approval', fr: 'Double approbation' },
  'Duração média': { en: 'Average duration', fr: 'Durée moyenne' },
  Débito: { en: 'Debit', fr: 'Débit' },
  'E-mail': { en: 'Email', fr: 'E-mail' },
  'ERP / Financeira': { en: 'ERP / Finance', fr: 'ERP / Finance' },
  'ERP por API (REST/JSON)': {
    en: 'ERP via API (REST/JSON)',
    fr: 'ERP via API (REST/JSON)',
  },
  'ERP por ficheiro (CSV)': {
    en: 'ERP via file (CSV)',
    fr: 'ERP via fichier (CSV)',
  },
  Editar: { en: 'Edit', fr: 'Modifier' },
  'Editar conector': { en: 'Edit connector', fr: 'Modifier le connecteur' },
  'Efetivo por departamento': {
    en: 'Headcount by department',
    fr: 'Effectif par département',
  },
  Eliminar: { en: 'Delete', fr: 'Supprimer' },
  'Eliminar conector?': {
    en: 'Delete connector?',
    fr: 'Supprimer le connecteur ?',
  },
  'Eliminar rascunho': { en: 'Delete draft', fr: 'Supprimer le brouillon' },
  'Em breve': { en: 'Coming soon', fr: 'Bientôt disponible' },
  'Em curso': { en: 'In progress', fr: 'En cours' },
  'Endereços que nunca recebem e-mails enviados por este canal.': {
    en: 'Addresses that never receive emails sent through this channel.',
    fr: 'Adresses qui ne reçoivent jamais les e-mails envoyés par ce canal.',
  },
  'Endereços suprimidos': {
    en: 'Suppressed addresses',
    fr: 'Adresses supprimées',
  },
  Entidade: { en: 'Entity', fr: 'Entité' },
  'Entregas de webhooks': {
    en: 'Webhook deliveries',
    fr: 'Livraisons de webhooks',
  },
  'Entregas falhadas (24 h)': {
    en: 'Failed deliveries (24 h)',
    fr: 'Livraisons échouées (24 h)',
  },
  Entregue: { en: 'Delivered', fr: 'Livré' },
  'Envia os lançamentos aprovados por HTTPS para o endpoint do ERP (autenticação por token Bearer).':
    {
      en: 'Sends approved postings over HTTPS to the ERP endpoint (Bearer token authentication).',
      fr: 'Envoie les écritures approuvées en HTTPS vers le point d’accès de l’ERP (authentification par jeton Bearer).',
    },
  Enviado: { en: 'Sent', fr: 'Envoyé' },
  'Enviados hoje': { en: 'Sent today', fr: 'Envoyés aujourd’hui' },
  Enviar: { en: 'Send', fr: 'Envoyer' },
  'Enviar ao ERP': { en: 'Send to ERP', fr: 'Envoyer à l’ERP' },
  'Enviar e-mail de teste': {
    en: 'Send test email',
    fr: 'Envoyer un e-mail de test',
  },
  'Enviar lançamentos?': {
    en: 'Send postings?',
    fr: 'Envoyer les écritures ?',
  },
  'Enviar teste': { en: 'Send test', fr: 'Envoyer le test' },
  'Envie a chave no cabeçalho X-API-Key e acrescente ?format=csv se a ferramenta preferir CSV.':
    {
      en: 'Send the key in the X-API-Key header and add ?format=csv if the tool prefers CSV.',
      fr: 'Envoyez la clé dans l’en-tête X-API-Key et ajoutez ?format=csv si l’outil préfère le CSV.',
    },
  Envio: { en: 'Send', fr: 'Envoi' },
  'Envio com problemas — veja a Sincronização.': {
    en: 'Sending had problems — see Synchronisation.',
    fr: 'Envoi avec problèmes — voir la Synchronisation.',
  },
  'Envio de e-mail pela API do Resend.': {
    en: 'Email sending through the Resend API.',
    fr: 'Envoi d’e-mails via l’API Resend.',
  },
  'Envio de e-mail pela API do SendGrid.': {
    en: 'Email sending through the SendGrid API.',
    fr: 'Envoi d’e-mails via l’API SendGrid.',
  },
  'Envio por OAuth2 (Microsoft 365 ou Google Workspace).': {
    en: 'Sending via OAuth2 (Microsoft 365 or Google Workspace).',
    fr: 'Envoi via OAuth2 (Microsoft 365 ou Google Workspace).',
  },
  Equilibrado: { en: 'Balanced', fr: 'Équilibré' },
  'Escolha a folha de salários.': {
    en: 'Choose the payroll.',
    fr: 'Choisissez la paie.',
  },
  'Escolha o conector.': {
    en: 'Choose the connector.',
    fr: 'Choisissez le connecteur.',
  },
  'Escolha um conector no catálogo abaixo para começar.': {
    en: 'Pick a connector from the catalogue below to get started.',
    fr: 'Choisissez un connecteur dans le catalogue ci-dessous pour commencer.',
  },
  'Escolha um webhook para ver as entregas e reenviar as que falharam.': {
    en: 'Choose a webhook to see its deliveries and resend the ones that failed.',
    fr: 'Choisissez un webhook pour voir les livraisons et renvoyer celles qui ont échoué.',
  },
  Estado: { en: 'Status', fr: 'Statut' },
  Evento: { en: 'Event', fr: 'Événement' },
  Execuções: { en: 'Runs', fr: 'Exécutions' },
  Exemplo: { en: 'Example', fr: 'Exemple' },
  'Exporta os lançamentos contabilísticos num CSV configurável para importar em qualquer ERP (PHC, Primavera, SAP, Sage, Odoo…).':
    {
      en: 'Exports accounting postings as a configurable CSV to import into any ERP (PHC, Primavera, SAP, Sage, Odoo…).',
      fr: 'Exporte les écritures comptables dans un CSV paramétrable à importer dans n’importe quel ERP (PHC, Primavera, SAP, Sage, Odoo…).',
    },
  'Exportar CSV': { en: 'Export CSV', fr: 'Exporter le CSV' },
  'Falhas hoje': { en: 'Failures today', fr: 'Échecs aujourd’hui' },
  Falhou: { en: 'Failed', fr: 'Échoué' },
  'Falta mapear: {list}.': {
    en: 'Still to map: {list}.',
    fr: 'Reste à faire correspondre : {list}.',
  },
  'Feed de calendário (ICS)': {
    en: 'Calendar feed (ICS)',
    fr: 'Flux de calendrier (ICS)',
  },
  'Ficheiro de transferências (CSV)': {
    en: 'Transfer file (CSV)',
    fr: 'Fichier de virements (CSV)',
  },
  'Ficheiro do banco': { en: 'Bank file', fr: 'Fichier bancaire' },
  'Filtrar por entidade': { en: 'Filter by entity', fr: 'Filtrer par entité' },
  Finalidade: { en: 'Purpose', fr: 'Finalité' },
  Financeira: { en: 'Finance', fr: 'Financière' },
  Financeiro: { en: 'Financial', fr: 'Financier' },
  'Folha de salários': { en: 'Payroll', fr: 'Paie' },
  'Folhas aprovadas': { en: 'Approved payrolls', fr: 'Paies approuvées' },
  Fornecedor: { en: 'Provider', fr: 'Fournisseur' },
  'Fuso horário do relógio': {
    en: 'Clock time zone',
    fr: 'Fuseau horaire de la pointeuse',
  },
  'Gera o ficheiro do lote de pagamentos de salários para carregar no portal empresarial do banco.':
    {
      en: 'Generates the salary payment batch file to upload to the bank’s business portal.',
      fr: 'Génère le fichier du lot de paiement des salaires à charger sur le portail entreprise de la banque.',
    },
  'Gera um URL privado para subscrever no Google Calendar, Outlook ou Apple Calendar. As ausências aparecem só como «Ausente».':
    {
      en: 'Generates a private URL to subscribe to in Google Calendar, Outlook or Apple Calendar. Absences appear only as “Absent”.',
      fr: 'Génère une URL privée à ajouter dans Google Calendar, Outlook ou Apple Calendar. Les absences apparaissent uniquement comme « Absent ».',
    },
  Gerar: { en: 'Generate', fr: 'Générer' },
  'Gerar novo token?': {
    en: 'Generate a new token?',
    fr: 'Générer un nouveau jeton ?',
  },
  'Google Calendar (OAuth2)': {
    en: 'Google Calendar (OAuth2)',
    fr: 'Google Calendar (OAuth2)',
  },
  Guardar: { en: 'Save', fr: 'Enregistrer' },
  'Histórico de envios': { en: 'Sending history', fr: 'Historique des envois' },
  'IBAN da conta ordenante': {
    en: 'Ordering account IBAN',
    fr: 'IBAN du compte donneur d’ordre',
  },
  'IBAN/NIB em falta ou inválido': {
    en: 'IBAN/NIB missing or invalid',
    fr: 'IBAN/NIB manquant ou invalide',
  },
  'ID externo': { en: 'External ID', fr: 'ID externe' },
  'ID no INNOVA': { en: 'ID in INNOVA', fr: 'ID dans INNOVA' },
  'ID no relógio': { en: 'ID on the clock', fr: 'ID sur la pointeuse' },
  'IDs de relógio que ainda não estão associados a ninguém. Escolha um para o associar abaixo.':
    {
      en: 'Clock IDs not yet linked to anyone. Pick one to link it below.',
      fr: 'ID de pointeuse pas encore associés à une personne. Choisissez-en un pour l’associer ci-dessous.',
    },
  Idioma: { en: 'Language', fr: 'Langue' },
  'Importar retorno do banco': {
    en: 'Import bank return file',
    fr: 'Importer le retour de la banque',
  },
  Inativo: { en: 'Inactive', fr: 'Inactif' },
  'Inclui leitura; permite inscrever colaboradores em cursos': {
    en: 'Includes read; allows enrolling employees in courses',
    fr: 'Inclut la lecture ; permet d’inscrire des collaborateurs à des cours',
  },
  'Indique a conta e o centro de custo do ERP para cada rubrica e departamento.':
    {
      en: 'Enter the ERP account and cost centre for each item and department.',
      fr: 'Indiquez le compte et le centre de coût de l’ERP pour chaque rubrique et département.',
    },
  'Indique o nome do conector.': {
    en: 'Enter the connector name.',
    fr: 'Indiquez le nom du connecteur.',
  },
  'Indique o nome e o número de série.': {
    en: 'Enter the name and serial number.',
    fr: 'Indiquez le nom et le numéro de série.',
  },
  'Inscrição já concluída ou cancelada': {
    en: 'Enrollment already completed or cancelled',
    fr: 'Inscription déjà terminée ou annulée',
  },
  Inscrições: { en: 'Enrollments', fr: 'Inscriptions' },
  'Inscrições e conclusões por curso.': {
    en: 'Enrollments and completions per course.',
    fr: 'Inscriptions et réussites par cours.',
  },
  'Integrações desligadas': {
    en: 'Integrations switched off',
    fr: 'Intégrations désactivées',
  },
  'Integrações e API': { en: 'Integrations & API', fr: 'Intégrations et API' },
  Itens: { en: 'Items', fr: 'Éléments' },
  'LMS externo': { en: 'External LMS', fr: 'LMS externe' },
  'Lançamento desequilibrado': {
    en: 'Unbalanced posting',
    fr: 'Écriture déséquilibrée',
  },
  'Lançamentos contabilísticos': {
    en: 'Accounting postings',
    fr: 'Écritures comptables',
  },
  'Lançamentos de {period}': {
    en: 'Postings for {period}',
    fr: 'Écritures de {period}',
  },
  'Lançamentos enviados.': { en: 'Postings sent.', fr: 'Écritures envoyées.' },
  'Leitura de colaboradores, cursos, inscrições e datasets de BI': {
    en: 'Read employees, courses, enrollments and BI datasets',
    fr: 'Lecture des collaborateurs, cours, inscriptions et jeux de données BI',
  },
  'Liga um identificador do INNOVA ao do sistema externo, para atualizar em vez de duplicar.':
    {
      en: 'Links an INNOVA identifier to the external system’s one, so records are updated instead of duplicated.',
      fr: 'Relie un identifiant INNOVA à celui du système externe, pour mettre à jour au lieu de dupliquer.',
    },
  'Ligar o Power BI ou o Tableau': {
    en: 'Connect Power BI or Tableau',
    fr: 'Connecter Power BI ou Tableau',
  },
  'Ligar o meu calendário': {
    en: 'Connect my calendar',
    fr: 'Connecter mon calendrier',
  },
  'Ligação criada': { en: 'Connection created', fr: 'Connexion créée' },
  'Ligações ativas': { en: 'Active connections', fr: 'Connexions actives' },
  'Limite diário de envios': {
    en: 'Daily sending limit',
    fr: 'Limite quotidienne d’envois',
  },
  'Limite diário: {n}': {
    en: 'Daily limit: {n}',
    fr: 'Limite quotidienne : {n}',
  },
  'Lista de supressão': { en: 'Suppression list', fr: 'Liste de suppression' },
  'Lista vazia.': { en: 'Empty list.', fr: 'Liste vide.' },
  'Lote criado.': { en: 'Batch created.', fr: 'Lot créé.' },
  'Lote criado. {n} colaborador(es) ficaram de fora (sem IBAN válido).': {
    en: 'Batch created. {n} employee(s) were left out (no valid IBAN).',
    fr: 'Lot créé. {n} collaborateur(s) ont été exclus (sans IBAN valide).',
  },
  'Lote de pagamentos': { en: 'Payment batch', fr: 'Lot de paiement' },
  'Lotes de pagamentos': { en: 'Payment batches', fr: 'Lots de paiement' },
  Líquido: { en: 'Net', fr: 'Net' },
  'Mapeamento ID do relógio ↔ colaborador': {
    en: 'Clock ID ↔ employee mapping',
    fr: 'Correspondance ID pointeuse ↔ collaborateur',
  },
  'Mapeamento contabilístico': {
    en: 'Accounting mapping',
    fr: 'Correspondance comptable',
  },
  'Mapeamento guardado': {
    en: 'Mapping saved',
    fr: 'Correspondance enregistrée',
  },
  'Mapeamento incompleto': {
    en: 'Incomplete mapping',
    fr: 'Correspondance incomplète',
  },
  'Mapeamentos de IDs externos': {
    en: 'External ID mappings',
    fr: 'Correspondances d’ID externes',
  },
  Mapear: { en: 'Map', fr: 'Faire correspondre' },
  Marca: { en: 'Brand', fr: 'Marque' },
  Marcar: { en: 'Mark', fr: 'Marquer' },
  'Marcar como enviado': { en: 'Mark as sent', fr: 'Marquer comme envoyé' },
  'Marcar lote como enviado?': {
    en: 'Mark batch as sent?',
    fr: 'Marquer le lot comme envoyé ?',
  },
  Marcações: { en: 'Punches', fr: 'Pointages' },
  'Marcações de ponto': { en: 'Clock punches', fr: 'Pointages' },
  'Marcações por associar': {
    en: 'Punches to link',
    fr: 'Pointages à associer',
  },
  'Marcações sem colaborador': {
    en: 'Punches without an employee',
    fr: 'Pointages sans collaborateur',
  },
  'Microsoft Graph / Gmail API': {
    en: 'Microsoft Graph / Gmail API',
    fr: 'Microsoft Graph / API Gmail',
  },
  'Microsoft Outlook / 365 (OAuth2)': {
    en: 'Microsoft Outlook / 365 (OAuth2)',
    fr: 'Microsoft Outlook / 365 (OAuth2)',
  },
  Modo: { en: 'Mode', fr: 'Mode' },
  'Modo de ligação': { en: 'Connection mode', fr: 'Mode de connexion' },
  Motivo: { en: 'Reason', fr: 'Motif' },
  Mês: { en: 'Month', fr: 'Mois' },
  'No Power BI/Tableau escolha «Web» e cole o URL do dataset (botão «Copiar URL do conector»).':
    {
      en: 'In Power BI/Tableau choose “Web” and paste the dataset URL (“Copy connector URL” button).',
      fr: 'Dans Power BI/Tableau, choisissez « Web » et collez l’URL du jeu de données (bouton « Copier l’URL du connecteur »).',
    },
  Nome: { en: 'Name', fr: 'Nom' },
  'Novo conector — {name}': {
    en: 'New connector — {name}',
    fr: 'Nouveau connecteur — {name}',
  },
  'Novo lote': { en: 'New batch', fr: 'Nouveau lot' },
  'Novo lote de pagamentos': {
    en: 'New payment batch',
    fr: 'Nouveau lot de paiement',
  },
  'Novo relógio': { en: 'New clock', fr: 'Nouvelle pointeuse' },
  'Novo relógio de ponto': { en: 'New time clock', fr: 'Nouvelle pointeuse' },
  'Novo token': { en: 'New token', fr: 'Nouveau jeton' },
  Não: { en: 'No', fr: 'Non' },
  'Não foi possível carregar a documentação.': {
    en: 'Could not load the documentation.',
    fr: 'Impossible de charger la documentation.',
  },
  'Não foi possível carregar a lista.': {
    en: 'Could not load the list.',
    fr: 'Impossible de charger la liste.',
  },
  'Não foi possível carregar as entregas.': {
    en: 'Could not load the deliveries.',
    fr: 'Impossible de charger les livraisons.',
  },
  'Não foi possível carregar as folhas.': {
    en: 'Could not load the payrolls.',
    fr: 'Impossible de charger les paies.',
  },
  'Não foi possível carregar as marcações pendentes.': {
    en: 'Could not load the pending punches.',
    fr: 'Impossible de charger les pointages en attente.',
  },
  'Não foi possível carregar as sincronizações.': {
    en: 'Could not load the synchronisations.',
    fr: 'Impossible de charger les synchronisations.',
  },
  'Não foi possível carregar as suas ligações.': {
    en: 'Could not load your connections.',
    fr: 'Impossible de charger vos connexions.',
  },
  'Não foi possível carregar o catálogo.': {
    en: 'Could not load the catalogue.',
    fr: 'Impossible de charger le catalogue.',
  },
  'Não foi possível carregar o dataset.': {
    en: 'Could not load the dataset.',
    fr: 'Impossible de charger le jeu de données.',
  },
  'Não foi possível carregar o detalhe.': {
    en: 'Could not load the details.',
    fr: 'Impossible de charger le détail.',
  },
  'Não foi possível carregar o estado do e-mail.': {
    en: 'Could not load the email status.',
    fr: 'Impossible de charger l’état de l’e-mail.',
  },
  'Não foi possível carregar o histórico.': {
    en: 'Could not load the history.',
    fr: 'Impossible de charger l’historique.',
  },
  'Não foi possível carregar o lote.': {
    en: 'Could not load the batch.',
    fr: 'Impossible de charger le lot.',
  },
  'Não foi possível carregar o mapeamento.': {
    en: 'Could not load the mapping.',
    fr: 'Impossible de charger la correspondance.',
  },
  'Não foi possível carregar o painel de integrações.': {
    en: 'Could not load the integrations dashboard.',
    fr: 'Impossible de charger le tableau de bord des intégrations.',
  },
  'Não foi possível carregar o resumo da API.': {
    en: 'Could not load the API summary.',
    fr: 'Impossible de charger le résumé de l’API.',
  },
  'Não foi possível carregar o resumo do LMS.': {
    en: 'Could not load the LMS summary.',
    fr: 'Impossible de charger le résumé du LMS.',
  },
  'Não foi possível carregar o resumo do calendário.': {
    en: 'Could not load the calendar summary.',
    fr: 'Impossible de charger le résumé du calendrier.',
  },
  'Não foi possível carregar o resumo.': {
    en: 'Could not load the summary.',
    fr: 'Impossible de charger le résumé.',
  },
  'Não foi possível carregar o uso da API.': {
    en: 'Could not load the API usage.',
    fr: 'Impossible de charger l’utilisation de l’API.',
  },
  'Não foi possível carregar os conectores.': {
    en: 'Could not load the connectors.',
    fr: 'Impossible de charger les connecteurs.',
  },
  'Não foi possível carregar os datasets.': {
    en: 'Could not load the datasets.',
    fr: 'Impossible de charger les jeux de données.',
  },
  'Não foi possível carregar os identificadores por mapear.': {
    en: 'Could not load the identifiers still to map.',
    fr: 'Impossible de charger les identifiants à faire correspondre.',
  },
  'Não foi possível carregar os lotes.': {
    en: 'Could not load the batches.',
    fr: 'Impossible de charger les lots.',
  },
  'Não foi possível carregar os mapeamentos.': {
    en: 'Could not load the mappings.',
    fr: 'Impossible de charger les correspondances.',
  },
  'Não foi possível carregar os relógios.': {
    en: 'Could not load the clocks.',
    fr: 'Impossible de charger les pointeuses.',
  },
  'Não foi possível carregar os resultados.': {
    en: 'Could not load the results.',
    fr: 'Impossible de charger les résultats.',
  },
  'Não foi possível gerar a pré-visualização.': {
    en: 'Could not generate the preview.',
    fr: 'Impossible de générer l’aperçu.',
  },
  'Não voltará a ser mostrado. Configure o relógio (ou o agente local) para enviar as marcações por HTTPS.':
    {
      en: 'It will not be shown again. Configure the clock (or the local agent) to send punches over HTTPS.',
      fr: 'Il ne sera plus affiché. Configurez la pointeuse (ou l’agent local) pour envoyer les pointages en HTTPS.',
    },
  'Nível {n}': { en: 'Level {n}', fr: 'Niveau {n}' },
  'Número de série': { en: 'Serial number', fr: 'Numéro de série' },
  'O INNOVA manda': { en: 'INNOVA wins', fr: 'INNOVA fait foi' },
  'O INNOVA não guarda impressões digitais nem rostos: recebe apenas o ID do utilizador no relógio e a hora da marcação. Garanta o consentimento dos colaboradores no módulo de Conformidade.':
    {
      en: 'INNOVA does not store fingerprints or faces: it only receives the user ID on the clock and the punch time. Make sure employee consent is recorded in the Compliance module.',
      fr: 'INNOVA ne stocke ni empreintes digitales ni visages : il reçoit seulement l’ID de l’utilisateur sur la pointeuse et l’heure du pointage. Assurez-vous du consentement des collaborateurs dans le module Conformité.',
    },
  'O calendário deixa de atualizar de imediato.': {
    en: 'The calendar stops updating immediately.',
    fr: 'Le calendrier cesse de se mettre à jour immédiatement.',
  },
  'O colaborador não está inscrito neste curso': {
    en: 'The employee is not enrolled in this course',
    fr: 'Le collaborateur n’est pas inscrit à ce cours',
  },
  'O lote fica em rascunho até outra pessoa o aprovar.': {
    en: 'The batch stays as a draft until someone else approves it.',
    fr: 'Le lot reste en brouillon jusqu’à ce qu’une autre personne l’approuve.',
  },
  'O meu calendário': { en: 'My calendar', fr: 'Mon calendrier' },
  'O quê': { en: 'What', fr: 'Quoi' },
  'O seu perfil não tem permissão para este módulo.': {
    en: 'Your profile does not have permission for this module.',
    fr: 'Votre profil n’a pas la permission d’accéder à ce module.',
  },
  'O sistema externo manda': {
    en: 'The external system wins',
    fr: 'Le système externe fait foi',
  },
  'O token atual de «{name}» deixa de funcionar e o relógio tem de ser reconfigurado.':
    {
      en: 'The current token of “{name}” stops working and the clock must be reconfigured.',
      fr: 'Le jeton actuel de « {name} » cesse de fonctionner et la pointeuse doit être reconfigurée.',
    },
  'O total a débito é diferente do total a crédito. Verifique a folha.': {
    en: 'The debit total differs from the credit total. Check the payroll.',
    fr: 'Le total au débit diffère du total au crédit. Vérifiez la paie.',
  },
  Offline: { en: 'Offline', fr: 'Hors ligne' },
  Online: { en: 'Online', fr: 'En ligne' },
  'Os e-mails continuam a sair pelo servidor atual. Configure um fornecedor para usar o seu próprio canal.':
    {
      en: 'Emails still go out through the current server. Configure a provider to use your own channel.',
      fr: 'Les e-mails continuent de partir par le serveur actuel. Configurez un fournisseur pour utiliser votre propre canal.',
    },
  'Os lançamentos de {period} seguem para o conector «{name}». Cada folha só pode ser enviada uma vez.':
    {
      en: 'The postings for {period} go to connector “{name}”. Each payroll can only be sent once.',
      fr: 'Les écritures de {period} partent vers le connecteur « {name} ». Chaque paie ne peut être envoyée qu’une fois.',
    },
  'Os módulos do INNOVA nunca falam com sistemas externos diretamente: passam sempre por estes conectores.':
    {
      en: 'INNOVA modules never talk to external systems directly: they always go through these connectors.',
      fr: 'Les modules d’INNOVA ne communiquent jamais directement avec des systèmes externes : ils passent toujours par ces connecteurs.',
    },
  'Os sistemas externos enviam resultados para POST /public-api/lms/results (ou /public-api/lms/xapi) com uma chave de API com permissão de escrita.':
    {
      en: 'External systems send results to POST /public-api/lms/results (or /public-api/lms/xapi) with an API key that has write permission.',
      fr: 'Les systèmes externes envoient les résultats vers POST /public-api/lms/results (ou /public-api/lms/xapi) avec une clé API ayant la permission d’écriture.',
    },
  'Os webhooks são assinados com HMAC SHA-256 e repetidos com espera crescente.':
    {
      en: 'Webhooks are signed with HMAC SHA-256 and retried with increasing delays.',
      fr: 'Les webhooks sont signés en HMAC SHA-256 et réessayés avec des délais croissants.',
    },
  'Outra marca': { en: 'Other brand', fr: 'Autre marque' },
  'POST {url} com o cabeçalho X-Device-Token e o corpo {example}': {
    en: 'POST {url} with the X-Device-Token header and the body {example}',
    fr: 'POST {url} avec l’en-tête X-Device-Token et le corps {example}',
  },
  'PULL (o INNOVA consulta)': {
    en: 'PULL (INNOVA polls)',
    fr: 'PULL (INNOVA interroge)',
  },
  'PUSH (o relógio envia)': {
    en: 'PUSH (the clock sends)',
    fr: 'PUSH (la pointeuse envoie)',
  },
  Pagamentos: { en: 'Payments', fr: 'Paiements' },
  'Pagamentos por aprovar/enviar': {
    en: 'Payments to approve/send',
    fr: 'Paiements à approuver/envoyer',
  },
  Pago: { en: 'Paid', fr: 'Payé' },
  Painel: { en: 'Dashboard', fr: 'Tableau de bord' },
  'Palavra-passe': { en: 'Password', fr: 'Mot de passe' },
  Para: { en: 'To', fr: 'À' },
  Parcial: { en: 'Partial', fr: 'Partiel' },
  Pedidos: { en: 'Requests', fr: 'Requêtes' },
  'Pedidos acima do limite recebem HTTP 429 com o cabeçalho Retry-After.': {
    en: 'Requests above the limit receive HTTP 429 with the Retry-After header.',
    fr: 'Les requêtes au-delà de la limite reçoivent HTTP 429 avec l’en-tête Retry-After.',
  },
  'Pedidos autenticados por chave. Só se guarda o método, a rota, o estado e a duração.':
    {
      en: 'Key-authenticated requests. Only the method, route, status and duration are stored.',
      fr: 'Requêtes authentifiées par clé. Seuls la méthode, la route, le statut et la durée sont conservés.',
    },
  'Pedidos por dia': { en: 'Requests per day', fr: 'Requêtes par jour' },
  'Pelo menos 2 letras': { en: 'At least 2 letters', fr: 'Au moins 2 lettres' },
  Pendente: { en: 'Pending', fr: 'En attente' },
  Período: { en: 'Period', fr: 'Période' },
  'Pessoas ligadas': { en: 'Connected people', fr: 'Personnes connectées' },
  'Por enviar': { en: 'To send', fr: 'À envoyer' },
  'Por mapear': { en: 'To map', fr: 'À faire correspondre' },
  Porta: { en: 'Port', fr: 'Port' },
  'Preencha a entidade e os dois identificadores.': {
    en: 'Fill in the entity and both identifiers.',
    fr: 'Renseignez l’entité et les deux identifiants.',
  },
  'Preparou este lote, por isso outra pessoa tem de o aprovar.': {
    en: 'You prepared this batch, so someone else has to approve it.',
    fr: 'Vous avez préparé ce lot ; une autre personne doit donc l’approuver.',
  },
  'Procurar colaborador': {
    en: 'Search employee',
    fr: 'Rechercher un collaborateur',
  },
  'Pré-visualizar': { en: 'Preview', fr: 'Aperçu' },
  'Próxima tentativa: {when}': {
    en: 'Next attempt: {when}',
    fr: 'Prochaine tentative : {when}',
  },
  Quando: { en: 'When', fr: 'Quand' },
  'Quando houver envios ou receções de dados, aparecem aqui.': {
    en: 'When data is sent or received, it shows up here.',
    fr: 'Quand des données seront envoyées ou reçues, elles apparaîtront ici.',
  },
  'Quem prepara um lote não o pode aprovar.': {
    en: 'Whoever prepares a batch cannot approve it.',
    fr: 'Celui qui prépare un lot ne peut pas l’approuver.',
  },
  Rascunho: { en: 'Draft', fr: 'Brouillon' },
  'Reaplicar resultados': {
    en: 'Reapply results',
    fr: 'Réappliquer les résultats',
  },
  'Recebe conclusões e notas de plataformas externas (Moodle, conteúdos de bibliotecas) por REST ou declarações xAPI.':
    {
      en: 'Receives completions and scores from external platforms (Moodle, library content) via REST or xAPI statements.',
      fr: 'Reçoit les réussites et notes de plateformes externes (Moodle, contenus de bibliothèques) par REST ou déclarations xAPI.',
    },
  Receção: { en: 'Receive', fr: 'Réception' },
  'Receção de marcações por HTTPS com token por dispositivo (ZKTeco, Hikvision, Suprema ou agente local).':
    {
      en: 'Receives punches over HTTPS with a per-device token (ZKTeco, Hikvision, Suprema or local agent).',
      fr: 'Réception des pointages en HTTPS avec un jeton par appareil (ZKTeco, Hikvision, Suprema ou agent local).',
    },
  Reenviar: { en: 'Resend', fr: 'Renvoyer' },
  'Reenvio agendado.': { en: 'Resend scheduled.', fr: 'Renvoi programmé.' },
  Referência: { en: 'Reference', fr: 'Référence' },
  'Referência (opcional)': {
    en: 'Reference (optional)',
    fr: 'Référence (facultatif)',
  },
  'Registe o primeiro relógio para receber marcações automáticas.': {
    en: 'Register the first clock to receive punches automatically.',
    fr: 'Enregistrez la première pointeuse pour recevoir les pointages automatiquement.',
  },
  Registos: { en: 'Records', fr: 'Enregistrements' },
  'Registos de assiduidade por mês e estado.': {
    en: 'Attendance records by month and status.',
    fr: 'Enregistrements d’assiduité par mois et statut.',
  },
  Rejeitado: { en: 'Rejected', fr: 'Rejeté' },
  Relógio: { en: 'Clock', fr: 'Pointeuse' },
  Relógios: { en: 'Clocks', fr: 'Pointeuses' },
  'Relógios de ponto': { en: 'Time clocks', fr: 'Pointeuses' },
  'Relógios de ponto (PUSH / agente local)': {
    en: 'Time clocks (PUSH / local agent)',
    fr: 'Pointeuses (PUSH / agent local)',
  },
  'Relógios offline': { en: 'Clocks offline', fr: 'Pointeuses hors ligne' },
  Remetente: { en: 'Sender', fr: 'Expéditeur' },
  Remover: { en: 'Remove', fr: 'Retirer' },
  'Repetir só os falhados': {
    en: 'Retry only the failed ones',
    fr: 'Réessayer seulement les échecs',
  },
  'Repetir tudo': { en: 'Retry all', fr: 'Tout réessayer' },
  Reprovado: { en: 'Failed', fr: 'Échec' },
  Resolver: { en: 'Resolve', fr: 'Résoudre' },
  Resolvido: { en: 'Resolved', fr: 'Résolu' },
  Resultado: { en: 'Result', fr: 'Résultat' },
  Resultados: { en: 'Results', fr: 'Résultats' },
  'Resultados de LMS': { en: 'LMS results', fr: 'Résultats du LMS' },
  'Resultados de LMS externo (REST/xAPI)': {
    en: 'External LMS results (REST/xAPI)',
    fr: 'Résultats de LMS externe (REST/xAPI)',
  },
  'Resultados recebidos': { en: 'Results received', fr: 'Résultats reçus' },
  Resumo: { en: 'Summary', fr: 'Résumé' },
  'Retorno do banco': { en: 'Bank return file', fr: 'Retour de la banque' },
  'Retorno importado': { en: 'Return file imported', fr: 'Retour importé' },
  'Retorno: CSV com as colunas referencia, estado (PAGO/REJEITADO) e motivo.': {
    en: 'Return file: CSV with the columns referencia, estado (PAGO/REJEITADO) and motivo.',
    fr: 'Retour : CSV avec les colonnes referencia, estado (PAGO/REJEITADO) et motivo.',
  },
  'Revisão manual': { en: 'Manual review', fr: 'Révision manuelle' },
  Revogar: { en: 'Revoke', fr: 'Révoquer' },
  'Revogar ligação?': {
    en: 'Revoke connection?',
    fr: 'Révoquer la connexion ?',
  },
  Rota: { en: 'Route', fr: 'Route' },
  'Rubricas → contas': { en: 'Items → accounts', fr: 'Rubriques → comptes' },
  'Se houver conflito de dados': {
    en: 'If data conflicts',
    fr: 'En cas de conflit de données',
  },
  'Sem LMS externo configurado': {
    en: 'No external LMS configured',
    fr: 'Aucun LMS externe configuré',
  },
  'Sem acesso às Integrações': {
    en: 'No access to Integrations',
    fr: 'Pas d’accès aux Intégrations',
  },
  'Sem associações.': { en: 'No links.', fr: 'Aucune association.' },
  'Sem canal de e-mail configurado': {
    en: 'No email channel configured',
    fr: 'Aucun canal e-mail configuré',
  },
  'Sem conector ERP ativo': {
    en: 'No active ERP connector',
    fr: 'Aucun connecteur ERP actif',
  },
  'Sem conector bancário ativo': {
    en: 'No active bank connector',
    fr: 'Aucun connecteur bancaire actif',
  },
  'Sem conectores configurados': {
    en: 'No connectors configured',
    fr: 'Aucun connecteur configuré',
  },
  'Sem correspondência': { en: 'No match', fr: 'Sans correspondance' },
  'Sem dados para este dataset.': {
    en: 'No data for this dataset.',
    fr: 'Aucune donnée pour ce jeu de données.',
  },
  'Sem entregas registadas.': {
    en: 'No deliveries recorded.',
    fr: 'Aucune livraison enregistrée.',
  },
  'Sem mapeamentos para este conector.': {
    en: 'No mappings for this connector.',
    fr: 'Aucune correspondance pour ce connecteur.',
  },
  'Sem pedidos neste período.': {
    en: 'No requests in this period.',
    fr: 'Aucune requête sur cette période.',
  },
  'Sem relógios registados': {
    en: 'No clocks registered',
    fr: 'Aucune pointeuse enregistrée',
  },
  'Sem resultados.': { en: 'No results.', fr: 'Aucun résultat.' },
  'Sem sincronizações': {
    en: 'No synchronisations',
    fr: 'Aucune synchronisation',
  },
  Separador: { en: 'Separator', fr: 'Séparateur' },
  'Separador decimal': { en: 'Decimal separator', fr: 'Séparateur décimal' },
  Servidor: { en: 'Server', fr: 'Serveur' },
  'Servidor SMTP próprio da empresa.': {
    en: 'The company’s own SMTP server.',
    fr: 'Serveur SMTP propre à l’entreprise.',
  },
  'Servidor padrão': { en: 'Default server', fr: 'Serveur par défaut' },
  Sim: { en: 'Yes', fr: 'Oui' },
  'Sincronizar a cada (minutos, opcional)': {
    en: 'Synchronise every (minutes, optional)',
    fr: 'Synchroniser toutes les (minutes, facultatif)',
  },
  Sincronização: { en: 'Synchronisation', fr: 'Synchronisation' },
  'Sincronização por conta Google.': {
    en: 'Synchronisation through a Google account.',
    fr: 'Synchronisation via un compte Google.',
  },
  'Sincronização por conta Microsoft.': {
    en: 'Synchronisation through a Microsoft account.',
    fr: 'Synchronisation via un compte Microsoft.',
  },
  'Sincronização repetida.': {
    en: 'Synchronisation retried.',
    fr: 'Synchronisation relancée.',
  },
  'Sincronizações com erro (7 dias)': {
    en: 'Synchronisations with errors (7 days)',
    fr: 'Synchronisations en erreur (7 jours)',
  },
  'Subscrição por URL privado em Google Calendar, Outlook ou Apple Calendar (sincronização unidirecional INNOVA → calendário).':
    {
      en: 'Subscription through a private URL in Google Calendar, Outlook or Apple Calendar (one-way sync INNOVA → calendar).',
      fr: 'Abonnement par URL privée dans Google Calendar, Outlook ou Apple Calendar (synchronisation à sens unique INNOVA → calendrier).',
    },
  Suprimido: { en: 'Suppressed', fr: 'Supprimé' },
  Suprimir: { en: 'Suppress', fr: 'Supprimer' },
  'Só folhas aprovadas ou publicadas geram lançamentos.': {
    en: 'Only approved or published payrolls generate postings.',
    fr: 'Seules les paies approuvées ou publiées génèrent des écritures.',
  },
  'Só sem correspondência': {
    en: 'Only without a match',
    fr: 'Seulement sans correspondance',
  },
  'Só são expostos dados agregados da sua empresa; cada leitura fica registada na auditoria.':
    {
      en: 'Only aggregated data from your company is exposed; every read is recorded in the audit trail.',
      fr: 'Seules les données agrégées de votre entreprise sont exposées ; chaque lecture est consignée dans l’audit.',
    },
  'TLS direto (porta 465)': {
    en: 'Direct TLS (port 465)',
    fr: 'TLS direct (port 465)',
  },
  'Taxa de conclusão (%)': {
    en: 'Completion rate (%)',
    fr: 'Taux de réussite (%)',
  },
  'Testar ligação': { en: 'Test connection', fr: 'Tester la connexion' },
  'Teste a ligação antes de ativar.': {
    en: 'Test the connection before activating.',
    fr: 'Testez la connexion avant d’activer.',
  },
  Tipo: { en: 'Type', fr: 'Type' },
  'Todas as categorias': { en: 'All categories', fr: 'Toutes les catégories' },
  'Todos os conectores': { en: 'All connectors', fr: 'Tous les connecteurs' },
  'Todos os estados': { en: 'All statuses', fr: 'Tous les statuts' },
  'Token copiado.': { en: 'Token copied.', fr: 'Jeton copié.' },
  'Token de acesso': { en: 'Access token', fr: 'Jeton d’accès' },
  'Token do dispositivo': { en: 'Device token', fr: 'Jeton de l’appareil' },
  'Totais de cada folha por período (sem dados individuais).': {
    en: 'Totals of each payroll per period (no individual data).',
    fr: 'Totaux de chaque paie par période (sans données individuelles).',
  },
  Total: { en: 'Total', fr: 'Total' },
  'Tudo associado.': { en: 'Everything is linked.', fr: 'Tout est associé.' },
  'URL copiado.': { en: 'URL copied.', fr: 'URL copiée.' },
  'URL do calendário': { en: 'Calendar URL', fr: 'URL du calendrier' },
  'URL do endpoint': { en: 'Endpoint URL', fr: 'URL du point d’accès' },
  'Usadas nos últimos 7 dias': {
    en: 'Used in the last 7 days',
    fr: 'Utilisées ces 7 derniers jours',
  },
  'Uso da API pública': {
    en: 'Public API usage',
    fr: 'Utilisation de l’API publique',
  },
  Utilizador: { en: 'User', fr: 'Utilisateur' },
  'Utilizador externo sem correspondência': {
    en: 'External user without a match',
    fr: 'Utilisateur externe sans correspondance',
  },
  Valor: { en: 'Amount', fr: 'Montant' },
  'Valor líquido nulo': { en: 'Net amount is zero', fr: 'Montant net nul' },
  'Ver conectores': { en: 'View connectors', fr: 'Voir les connecteurs' },
  'Verificação de domínio': {
    en: 'Domain verification',
    fr: 'Vérification du domaine',
  },
  'Webhooks ativos': { en: 'Active webhooks', fr: 'Webhooks actifs' },
  'ainda não usada': { en: 'not used yet', fr: 'pas encore utilisée' },
  'com sucesso': { en: 'successfully', fr: 'avec succès' },
  'criada em {when}': { en: 'created on {when}', fr: 'créée le {when}' },
  envio: { en: 'send', fr: 'envoi' },
  falhou: { en: 'failed', fr: 'échoué' },
  receção: { en: 'receive', fr: 'réception' },
  'usada em {when}': { en: 'used on {when}', fr: 'utilisée le {when}' },
  'v=spf1 include:<fornecedor> ~all': {
    en: 'v=spf1 include:<provider> ~all',
    fr: 'v=spf1 include:<fournisseur> ~all',
  },
  '{calls} pedidos, {err} com erro, duração média {ms} ms.': {
    en: '{calls} requests, {err} with errors, average duration {ms} ms.',
    fr: '{calls} requêtes, {err} en erreur, durée moyenne {ms} ms.',
  },
  '{m} de {c} resultado(s) reaplicado(s).': {
    en: '{m} of {c} result(s) reapplied.',
    fr: '{m} sur {c} résultat(s) réappliqué(s).',
  },
  '{n} conector(es) foram suspensos por falhas repetidas. Verifique as credenciais e teste a ligação.':
    {
      en: '{n} connector(s) were suspended after repeated failures. Check the credentials and test the connection.',
      fr: '{n} connecteur(s) ont été suspendus après des échecs répétés. Vérifiez les identifiants et testez la connexion.',
    },
  '{n} erro(s)': { en: '{n} error(s)', fr: '{n} erreur(s)' },
  '{n} marcação(ões) de relógios aguardam correspondência com um colaborador.':
    {
      en: '{n} clock punch(es) are waiting to be linked to an employee.',
      fr: '{n} pointage(s) de pointeuses attendent d’être associés à un collaborateur.',
    },
  '{n} pagamento(s)': { en: '{n} payment(s)', fr: '{n} paiement(s)' },
  '{n} tentativa(s)': { en: '{n} attempt(s)', fr: '{n} tentative(s)' },
  '{n} utilizador(es) externo(s) sem correspondência: {list}': {
    en: '{n} external user(s) without a match: {list}',
    fr: '{n} utilisateur(s) externe(s) sans correspondance : {list}',
  },
  '{ok} de {total} itens com sucesso; {err} com erro.': {
    en: '{ok} of {total} items succeeded; {err} with errors.',
    fr: '{ok} éléments sur {total} réussis ; {err} en erreur.',
  },
  '{paid} pago(s), {rej} rejeitado(s), {pend} pendente(s).': {
    en: '{paid} paid, {rej} rejected, {pend} pending.',
    fr: '{paid} payé(s), {rej} rejeté(s), {pend} en attente.',
  },
  '«{name}» deixa de ser usado até ser ativado outra vez.': {
    en: '“{name}” stops being used until it is activated again.',
    fr: '« {name} » n’est plus utilisé jusqu’à sa réactivation.',
  },
  '«{name}» e os seus mapeamentos serão eliminados.': {
    en: '“{name}” and its mappings will be deleted.',
    fr: '« {name} » et ses correspondances seront supprimés.',
  },
  Última: { en: 'Last', fr: 'Dernier' },
  'Última sincronização': {
    en: 'Last synchronisation',
    fr: 'Dernière synchronisation',
  },
  'Último contacto': { en: 'Last contact', fr: 'Dernier contact' },
  'Último teste: {when} — {result}': {
    en: 'Last test: {when} — {result}',
    fr: 'Dernier test : {when} — {result}',
  },
  '— Escolher conector —': {
    en: '— Choose connector —',
    fr: '— Choisir un connecteur —',
  },
  '— Escolher webhook —': {
    en: '— Choose webhook —',
    fr: '— Choisir un webhook —',
  },
  '— Escolher —': { en: '— Choose —', fr: '— Choisir —' },
  '•••••• (deixe vazio para manter)': {
    en: '•••••• (leave empty to keep)',
    fr: '•••••• (laisser vide pour conserver)',
  },
  Dispositivo: { en: 'Device', fr: 'Appareil' },
  Ligação: { en: 'Connection', fr: 'Connexion' },
};
