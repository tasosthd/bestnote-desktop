(() => {
'use strict';

const NK = 'notes.v1', SK = 'notes.settings.v1';
const DEF = {
  theme: 'system', accent: '#ebb800', font: 'system', fontSize: 16, lineHeight: 1.6,
  radius: 14, density: 'comfortable', layout: 'list', animations: true,
  lang: 'en', folders: '[]', autosave: true, confirmDelete: true, sort: 'updated', wordCount: false, spellcheck: true
};
const APPEARANCE = ['theme', 'accent', 'font', 'fontSize', 'lineHeight', 'radius', 'density', 'layout', 'animations'];
const FONTS = {
  system: 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',
  serif: 'Georgia,"Times New Roman",serif',
  mono: 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace',
  rounded: 'ui-rounded,"SF Pro Rounded",Nunito,"Segoe UI",system-ui,sans-serif'
};
const ACCENTS = ['#ebb800', '#f97316', '#ef4444', '#ec4899', '#8b5cf6', '#10b981', '#0ea5e9', '#3a3a3c'];
const OLD_ACCENTS = ['#6366f1', '#111827', '#f5b301', '#f59e0b', '#f59f0a', '#fbbf24', '#eab308'];   // retired defaults (indigo / navy)

const T = {
  en: {
    'nav.notes': 'Notes', 'nav.settings': 'Settings', 'nav.appearance': 'Appearance',
    search: 'Search notes…', new: 'New note', untitled: 'Untitled',
    empty: 'Pick a note or create a new one.', emptyList: 'No notes yet. Hit + to start.', noResults: 'Nothing found.',
    titlePh: 'Title', bodyPh: 'Start writing…', saved: 'Saved', unsaved: 'Unsaved changes', save: 'Save',
    words: 'words', chars: 'chars', pin: 'Pin', delete: 'Delete', back: 'Back',
    confirmDelete: 'Delete this note?', deleted: 'Note deleted',
    'settings.title': 'Settings', 'settings.sub': 'Control how Notes behaves.',
    's.general': 'General', 's.editor': 'Editor', 's.data': 'Your data',
    's.language': 'Language', 's.language.d': 'Interface language',
    's.autosave': 'Autosave', 's.autosave.d': 'Save while you type',
    's.confirm': 'Confirm before delete', 's.confirm.d': 'Ask before removing a note',
    's.sort': 'Sort notes by', 's.sort.d': 'Pinned notes always stay on top',
    'sort.updated': 'Last edited', 'sort.created': 'Created', 'sort.title': 'Title',
    's.words': 'Word count', 's.words.d': 'Show counter under the editor',
    's.spell': 'Spellcheck', 's.spell.d': 'Underline typos while writing',
    's.dataD': 'Notes live in this browser. Export a backup anytime.',
    export: 'Export backup', import: 'Import backup', clear: 'Delete all notes',
    'clear.confirm': "Delete ALL notes? This can't be undone.",
    imported: 'Imported {n} notes', exported: 'Backup downloaded', importFail: 'Invalid backup file', cleared: 'All notes deleted',
    'a.title': 'Appearance', 'a.sub': 'Make it yours. Changes apply instantly.', 'a.preview': 'Live preview',
    'preview.title': 'Your note, your style', 'preview.body': 'This is how text will look in the editor.', 'preview.btn': 'Button',
    'a.theme': 'Theme', 'theme.light': 'Light', 'theme.dark': 'Dark', 'theme.system': 'System',
    'a.accent': 'Accent color', 'a.accent.custom': 'Custom color',
    'a.font': 'Font', 'font.system': 'System', 'font.serif': 'Serif', 'font.mono': 'Mono', 'font.rounded': 'Rounded',
    'a.size': 'Text size', 'a.lh': 'Line spacing', 'a.radius': 'Corner roundness',
    'a.density': 'Density', 'density.comfortable': 'Comfortable', 'density.compact': 'Compact',
    'a.layout': 'Notes layout', 'layout.list': 'List', 'layout.grid': 'Grid',
    'a.anim': 'Animations', 'a.anim.d': 'Smooth transitions', 'a.reset': 'Reset appearance', 'reset.done': 'Appearance reset',
    'auth.login': 'Log in', 'auth.signup': 'Sign up', 'auth.name': 'Name', 'auth.email': 'Email', 'auth.password': 'Password (min 8 characters)',
    'auth.submitLogin': 'Log in', 'auth.submitSignup': 'Create account', 'auth.guest': 'Continue without account',
    'err.invalid_email': 'Enter a valid email.', 'err.weak_password': 'Password must be 8–200 characters.', 'err.email_taken': 'That email is already registered.',
    'err.bad_credentials': 'Wrong email or password.', 'err.rate_limited': 'Too many attempts. Try again later.', 'err.network': 'No connection. Try again.', 'err.generic': 'Something went wrong. Try again.',
    's.account': 'Account', 'acct.signedInAs': 'Signed in as {email}', 'acct.guestD': 'You are using Notes as a guest. Sign in to sync across all your devices.',
    'acct.signin': 'Sign in / Sign up', 'acct.logout': 'Log out', 'acct.delete': 'Delete account',
    'acct.delete.confirm': 'Permanently delete your account and ALL your notes?', 'acct.delete.pw': 'Enter your password to confirm:',
    offline: 'Offline. Will sync when you are back.', welcomeBack: 'Welcome, {name}',
    'share.title': 'Share', 'share.share': 'Share…', 'share.copy': 'Copy text', 'share.copied': 'Copied', 'pin.pin': 'Pin note', 'pin.unpin': 'Unpin note', 'fmt.table': 'Table',
    'folder.all': 'All Notes', 'folder.notes': 'Notes', 'folder.trash': 'Recently Deleted', 'folder.new': 'New Folder', 'folder.toggle': 'Show or hide folders',
    'folder.prompt': 'Folder name:', 'folder.rename': 'Rename', 'folder.delete': 'Delete folder', 'folder.move': 'Move to folder',
    'folder.deleteConfirm': 'Delete this folder? Its notes move to Recently Deleted.',
    recover: 'Recover', confirmPerm: 'Delete this note forever?', moved: 'Moved', 'pay.title': 'Notes Pro', 'pay.f1': 'Unlimited notes', 'pay.f2': 'Image and file attachments', 'pay.f3': 'Locked notes with a password', 'pay.f4': 'Share by link, view or edit', 'pay.go': 'Upgrade to Pro', 'pay.later': 'Not now', 'pay.why.limit': 'You reached the free limit of {n} notes.', 'pay.why.att': 'Attachments are a Pro feature.', 'pay.why.lock': 'Locked notes are a Pro feature.', 'pay.why.share': 'Sharing by link is a Pro feature.', 'pay.why.gen': 'Unlock everything with Pro.', 'pay.free': 'Free', 'pay.pro': 'Pro', 'pay.upgrade': 'Upgrade', 'pay.manage': 'Manage subscription', 'pay.plan': 'Plan', 'pay.thanks': 'Welcome to Pro!', 'pay.pending': 'Payment received, activating…', 'pay.already': 'You already have Pro', 'sh.item': 'Share link…', 'sh.title': 'Share this note', 'sh.off': 'Not shared', 'sh.view': 'Anyone with the link can view', 'sh.edit': 'Anyone with the link can edit', 'sh.copy': 'Copy link', 'sh.done': 'Done', 'sh.hint': 'Edits by others replace the note, last change wins.', 'lock.item': 'Lock note…', 'lock.now': 'Lock now', 'lock.remove': 'Remove lock', 'lock.locked': 'Locked note', 'lock.set': 'Set a password for this note', 'lock.ok': 'Lock', 'lock.unlock': 'Unlock', 'lock.short': 'At least 4 characters', 'lock.mismatch': 'Passwords do not match', 'lock.wrong': 'Wrong password', 'lock.done': 'Note locked', 'lock.removed': 'Lock removed', 'lock.title': 'This note is locked', 'lock.hint': 'Enter the password to view it. If you forget it, the note cannot be recovered.', 'lock.pwph': 'Password', 'lock.cancel': 'Cancel', 'lock.again': 'Repeat password', 'att.title': 'Attach', 'att.signin': 'Sign in to attach files', 'att.big': 'File too large (max 8 MB)', 'att.up': 'Uploading…', 'grp.pinned': 'Pinned', 'grp.today': 'Today', 'grp.week': 'Previous 7 Days', 'grp.month': 'Previous 30 Days', movedTrash: 'Moved to Recently Deleted', recovered: 'Note recovered',
    emptyTrash: 'Nothing in Recently Deleted. Notes stay here for 30 days.', yesterday: 'Yesterday',
    'fmt.format': 'Format', 'fmt.bold': 'Bold', 'fmt.italic': 'Italic', 'fmt.underline': 'Underline', 'fmt.strike': 'Strikethrough',
    'fmt.bullets': 'Bulleted list', 'fmt.numbers': 'Numbered list', 'fmt.check': 'Checklist',
    'fmt.title': 'Title', 'fmt.heading': 'Heading', 'fmt.sub': 'Subheading', 'fmt.body': 'Body', 'fmt.mono': 'Monospaced',
    'welcome.title': 'Welcome to Notes',
    'welcome.body': 'Fast. Private. Yours.\n\n• Format text, make checklists, pin and search notes\n• Settings → language, autosave, backups\n• Appearance → theme, accent, fonts, layout\n\nDelete this note and start writing.'
  },
  el: {
    'nav.notes': 'Σημειώσεις', 'nav.settings': 'Ρυθμίσεις', 'nav.appearance': 'Εμφάνιση',
    search: 'Αναζήτηση σημειώσεων…', new: 'Νέα σημείωση', untitled: 'Χωρίς τίτλο',
    empty: 'Διάλεξε μια σημείωση ή φτιάξε νέα.', emptyList: 'Καμία σημείωση ακόμα. Πάτα + για να ξεκινήσεις.', noResults: 'Δεν βρέθηκε τίποτα.',
    titlePh: 'Τίτλος', bodyPh: 'Ξεκίνα να γράφεις…', saved: 'Αποθηκεύτηκε', unsaved: 'Μη αποθηκευμένες αλλαγές', save: 'Αποθήκευση',
    words: 'λέξεις', chars: 'χαρ.', pin: 'Καρφίτσωμα', delete: 'Διαγραφή', back: 'Πίσω',
    confirmDelete: 'Να διαγραφεί η σημείωση;', deleted: 'Η σημείωση διαγράφηκε',
    'settings.title': 'Ρυθμίσεις', 'settings.sub': 'Ρύθμισε πώς λειτουργούν οι Σημειώσεις.',
    's.general': 'Γενικά', 's.editor': 'Επεξεργαστής', 's.data': 'Τα δεδομένα σου',
    's.language': 'Γλώσσα', 's.language.d': 'Γλώσσα διεπαφής',
    's.autosave': 'Αυτόματη αποθήκευση', 's.autosave.d': 'Αποθήκευση καθώς γράφεις',
    's.confirm': 'Επιβεβαίωση πριν τη διαγραφή', 's.confirm.d': 'Ερώτηση πριν σβηστεί μια σημείωση',
    's.sort': 'Ταξινόμηση κατά', 's.sort.d': 'Οι καρφιτσωμένες μένουν πάντα πάνω',
    'sort.updated': 'Τελευταία επεξεργασία', 'sort.created': 'Δημιουργία', 'sort.title': 'Τίτλο',
    's.words': 'Μέτρηση λέξεων', 's.words.d': 'Μετρητής κάτω από το κείμενο',
    's.spell': 'Ορθογραφικός έλεγχος', 's.spell.d': 'Υπογράμμιση λαθών καθώς γράφεις',
    's.dataD': 'Οι σημειώσεις μένουν σε αυτόν τον browser. Κάνε backup όποτε θες.',
    export: 'Εξαγωγή backup', import: 'Εισαγωγή backup', clear: 'Διαγραφή όλων',
    'clear.confirm': 'Διαγραφή ΟΛΩΝ των σημειώσεων; Δεν αναιρείται.',
    imported: 'Εισήχθησαν {n} σημειώσεις', exported: 'Το backup κατέβηκε', importFail: 'Μη έγκυρο αρχείο backup', cleared: 'Όλες οι σημειώσεις διαγράφηκαν',
    'a.title': 'Εμφάνιση', 'a.sub': 'Κάν’ το δικό σου. Οι αλλαγές εφαρμόζονται άμεσα.', 'a.preview': 'Ζωντανή προεπισκόπηση',
    'preview.title': 'Η σημείωσή σου, το στιλ σου', 'preview.body': 'Έτσι θα φαίνεται το κείμενο στον επεξεργαστή.', 'preview.btn': 'Κουμπί',
    'a.theme': 'Θέμα', 'theme.light': 'Φωτεινό', 'theme.dark': 'Σκούρο', 'theme.system': 'Σύστημα',
    'a.accent': 'Χρώμα έμφασης', 'a.accent.custom': 'Προσαρμοσμένο χρώμα',
    'a.font': 'Γραμματοσειρά', 'font.system': 'Σύστημα', 'font.serif': 'Serif', 'font.mono': 'Mono', 'font.rounded': 'Στρογγυλή',
    'a.size': 'Μέγεθος κειμένου', 'a.lh': 'Διάστιχο', 'a.radius': 'Στρογγυλεμένες γωνίες',
    'a.density': 'Πυκνότητα', 'density.comfortable': 'Άνετη', 'density.compact': 'Συμπαγής',
    'a.layout': 'Διάταξη σημειώσεων', 'layout.list': 'Λίστα', 'layout.grid': 'Πλέγμα',
    'a.anim': 'Κινούμενα εφέ', 'a.anim.d': 'Ομαλές μεταβάσεις', 'a.reset': 'Επαναφορά εμφάνισης', 'reset.done': 'Η εμφάνιση επαναφέρθηκε',
    'auth.login': 'Σύνδεση', 'auth.signup': 'Εγγραφή', 'auth.name': 'Όνομα', 'auth.email': 'Email', 'auth.password': 'Κωδικός (τουλάχιστον 8 χαρακτήρες)',
    'auth.submitLogin': 'Σύνδεση', 'auth.submitSignup': 'Δημιουργία λογαριασμού', 'auth.guest': 'Συνέχεια χωρίς λογαριασμό',
    'err.invalid_email': 'Βάλε έγκυρο email.', 'err.weak_password': 'Ο κωδικός πρέπει να έχει 8–200 χαρακτήρες.', 'err.email_taken': 'Αυτό το email είναι ήδη εγγεγραμμένο.',
    'err.bad_credentials': 'Λάθος email ή κωδικός.', 'err.rate_limited': 'Πολλές προσπάθειες. Δοκίμασε αργότερα.', 'err.network': 'Δεν υπάρχει σύνδεση. Δοκίμασε ξανά.', 'err.generic': 'Κάτι πήγε στραβά. Δοκίμασε ξανά.',
    's.account': 'Λογαριασμός', 'acct.signedInAs': 'Συνδεδεμένος ως {email}', 'acct.guestD': 'Χρησιμοποιείς τις Σημειώσεις ως επισκέπτης. Συνδέσου για συγχρονισμό σε όλες τις συσκευές σου.',
    'acct.signin': 'Σύνδεση / Εγγραφή', 'acct.logout': 'Αποσύνδεση', 'acct.delete': 'Διαγραφή λογαριασμού',
    'acct.delete.confirm': 'Οριστική διαγραφή του λογαριασμού και ΟΛΩΝ των σημειώσεων;', 'acct.delete.pw': 'Γράψε τον κωδικό σου για επιβεβαίωση:',
    offline: 'Εκτός σύνδεσης. Θα συγχρονιστεί όταν επανέλθεις.', welcomeBack: 'Καλώς ήρθες, {name}',
    'share.title': 'Κοινοποίηση', 'share.share': 'Κοινοποίηση…', 'share.copy': 'Αντιγραφή κειμένου', 'share.copied': 'Αντιγράφηκε', 'pin.pin': 'Καρφίτσωμα σημείωσης', 'pin.unpin': 'Ξεκαρφίτσωμα σημείωσης', 'fmt.table': 'Πίνακας',
    'folder.all': 'Όλες οι σημειώσεις', 'folder.notes': 'Σημειώσεις', 'folder.trash': 'Πρόσφατα διαγραμμένα', 'folder.new': 'Νέος φάκελος', 'folder.toggle': 'Εμφάνιση ή απόκρυψη φακέλων',
    'folder.prompt': 'Όνομα φακέλου:', 'folder.rename': 'Μετονομασία', 'folder.delete': 'Διαγραφή φακέλου', 'folder.move': 'Μετακίνηση σε φάκελο',
    'folder.deleteConfirm': 'Διαγραφή φακέλου; Οι σημειώσεις του πάνε στα Πρόσφατα διαγραμμένα.',
    recover: 'Επαναφορά', confirmPerm: 'Οριστική διαγραφή της σημείωσης;', moved: 'Μετακινήθηκε', 'pay.title': 'Notes Pro', 'pay.f1': 'Απεριόριστες σημειώσεις', 'pay.f2': 'Συνημμένες εικόνες και αρχεία', 'pay.f3': 'Κλειδωμένες σημειώσεις με κωδικό', 'pay.f4': 'Κοινοποίηση με σύνδεσμο, προβολή ή επεξεργασία', 'pay.go': 'Αναβάθμιση σε Pro', 'pay.later': 'Όχι τώρα', 'pay.why.limit': 'Έφτασες το δωρεάν όριο των {n} σημειώσεων.', 'pay.why.att': 'Τα συνημμένα είναι δυνατότητα Pro.', 'pay.why.lock': 'Οι κλειδωμένες σημειώσεις είναι δυνατότητα Pro.', 'pay.why.share': 'Η κοινοποίηση με σύνδεσμο είναι δυνατότητα Pro.', 'pay.why.gen': 'Ξεκλείδωσε τα πάντα με το Pro.', 'pay.free': 'Δωρεάν', 'pay.pro': 'Pro', 'pay.upgrade': 'Αναβάθμιση', 'pay.manage': 'Διαχείριση συνδρομής', 'pay.plan': 'Πακέτο', 'pay.thanks': 'Καλώς ήρθες στο Pro!', 'pay.pending': 'Η πληρωμή ελήφθη, ενεργοποιείται…', 'pay.already': 'Έχεις ήδη Pro', 'sh.item': 'Σύνδεσμος κοινοποίησης…', 'sh.title': 'Κοινοποίηση σημείωσης', 'sh.off': 'Δεν κοινοποιείται', 'sh.view': 'Όποιος έχει τον σύνδεσμο βλέπει', 'sh.edit': 'Όποιος έχει τον σύνδεσμο επεξεργάζεται', 'sh.copy': 'Αντιγραφή συνδέσμου', 'sh.done': 'Τέλος', 'sh.hint': 'Οι αλλαγές άλλων αντικαθιστούν τη σημείωση, νικά η τελευταία.', 'lock.item': 'Κλείδωμα σημείωσης…', 'lock.now': 'Κλείδωμα τώρα', 'lock.remove': 'Αφαίρεση κλειδώματος', 'lock.locked': 'Κλειδωμένη σημείωση', 'lock.set': 'Όρισε κωδικό για αυτή τη σημείωση', 'lock.ok': 'Κλείδωμα', 'lock.unlock': 'Ξεκλείδωμα', 'lock.short': 'Τουλάχιστον 4 χαρακτήρες', 'lock.mismatch': 'Οι κωδικοί δεν ταιριάζουν', 'lock.wrong': 'Λάθος κωδικός', 'lock.done': 'Η σημείωση κλειδώθηκε', 'lock.removed': 'Το κλείδωμα αφαιρέθηκε', 'lock.title': 'Η σημείωση είναι κλειδωμένη', 'lock.hint': 'Γράψε τον κωδικό για να τη δεις. Αν τον ξεχάσεις, η σημείωση δεν ανακτάται.', 'lock.pwph': 'Κωδικός', 'lock.cancel': 'Ακύρωση', 'lock.again': 'Επανάληψη κωδικού', 'att.title': 'Συνημμένο', 'att.signin': 'Συνδέσου για συνημμένα', 'att.big': 'Πολύ μεγάλο αρχείο (έως 8 MB)', 'att.up': 'Ανέβασμα…', 'grp.pinned': 'Καρφιτσωμένες', 'grp.today': 'Σήμερα', 'grp.week': 'Προηγούμενες 7 ημέρες', 'grp.month': 'Προηγούμενες 30 ημέρες', movedTrash: 'Μετακινήθηκε στα Πρόσφατα διαγραμμένα', recovered: 'Η σημείωση επανήλθε',
    emptyTrash: 'Τίποτα στα Πρόσφατα διαγραμμένα. Οι σημειώσεις μένουν εδώ 30 ημέρες.', yesterday: 'Χθες',
    'fmt.format': 'Μορφοποίηση', 'fmt.bold': 'Έντονα', 'fmt.italic': 'Πλάγια', 'fmt.underline': 'Υπογράμμιση', 'fmt.strike': 'Διαγράμμιση',
    'fmt.bullets': 'Λίστα με κουκκίδες', 'fmt.numbers': 'Αριθμημένη λίστα', 'fmt.check': 'Λίστα ελέγχου',
    'fmt.title': 'Τίτλος', 'fmt.heading': 'Επικεφαλίδα', 'fmt.sub': 'Υποεπικεφαλίδα', 'fmt.body': 'Κείμενο', 'fmt.mono': 'Μονόσπαστη',
    'welcome.title': 'Καλώς ήρθες στις Σημειώσεις',
    'welcome.body': 'Γρήγορες. Ιδιωτικές. Δικές σου.\n\n• Μορφοποίησε κείμενο, φτιάξε checklists, καρφίτσωσε και ψάξε σημειώσεις\n• Ρυθμίσεις → γλώσσα, αυτόματη αποθήκευση, backup\n• Εμφάνιση → θέμα, χρώμα, γραμματοσειρά, διάταξη\n\nΣβήσε αυτή τη σημείωση και ξεκίνα να γράφεις.'
  }
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const t = k => (T[S.lang] && T[S.lang][k]) || T.en[k] || k;
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { toast('Storage full'); } };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let S = { ...DEF, ...read(SK, {}) };
if (OLD_ACCENTS.includes(S.accent)) { S.accent = DEF.accent; write(SK, S); }
let notes = read(NK, null);
let cur = null, q = '', saveT = null, dirty = false, toastT = null, user = null, setT = null, syncing = false;
const LS_DEL = 'notes.deleted.v1', LS_GUEST = 'notes.guest';

if (!Array.isArray(notes)) {
  notes = [{ id: 'welcome', title: t('welcome.title'), body: t('welcome.body'), color: 0, pinned: true, created: Date.now(), updated: Date.now() }];
  write(NK, notes);
}

const persist = () => write(NK, notes);
const get = () => notes.find(n => n.id === cur);

function contrast(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#fff';
  const n = parseInt(m[1], 16), [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (0.299 * r + 0.587 * g + 0.114 * b) > 160 ? '#111' : '#fff';
}
const isDark = () => S.theme === 'dark' || (S.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);

function apply() {
  const r = document.documentElement, st = r.style, dark = isDark();
  r.dataset.theme = dark ? 'dark' : 'light';
  r.dataset.density = S.density; r.dataset.layout = S.layout; r.dataset.anim = S.animations ? 'on' : 'off';
  r.lang = S.lang;
  st.setProperty('--accent', S.accent); st.setProperty('--on-accent', contrast(S.accent));
  st.setProperty('--font', FONTS[S.font] || FONTS.system);
  st.setProperty('--fs', S.fontSize + 'px'); st.setProperty('--lh', S.lineHeight); st.setProperty('--radius', S.radius + 'px');
  const mc = $('meta[name=theme-color]'); if (mc) mc.content = dark ? '#0a0a0a' : '#ffffff';
  ed.spellcheck = !!S.spellcheck; ed.dataset.ph = t('bodyPh');
  $('#saveBtn').hidden = !!S.autosave;
  $$('[data-i18n]').forEach(e => e.textContent = t(e.dataset.i18n));
  $$('[data-i18n-ph]').forEach(e => e.placeholder = t(e.dataset.i18nPh));
  $$('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); e.setAttribute('aria-label', t(e.dataset.i18nTitle)); });
}

function sync() {
  $$('[data-s]').forEach(el => {
    const v = S[el.dataset.s];
    if (el.matches('.seg')) $$('button', el).forEach(b => b.classList.toggle('on', b.dataset.v === String(v)));
    else if (el.matches('.swatches')) $$('button', el).forEach(b => b.classList.toggle('on', b.dataset.v.toLowerCase() === String(v).toLowerCase()));
    else if (el.type === 'checkbox') el.checked = !!v;
    else el.value = v;
  });
  $$('output[data-o]').forEach(o => { const k = o.dataset.o; o.textContent = k === 'lineHeight' ? Number(S[k]).toFixed(2) : S[k] + 'px'; });
}

function set(k, v) {
  S[k] = v; write(SK, S); apply(); sync(); pushSettings();
  if (['sort', 'layout', 'lang'].includes(k)) { renderList(); paintEditor(); setStatus(!dirty); }
  if (k === 'lang') { paintAccount(); setAuthMode(authMode); }
  if (k === 'lang' || k === 'folders') { renderSide(); renderList(); }
  if (k === 'autosave' && v && dirty) commit();
  if (k === 'wordCount') paintFoot();
}

function bind() {
  $('#swatches').innerHTML = ACCENTS.map(c => `<button type="button" data-v="${c}" style="--sw:${c}" aria-label="${c}"></button>`).join('');
  $$('[data-s]').forEach(el => {
    const k = el.dataset.s;
    if (el.matches('.seg,.swatches')) {
      el.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) set(k, b.dataset.v); });
    } else {
      el.addEventListener('input', () => set(k, el.type === 'checkbox' ? el.checked : el.type === 'range' ? parseFloat(el.value) : el.value));
    }
  });
}

/* ---------- rich text ---------- */
const ed = $('#body');
const LOCK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const MARK = '<!--h-->';   // body starting with this marker is HTML; anything else is legacy plain text
const ALLOWED = new Set(['P', 'DIV', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'H1', 'H2', 'H3', 'UL', 'OL', 'LI', 'PRE', 'CODE', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH']);
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'MATH', 'TITLE', 'HEAD', 'LINK', 'META']);
const textCache = new Map();

// Whitelist sanitizer: unknown tags are unwrapped, all attributes dropped except checklist state.
function cleanHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');   // inert: nothing runs
  const out = document.createElement('div');
  (function walk(src, dst) {
    for (const n of src.childNodes) {
      if (n.nodeType === 3) {
        if (/^\s*$/.test(n.nodeValue) && n.nodeValue.includes('\n')) continue;
        dst.appendChild(document.createTextNode(n.nodeValue));
      } else if (n.nodeType === 1) {
        const tag = n.tagName;
        if (DROP.has(tag.toUpperCase())) continue;
        const fid = n.getAttribute && n.getAttribute('data-f');
        if (tag === 'IMG' && fid && /^[A-Za-z0-9]{8,40}$/.test(fid)) {   // attachment image: src is rebuilt, never copied
          const im = document.createElement('img'); im.setAttribute('data-f', fid); im.setAttribute('src', '/api/files/' + fid); im.setAttribute('alt', ''); dst.appendChild(im); continue;
        }
        if (tag === 'A' && fid && /^[A-Za-z0-9]{8,40}$/.test(fid) && n.classList.contains('att')) {   // file chip
          const nm = (n.getAttribute('data-n') || n.textContent || 'file').slice(0, 120), ch = document.createElement('a');
          ch.className = 'att'; ch.setAttribute('data-f', fid); ch.setAttribute('data-n', nm); ch.setAttribute('contenteditable', 'false'); ch.setAttribute('href', '/api/files/' + fid); ch.textContent = nm; dst.appendChild(ch); continue;
        }
        if (ALLOWED.has(tag)) {
          const el = document.createElement(tag.toLowerCase());
          if (tag === 'UL' && n.getAttribute('data-check') === '1') el.setAttribute('data-check', '1');
          if (tag === 'LI' && n.parentNode && n.parentNode.tagName === 'UL' && n.parentNode.getAttribute('data-check') === '1')
            el.setAttribute('data-done', n.getAttribute('data-done') === '1' ? '1' : '0');
          walk(n, el); dst.appendChild(el);
        } else walk(n, dst);
      }
    }
  })(doc.body, out);
  return out.innerHTML;
}
const toHtml = body => !body ? '' : body.startsWith(MARK) ? cleanHtml(body.slice(MARK.length))
  : body.split('\n').map(l => '<p>' + (esc(l) || '<br>') + '</p>').join('');
function toText(body) {
  if (!body || body.startsWith(LOCK)) return '';
  let v = textCache.get(body); if (v !== undefined) return v;
  if (body.startsWith(MARK)) {
    const html = body.slice(MARK.length).replace(/<\/?(p|div|li|ul|ol|h[1-3]|pre|table|tr|td|th)\b[^>]*>|<br\s*\/?>/gi, ' ');
    v = new DOMParser().parseFromString(html, 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
  } else v = body;
  if (textCache.size > 500) textCache.clear();
  textCache.set(body, v); return v;
}
const setEditor = body => { ed.innerHTML = toHtml(body); ed.scrollTop = 0; };
const serialize = () => (!ed.textContent.trim() && !ed.querySelector('ul,ol,pre,h1,h2,h3,table,img,a.att')) ? '' : MARK + ed.innerHTML;

function selNode(tag) {
  const s = getSelection(); let n = s.rangeCount ? s.anchorNode : null;
  while (n && n !== ed) { if (n.nodeType === 1 && n.tagName === tag) return n; n = n.parentNode; }
  return null;
}
const inCheckUl = () => { const u = selNode('UL'); return u && u.dataset.check === '1' ? u : null; };
const markItems = ul => ul.querySelectorAll(':scope > li').forEach(li => { if (!li.dataset.done) li.dataset.done = '0'; });

function cmd(c, v) { ed.focus(); document.execCommand(c, false, v); edit(); updateFmt(); }
function toggleCheck() {
  ed.focus();
  const ul = selNode('UL');
  if (ul && ul.dataset.check === '1') document.execCommand('insertUnorderedList');   // back to normal text
  else if (ul) { ul.dataset.check = '1'; markItems(ul); }                             // bullets -> checklist
  else { document.execCommand('insertUnorderedList'); const nu = selNode('UL'); if (nu) { nu.dataset.check = '1'; markItems(nu); } }
  edit(); updateFmt();
}
function updateFmt() {
  if (document.activeElement !== ed) return;
  const q = c => { try { return document.queryCommandState(c); } catch { return false; } };
  $$('#edbar [data-cmd], #fmtMenu [data-cmd]').forEach(b => {
    const c = b.dataset.cmd; let on = false;
    if (['bold', 'italic', 'underline', 'strikeThrough', 'insertUnorderedList', 'insertOrderedList'].includes(c)) on = q(c);
    if (c === 'insertUnorderedList' && inCheckUl()) on = false;
    if (c === 'check') on = !!inCheckUl();
    b.classList.toggle('on', on);
  });
}
function toggleMenu(btn) {
  const m = $('#fmtMenu');
  if (!m.hidden) { m.hidden = true; return; }
  const br = btn.getBoundingClientRect(), er = $('#ed').getBoundingClientRect();
  m.style.left = Math.max(4, br.left - er.left) + 'px'; m.style.top = (br.bottom - er.top + 4) + 'px'; m.hidden = false;
}
/* attachments: images inline, other files as chips; stored on the server volume */
const PAPERCLIP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6l8.2-8.2"/></svg>';
async function shrink(file) {   // photos are downscaled to 1600px WebP before upload
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (k === 1 && file.size < 400000) return file;
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/webp', .86));
    return b && b.size < file.size ? new File([b], file.name.replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' }) : file;
  } catch { return file; }
}
async function attachFiles(files) {
  if (!user) return toast(t('att.signin'));
  if (user.plan === 'free') return paywall('att');
  const sl = getSelection(); let rg = sl.rangeCount && ed.contains(sl.anchorNode) ? sl.getRangeAt(0).cloneRange() : null;
  for (const f0 of files) {
    if (f0.size > 30e6) { toast(t('att.big')); continue; }
    const f = await shrink(f0);
    if (f.size > 8 * 1024 * 1024) { toast(t('att.big')); continue; }
    toast(t('att.up'));
    let r; try { r = await fetch('/api/files', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/octet-stream', 'x-file-name': encodeURIComponent(f.name || 'file') }, body: f }); } catch { r = null; }
    if (r && r.status === 402) return paywall('att');
    if (!r || !r.ok) { toast(r && r.status === 413 ? t('att.big') : t('err.generic')); continue; }
    const j = await r.json();
    ed.focus(); if (rg) { sl.removeAllRanges(); sl.addRange(rg); }
    const html = /^image\//.test(j.type) ? `<img data-f="${j.id}" src="/api/files/${j.id}" alt="">`
      : `<a class="att" data-f="${j.id}" data-n="${esc(j.name)}" contenteditable="false" href="/api/files/${j.id}">${esc(j.name)}</a>`;
    document.execCommand('insertHTML', false, html + '<p><br></p>'); rg = sl.rangeCount ? sl.getRangeAt(0).cloneRange() : null;
  }
  edit();
}
function pickFiles() {
  if (!user) return toast(t('att.signin'));
  if (user.plan === 'free') return paywall('att');
  const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.onchange = () => i.files.length && attachFiles([...i.files]); i.click(); }
function insertTable() {
  ed.focus();
  const c = '<td><br></td>';
  document.execCommand('insertHTML', false, `<table id="__nt"><tbody><tr>${c}${c}</tr><tr>${c}${c}</tr></tbody></table><p><br></p>`);
  const tb = ed.querySelector('#__nt');
  if (tb) {   // caret into the first cell, like Apple Notes
    tb.removeAttribute('id');
    const r = document.createRange(); r.selectNodeContents(tb.querySelector('td')); r.collapse(true);
    const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r);
  }
  edit();
}
function tabCell(back) {   // Tab / Shift+Tab move between cells; Tab in the last cell adds a row
  const td = selNode('TD') || selNode('TH'); if (!td) return;
  const cells = [...td.closest('table').querySelectorAll('td,th')], i = cells.indexOf(td);
  let next = cells[i + (back ? -1 : 1)];
  if (!next && !back) {
    const tr = td.parentNode.cloneNode(true); tr.querySelectorAll('td,th').forEach(x => { x.innerHTML = '<br>'; });
    td.parentNode.parentNode.appendChild(tr); next = tr.firstElementChild;
  }
  if (next) { const r = document.createRange(); r.selectNodeContents(next); r.collapse(true); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r); }
  edit();
}
function bindEditor() {
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch {}
  ed.addEventListener('input', e => {
    if (e.inputType === 'insertParagraph') { const li = selNode('LI'); if (li && li.parentNode.dataset.check === '1') li.dataset.done = '0'; }
    if (!ed.textContent.trim() && !ed.querySelector('ul,ol,pre,h1,h2,h3,table,img,a.att') && ed.innerHTML) ed.innerHTML = '';
    edit(); updateFmt();
  });
  ed.addEventListener('paste', e => {
    e.preventDefault(); const cd = e.clipboardData; if (!cd) return;
    if (cd.files && cd.files.length) return attachFiles([...cd.files]);
    const html = cd.getData('text/html');
    if (html) document.execCommand('insertHTML', false, cleanHtml(html));
    else document.execCommand('insertText', false, cd.getData('text/plain'));
  });
  ed.addEventListener('drop', e => {
    e.preventDefault(); const dt = e.dataTransfer;
    if (dt && dt.files && dt.files.length) return attachFiles([...dt.files]);
    const tx = dt && dt.getData('text/plain');
    if (tx) document.execCommand('insertText', false, tx);
  });
  ed.addEventListener('click', e => { const c = e.target.closest && e.target.closest('a.att'); if (c) { e.preventDefault(); window.open(c.getAttribute('href'), '_blank', 'noopener'); } });
  ed.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  ed.addEventListener('mousedown', e => {   // tap the circle to tick a checklist item
    const li = e.target; if (!li || li.tagName !== 'LI' || !li.parentNode || li.parentNode.dataset.check !== '1') return;
    if (e.clientX - li.getBoundingClientRect().left < parseFloat(getComputedStyle(li).paddingLeft)) {
      e.preventDefault(); li.dataset.done = li.dataset.done === '1' ? '0' : '1'; edit();
    }
  });
  ed.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l') { e.preventDefault(); toggleCheck(); }
    else if (e.key === 'Tab' && (selNode('TD') || selNode('TH'))) { e.preventDefault(); tabCell(e.shiftKey); }
  });
  $('#title').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ed.focus(); } });
  const bar = e => {
    const b = e.target.closest('[data-cmd]'); if (!b) return;
    const c = b.dataset.cmd;
    if (c === 'menu') return toggleMenu(b);
    if (c === 'check') return toggleCheck();
    if (c === 'table') return insertTable();
    if (c === 'attach') return pickFiles();
    if (c === 'block') { $('#fmtMenu').hidden = true; return cmd('formatBlock', '<' + b.dataset.v + '>'); }
    cmd(c);
  };
  ['#edbar', '#fmtMenu'].forEach(s => {
    $(s).addEventListener('mousedown', e => e.preventDefault());   // keep editor focus + selection
    $(s).addEventListener('click', bar);
  });
  document.addEventListener('mousedown', e => { if (!e.target.closest('#fmtMenu') && !e.target.closest('[data-cmd=menu]')) $('#fmtMenu').hidden = true; });
  document.addEventListener('selectionchange', updateFmt);
}

/* ---------- notes ---------- */
let sel = 'all';
let fedit = null;   // inline folder editor state: {id:null} new | {id} rename   // 'all' | 'f:' (default folder) | 'f:<id>' | 'trash'
const SV = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const FOLDER_SVG = SV('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>');
const TRASH_SVG = SV('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>');
const PIN = '<svg viewBox="0 0 24 24"><path d="M12 17v5M9 3h6l-1 7 3 3v2H7v-2l3-3z"/></svg>';

const folders = () => { try { const a = JSON.parse(S.folders); return Array.isArray(a) ? a.filter(f => f && typeof f.id === 'string' && typeof f.name === 'string') : []; } catch { return []; } };
const saveFolders = a => set('folders', JSON.stringify(a));
const folderName = id => id ? ((folders().find(f => f.id === id) || {}).name || t('folder.notes')) : t('folder.notes');
const inFolder = (n, k) => k === 'all' || (n.folder || '') === k.slice(2);

function fmt(ts) {
  const d = new Date(ts), now = new Date(), loc = S.lang === 'el' ? 'el-GR' : 'en-GB';
  const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()), diff = Math.round((day(now) - day(d)) / 864e5);
  if (diff <= 0) return d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
  if (diff === 1) return t('yesterday');
  if (diff < 7) return d.toLocaleDateString(loc, { weekday: 'long' });
  return d.toLocaleDateString(loc, { day: 'numeric', month: 'short', year: '2-digit' });
}
function sorted() {
  const f = q.trim().toLowerCase(), key = S.sort === 'created' ? 'created' : 'updated';
  const inSel = n => f ? !n.deleted : sel === 'trash' ? !!n.deleted : !n.deleted && inFolder(n, sel);
  return notes.filter(n => inSel(n) && (!f || (n.title + ' ' + toText(n.body)).toLowerCase().includes(f)))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) ||
      (S.sort === 'title' ? (a.title || '').localeCompare(b.title || '') : b[key] - a[key]));
}
function renderList() {
  const a = sorted(), el = $('#list'), showF = sel === 'all' || sel === 'trash' || !!q.trim();
  if (!a.length) { el.innerHTML = `<div class="none">${esc(q.trim() ? t('noResults') : sel === 'trash' ? t('emptyTrash') : t('emptyList'))}</div>`; return; }
  const byDate = S.sort !== 'title' && !q.trim() && sel !== 'trash', loc = S.lang === 'el' ? 'el-GR' : 'en-GB';
  const grp = n => {   // iCloud-style section for a note
    if (n.pinned) return t('grp.pinned');
    const d = new Date(S.sort === 'created' ? n.created : n.updated), now = new Date();
    const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()), diff = Math.round((day(now) - day(d)) / 864e5);
    if (diff <= 0) return t('grp.today'); if (diff === 1) return t('yesterday');
    if (diff <= 7) return t('grp.week'); if (diff <= 30) return t('grp.month');
    if (d.getFullYear() === now.getFullYear()) { const m = d.toLocaleDateString(loc, { month: 'long' }); return m.charAt(0).toUpperCase() + m.slice(1); }
    return String(d.getFullYear());
  };
  let last = null;
  const thumb = n => { const m = /<img[^>]*data-f="([A-Za-z0-9]+)"/.exec(n.body || ''); return m ? `<span class="cth" style="background-image:url(/api/files/${m[1]})"></span>` : ''; };
  const card = n => `<button class="card${n.id === cur ? ' on' : ''}" data-id="${esc(n.id)}" draggable="true">${thumb(n)}
    <span class="ct">${n.pinned && !n.deleted ? `<span class="pn">${PIN}</span>` : ''}${isLocked(n) ? `<span class="pn">${LOCK_SVG}</span>` : ''}${esc(n.title || t('untitled'))}</span>
    <span class="cs"><span class="cd">${fmt(n.updated)}</span>${isLocked(n) ? esc(t('lock.locked')) : esc(toText(n.body).replace(/\s+/g, ' ').slice(0, 140)) || '&nbsp;'}</span>
    ${showF ? `<span class="cf">${FOLDER_SVG}${esc(folderName(n.folder))}</span>` : ''}</button>`;
  el.innerHTML = a.map(n => {
    if (!byDate) return card(n);
    const g = grp(n), h = g !== last ? `<div class="grp">${esc(g)}</div>` : ''; last = g; return h + card(n);
  }).join('');
}
function renderSide() {
  const alive = notes.filter(n => !n.deleted), fl = folders();
  const rows = [
    { k: 'all', name: t('folder.all'), n: alive.length },
    { k: 'f:', name: t('folder.notes'), n: alive.filter(n => !n.folder).length },
    ...fl.map(f => ({ k: 'f:' + f.id, name: f.name, n: alive.filter(n => n.folder === f.id).length, id: f.id })),
    { k: 'trash', name: t('folder.trash'), n: notes.length - alive.length, trash: true }
  ];
  const rowHtml = r => `<div class="frow${r.k === sel ? ' on' : ''}" data-k="${esc(r.k)}" role="button" tabindex="0">${r.trash ? TRASH_SVG : FOLDER_SVG}<span class="fn">${esc(r.name)}</span>${r.id ? `<button class="fmore" type="button" data-id="${esc(r.id)}" aria-label="Folder options">⋯</button>` : ''}</div>`;
  const editRow = val => `<div class="frow editing">${FOLDER_SVG}<input class="finput" maxlength="40" value="${esc(val)}" aria-label="${esc(t('folder.prompt'))}"></div>`;
  const out = [];
  rows.forEach(r => {
    if (fedit && fedit.id === null && r.trash) out.push(editRow(t('folder.new')));
    out.push(fedit && fedit.id && r.id === fedit.id ? editRow(r.name) : rowHtml(r));
  });
  $('#folders').innerHTML = out.join('');
  if (fedit) { const i = $('.finput'); if (i) { i.focus(); i.select(); } }
}
function dropNote(id, k) {   // drag a note card onto a sidebar row
  const n = notes.find(x => x.id === id); if (!n || k === 'all') return;
  if (dirty) commit();
  const now = Date.now();
  if (k === 'trash') { if (n.deleted) return; n.deleted = now; }
  else { const f = k.slice(2); if (!n.deleted && (n.folder || '') === f) return; n.deleted = 0; n.folder = f; }
  n.updated = now; persist(); push(n); if (cur === id) closeEditor(); renderList(); renderSide(); toast(k === 'trash' ? t('movedTrash') : t('moved'));
}
function bindDrag() {
  const L = $('#list'), F = $('#folders'); let over = null;
  const clear = () => { if (over) over.classList.remove('drop'); over = null; };
  L.addEventListener('dragstart', e => {
    const c = e.target.closest('.card'); if (!c) return;
    e.dataTransfer.setData('text/plain', c.dataset.id); e.dataTransfer.effectAllowed = 'move'; c.classList.add('dragging'); document.body.classList.add('dnd');
  });
  L.addEventListener('dragend', e => { document.body.classList.remove('dnd'); clear(); const c = e.target.closest('.card'); if (c) c.classList.remove('dragging'); });
  F.addEventListener('dragover', e => {
    const r = e.target.closest('.frow[data-k]'); if (!r || r.dataset.k === 'all' || !document.body.classList.contains('dnd')) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    if (over !== r) { clear(); over = r; r.classList.add('drop'); }
  });
  F.addEventListener('dragleave', e => { if (over && !over.contains(e.relatedTarget)) clear(); });
  F.addEventListener('drop', e => {
    const r = e.target.closest('.frow[data-k]'); if (!r) return; e.preventDefault();
    const id = e.dataTransfer.getData('text/plain'); clear(); document.body.classList.remove('dnd'); dropNote(id, r.dataset.k);
  });
}
function pickSel(k) {
  if (dirty) commit();
  sel = k; q = ''; $('#search').value = '';
  view('notes');
  if (cur) { const n = get(); if (!n || (k === 'trash' ? !n.deleted : (n.deleted || !inFolder(n, k)))) closeEditor(); }
  renderSide(); renderList();
  if (innerWidth <= 820) setSide(false);
}
function setSide(open) {
  $('#app').dataset.side = open ? 'open' : 'closed';
  if (innerWidth > 820) { try { localStorage.setItem('notes.side', open ? '1' : '0'); } catch {} }
}
function makeResizer(grip, host, cssVar, min, max, key, sizer) {   // drag / double-click reset / arrow keys
  const set = (px, save) => {
    const w = Math.max(min, Math.min(max, Math.round(px)));
    host.style.setProperty(cssVar, w + 'px'); if (save) { try { localStorage.setItem(key, String(w)); } catch {} } return w;
  };
  let w = 0; try { w = +localStorage.getItem(key) || 0; } catch {}
  if (w) set(w, false);
  grip.addEventListener('pointerdown', e => {
    e.preventDefault(); grip.setPointerCapture(e.pointerId); grip.classList.add('drag'); document.body.classList.add('resizing');
    const left = host.getBoundingClientRect().left;
    const move = ev => set(ev.clientX - left, false);
    const up = ev => { grip.classList.remove('drag'); document.body.classList.remove('resizing'); set(ev.clientX - left, true);
      grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
  grip.addEventListener('dblclick', () => { host.style.removeProperty(cssVar); try { localStorage.removeItem(key); } catch {} });
  grip.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault();
    set(sizer().getBoundingClientRect().width + (e.key === 'ArrowRight' ? 16 : -16), true);
  });
}
function initSideResize() {
  makeResizer($('#sideGrip'), $('#app'), '--sidew', 200, 480, 'notes.sidew', () => $('#side'));
  makeResizer($('#listGrip'), $('#view-notes'), '--listw', 280, 720, 'notes.listw', () => $('.list-pane'));
}
function initSide() { initSideResize(); let st = null; try { st = localStorage.getItem('notes.side'); } catch {} setSide(innerWidth > 820 ? st !== '0' : false); }
function purgeOld() {   // Recently Deleted keeps notes for 30 days
  const c = Date.now() - 30 * 864e5, old = notes.filter(n => n.deleted && n.deleted < c).map(n => n.id);
  if (!old.length) return;
  notes = notes.filter(n => !old.includes(n.id)); persist(); old.forEach(i => pendingDel.add(i)); savePending();
}

function paintFoot() {
  const n = get(), f = $('#foot');
  if (!n || !S.wordCount) { f.hidden = true; return; }
  f.hidden = false;
  const tx = toText(n.body).trim(), w = tx ? tx.split(/\s+/).length : 0;
  f.textContent = `${w} ${t('words')} · ${tx.length} ${t('chars')}`;
}
/* ---------- locked notes: AES-GCM in the browser, the server only ever sees ciphertext ---------- */
const LOCK = 'LOCK1:', unl = new Map();   // id -> { pw, key, salt, html } while unlocked this session
const isLocked = n => !!n && typeof n.body === 'string' && n.body.startsWith(LOCK);
const b64 = u => { let s = ''; new Uint8Array(u).forEach(c => { s += String.fromCharCode(c); }); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function deriveKey(pw, salt) {
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function sealNote(U) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, U.key, new TextEncoder().encode(U.html));
  return LOCK + b64(U.salt) + '.' + b64(iv) + '.' + b64(ct);
}
async function openNote(body, pw) {   // throws on wrong password
  const [s, i, c] = body.slice(LOCK.length).split('.'), salt = unb64(s), key = await deriveKey(pw, salt);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(i) }, key, unb64(c));
  return { pw, key, salt, html: new TextDecoder().decode(pt) };
}
function askPassword({ title, confirm: conf, ok }) {
  return new Promise(res => {
    const d = $('#pwDlg'); $('#pwTitle').textContent = title; $('#pwOk').textContent = ok || t('lock.ok');
    const p1 = $('#pw1'), p2 = $('#pw2'), er = $('#pwErr'); p1.value = p2.value = ''; er.textContent = ''; p2.hidden = !conf; d.hidden = false; p1.focus();
    const done = v => { d.hidden = true; $('#pwOk').onclick = $('#pwCancel').onclick = d.onkeydown = null; res(v); };
    const go = () => { if (p1.value.length < 4) { er.textContent = t('lock.short'); return; } if (conf && p1.value !== p2.value) { er.textContent = t('lock.mismatch'); return; } done(p1.value); };
    $('#pwOk').onclick = go; $('#pwCancel').onclick = () => done(null);
    d.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } else if (e.key === 'Escape') done(null); };
  });
}
async function lockNote() {
  const n = get(); if (!n || n.deleted || isLocked(n)) return;
  if (user && user.plan === 'free') return paywall('lock');
  if (dirty) commit();
  const pw = await askPassword({ title: t('lock.set'), confirm: true }); if (!pw) return;
  const salt = crypto.getRandomValues(new Uint8Array(16)), key = await deriveKey(pw, salt), U = { pw, key, salt, html: serialize() };
  n.body = await sealNote(U); n.updated = Date.now(); unl.set(n.id, U); commit(); open(n.id); toast(t('lock.done'));
}
/* ---------- share by link (view or edit) ---------- */
async function shareDialog() {
  const n = get(); if (!n || n.deleted || isLocked(n)) return;
  if (!user) return toast(t('att.signin'));
  if (user.plan === 'free') return paywall('share');
  if (dirty) commit();
  const d = $('#shDlg'), link = $('#shLink'); let cur_ = null;
  try { cur_ = ((await api('GET', '/api/shares')).shares || []).find(s => s.noteId === n.id) || null; } catch (e) { return e.status === 402 ? paywall('share') : toast(t('err.generic')); }
  const paint = () => {
    d.querySelectorAll('[data-sm]').forEach(b => b.classList.toggle('on', (cur_ ? cur_.mode : 'off') === b.dataset.sm));
    link.value = cur_ ? location.origin + '/s/' + cur_.token : ''; $('#shRow').hidden = !cur_;
  };
  const set = async m => {
    try {
      if (m === 'off') { await api('DELETE', '/api/notes/' + encodeURIComponent(n.id) + '/share'); cur_ = null; }
      else { await push(n); const r = await api('PUT', '/api/notes/' + encodeURIComponent(n.id) + '/share', { mode: m }); cur_ = { token: r.token, mode: r.mode }; }
    } catch { toast(t('err.generic')); }
    paint();
  };
  d.querySelectorAll('[data-sm]').forEach(b => { b.onclick = () => set(b.dataset.sm); });
  $('#shCopy').onclick = () => { link.select(); (navigator.clipboard ? navigator.clipboard.writeText(link.value) : Promise.reject()).then(() => toast(t('share.copied')), () => document.execCommand('copy')); };
  $('#shClose').onclick = () => { d.hidden = true; }; d.onkeydown = e => { if (e.key === 'Escape') d.hidden = true; };
  paint(); d.hidden = false; $('#shClose').focus();
}
function relock() { const n = get(); if (!n) return; if (dirty) commit(); unl.delete(n.id); open(n.id); }
function unlockForever() {
  const n = get(), U = n && unl.get(n.id); if (!U) return;
  n.body = U.html; n.updated = Date.now(); unl.delete(n.id); commit(); open(n.id); toast(t('lock.removed'));
}
async function tryUnlock() {
  const n = get(), inp = $('#lockPw'), er = $('#lockErr'); if (!n || !inp.value) return;
  try { const U = await openNote(n.body, inp.value); unl.set(n.id, U); inp.value = ''; er.textContent = ''; open(n.id); }
  catch { er.textContent = t('lock.wrong'); inp.select(); }
}
function paintLock(n) {
  const show = isLocked(n) && !unl.has(n.id);
  $('#lockScreen').hidden = !show; $('#title').hidden = show; ed.hidden = show; $('#foot').hidden = show || $('#foot').hidden;
  $('#edbar').querySelectorAll('[data-cmd]').forEach(b => { b.disabled = show; });
  if (show) { $('#lockPw').value = ''; $('#lockErr').textContent = ''; setTimeout(() => $('#lockPw').focus(), 30); }
}
function paintEditor() {
  const n = get(); if (!n) return;
  paintFoot();
}
function setStatus(saved) {
  const s = $('#status'); s.dataset.state = saved ? 'saved' : 'unsaved'; s.textContent = S.autosave ? '' : t(saved ? 'saved' : 'unsaved');
}
function open(id) {
  const n = notes.find(x => x.id === id); if (!n) return;
  cur = id; dirty = false;
  $('#edEmpty').hidden = true; $('#ed').hidden = false;
  $('#title').value = n.title; setEditor(isLocked(n) ? (unl.has(id) ? unl.get(id).html : '') : n.body);
  const ro = !!n.deleted;
  ed.contentEditable = ro ? 'false' : 'true'; $('#title').readOnly = ro; $('#edbar').classList.toggle('ro', ro);
  paintEditor(); paintLock(n); setStatus(true); renderList();
  $('#app').dataset.pane = 'editor';
}
function closeEditor() {
  cur = null; $('#ed').hidden = true; $('#edEmpty').hidden = false; $('#app').dataset.pane = 'list'; renderList();
}
function create() {
  if (user && user.plan === 'free' && notes.filter(n => !n.deleted).length >= (user.freeNotes || 100)) return paywall('limit');
  if (dirty) commit();
  if (sel === 'trash') pickSel('all');
  const n = { id: uid(), title: '', body: '', color: 0, pinned: false, folder: sel.length > 2 && sel.startsWith('f:') ? sel.slice(2) : '', deleted: 0, created: Date.now(), updated: Date.now() };
  notes.unshift(n); persist(); q = ''; $('#search').value = ''; view('notes'); open(n.id); renderSide(); $('#title').focus();
}
function edit() {
  const n = get(); if (!n || n.deleted) return;
  n.title = $('#title').value; n.updated = Date.now();
  if (isLocked(n)) { const U = unl.get(n.id); if (!U) return; U.html = serialize(); U.pending = true; } else n.body = serialize();
  dirty = true; setStatus(false); paintFoot();
  clearTimeout(saveT); if (S.autosave) saveT = setTimeout(commit, 350);
}
function commit() {
  clearTimeout(saveT); const n = get(), U = n && isLocked(n) && unl.get(n.id);
  if (U && U.pending) {   // re-encrypt before anything is stored or sent
    U.pending = false; const html = U.html;
    sealNote(U).then(b => { n.body = b; persist(); push(n); renderList(); }); dirty = false; setStatus(true); return;
  }
  persist(); dirty = false; setStatus(true); renderList(); push(get());
}
function remove() {
  const n = get(); if (!n) return;
  if (n.deleted) {   // permanent
    if (!confirm(t('confirmPerm'))) return;
    notes = notes.filter(x => x !== n); dirty = false; persist(); closeEditor(); delRemote([n.id]); renderSide(); toast(t('deleted')); return;
  }
  if (S.confirmDelete && !confirm(t('confirmDelete'))) return;
  n.deleted = Date.now(); n.updated = Date.now(); commit(); closeEditor(); renderSide(); toast(t('movedTrash'));
}
function recover() {
  const n = get(); if (!n) return;
  n.deleted = 0; n.updated = Date.now();
  if (n.folder && !folders().some(f => f.id === n.folder)) n.folder = '';
  commit(); closeEditor(); renderSide(); toast(t('recovered'));
}
function moveTo(id) {
  const n = get(); if (!n || n.deleted) return;
  n.folder = id; n.updated = Date.now(); commit(); renderSide();
  if (sel !== 'all' && !inFolder(n, sel)) closeEditor();
}

/* folders (inline editor row, like Apple Notes) */
function newFolder() { if (fedit) return; fedit = { id: null }; if (innerWidth <= 820) setSide(true); renderSide(); }
function renameFolder(id) { if (fedit) return; fedit = { id }; renderSide(); }
function finishFolderEdit(ok) {
  if (!fedit) return;
  const e = fedit, inp = $('.finput'), name = ((inp && inp.value) || '').trim().slice(0, 40);
  fedit = null;
  if (ok && name) {
    const f = folders();
    if (e.id) { const x = f.find(y => y.id === e.id); if (x && x.name !== name) { x.name = name; saveFolders(f); return; } }
    else if (f.length < 50) { const id = uid().slice(-8); f.push({ id, name }); saveFolders(f); pickSel('f:' + id); return; }
  }
  renderSide();
}
function deleteFolder(id) {
  if (!confirm(t('folder.deleteConfirm'))) return;
  const now = Date.now();
  notes.filter(n => n.folder === id && !n.deleted).forEach(n => { n.deleted = now; n.updated = now; push(n); });
  persist(); saveFolders(folders().filter(f => f.id !== id));
  if (sel === 'f:' + id) pickSel('all'); else { renderSide(); renderList(); }
}
function popup(btn, items) {
  const m = $('#popMenu'); m.innerHTML = '';
  items.forEach(it => {
    if (it.sep) { const d = document.createElement('div'); d.className = 'msep'; return m.appendChild(d); }
    if (it.header) { const d = document.createElement('div'); d.className = 'mh'; d.textContent = it.label; return m.appendChild(d); }
    const b = document.createElement('button'); b.type = 'button';
    b.textContent = (it.on ? '✓ ' : '') + it.label; if (it.danger) b.className = 'danger';
    b.addEventListener('click', () => { m.hidden = true; it.fn(); }); m.appendChild(b);
  });
  m.hidden = false;
  const br = btn.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(br.left, innerWidth - m.offsetWidth - 8)) + 'px';
  m.style.top = Math.max(8, Math.min(br.bottom + 4, innerHeight - m.offsetHeight - 8)) + 'px';
}
function plainText(n) {
  const b = isLocked(n) ? ((unl.get(n.id) || {}).html || '') : (n.body || ''); let txt = b;
  if (b.startsWith(MARK)) {
    const html = b.slice(MARK.length).replace(/<\/(p|div|li|h[1-3]|pre|tr)>|<br\s*\/?>/gi, '\n').replace(/<\/t[dh]>/gi, '\t');
    txt = new DOMParser().parseFromString(html, 'text/html').body.textContent;
  }
  return ((n.title ? n.title + '\n\n' : '') + txt).trim();
}
function shareNote() { const n = get(); if (n && navigator.share) navigator.share({ title: n.title || t('untitled'), text: plainText(n) }).catch(() => {}); }
function copyNote() {
  const n = get(); if (!n) return;
  (navigator.clipboard ? navigator.clipboard.writeText(plainText(n)) : Promise.reject()).then(() => toast(t('share.copied')), () => toast(t('err.generic')));
}
function togglePin() { const n = get(); if (!n || n.deleted) return; n.pinned = !n.pinned; n.updated = Date.now(); commit(); paintEditor(); }
function noteItems(n, withDelete) {
  if (n.deleted) return [{ label: t('recover'), fn: recover }, { label: t('delete'), danger: true, fn: remove }];
  const items = [], lk = isLocked(n), open_ = lk && unl.has(n.id);
  if (!lk) items.push({ label: t('sh.item'), fn: shareDialog }, { label: t('lock.item'), fn: lockNote });
  else if (open_) items.push({ label: t('lock.now'), fn: relock }, { label: t('lock.remove'), fn: unlockForever });
  if (lk && !open_) { items.push({ label: n.pinned ? t('pin.unpin') : t('pin.pin'), fn: togglePin }); } else {
  if (navigator.share) items.push({ label: t('share.share'), fn: shareNote });
  items.push({ label: t('share.copy'), fn: copyNote });
  items.push({ label: n.pinned ? t('pin.unpin') : t('pin.pin'), fn: togglePin }); }
  items.push({ sep: true }, { header: true, label: t('folder.move') }, { label: t('folder.notes'), on: !n.folder, fn: () => moveTo('') });
  folders().forEach(f => items.push({ label: f.name, on: n.folder === f.id, fn: () => moveTo(f.id) }));
  if (withDelete) items.push({ sep: true }, { label: t('delete'), danger: true, fn: remove });
  return items;
}
function bindUI() {
  bindDrag();
  $('#lockGo').addEventListener('click', tryUnlock); $('#lockPw').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); tryUnlock(); } });
  $('#sideToggle').addEventListener('click', () => setSide($('#app').dataset.side !== 'open'));
  $('#scrim').addEventListener('click', () => setSide(false));
  $('#folders').addEventListener('click', e => {
    const more = e.target.closest('.fmore');
    if (more) { const id = more.dataset.id; return popup(more, [{ label: t('folder.rename'), fn: () => renameFolder(id) }, { label: t('folder.delete'), danger: true, fn: () => deleteFolder(id) }]); }
    const r = e.target.closest('.frow'); if (r && !r.classList.contains('editing')) pickSel(r.dataset.k);
  });
  $('#folders').addEventListener('focusout', e => { if (e.target.classList && e.target.classList.contains('finput')) finishFolderEdit(true); });
  $('#folders').addEventListener('keydown', e => {
    if (e.target.classList.contains('finput')) {
      if (e.key === 'Enter') { e.preventDefault(); finishFolderEdit(true); } else if (e.key === 'Escape') { e.preventDefault(); finishFolderEdit(false); }
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('frow')) { e.preventDefault(); pickSel(e.target.dataset.k); }
  });
  $('#newFolder').addEventListener('click', newFolder);
  $('#goSettings').addEventListener('click', () => { view('settings'); if (innerWidth <= 820) setSide(false); });
  $('#goAppearance').addEventListener('click', () => { view('appearance'); if (innerWidth <= 820) setSide(false); });
  $$('.pgback').forEach(b => b.addEventListener('click', () => view('notes')));
  ['#newNoteBtn', '#fab', '#emptyNew'].forEach(s => $(s).addEventListener('click', create));
  $('#recoverBtn').addEventListener('click', recover);
  $('#shareBtn').addEventListener('click', e => { const n = get(); if (n) popup(e.currentTarget, noteItems(n, false)); });
  $('#list').addEventListener('contextmenu', e => {   // right-click a note: pin, move, delete
    const c = e.target.closest('.card'); if (!c) return; e.preventDefault();
    if (dirty) commit(); open(c.dataset.id); const n = get(); if (!n) return;
    popup({ getBoundingClientRect: () => ({ left: e.clientX, bottom: e.clientY - 4 }) }, noteItems(n, true));
  });
  document.addEventListener('mousedown', e => {
    if (!e.target.closest('#popMenu') && !e.target.closest('.fmore') && !e.target.closest('#shareBtn')) $('#popMenu').hidden = true;
  });
}

/* ---------- views ---------- */
function view(v) {
  if (!['notes', 'settings', 'appearance'].includes(v)) v = 'notes';
  $('#app').dataset.view = v;
  $('#goSettings').classList.toggle('on', v === 'settings'); $('#goAppearance').classList.toggle('on', v === 'appearance');
  if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
}
function toast(m) {
  const e = $('#toast'); e.textContent = m; e.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2200);
}

/* ---------- data tools ---------- */
function exportData() {
  const blob = new Blob([JSON.stringify({ app: 'notes', version: 1, exported: new Date().toISOString(), settings: S, notes }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); const url = URL.createObjectURL(blob);
  a.href = url; a.download = 'notes-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast(t('exported'));
}
function importData(file) {
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const d = JSON.parse(rd.result);
      const list = Array.isArray(d) ? d : d.notes;
      if (!Array.isArray(list)) throw 0;
      let c = 0;
      list.forEach(x => {
        if (!x || typeof x !== 'object') return;
        const n = {
          id: typeof x.id === 'string' && x.id ? x.id : uid(), title: String(x.title || ''), body: String(x.body || ''),
          color: Math.min(5, Math.max(0, +x.color || 0)), pinned: !!x.pinned,
          folder: typeof x.folder === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x.folder) ? x.folder : '', deleted: +x.deleted > 0 ? +x.deleted : 0,
          created: +x.created || Date.now(), updated: +x.updated || Date.now()
        };
        const i = notes.findIndex(y => y.id === n.id);
        if (i >= 0) notes[i] = n; else notes.push(n);
        c++;
      });
      if (d && d.settings && typeof d.settings === 'object') {
        Object.keys(DEF).forEach(k => { if (k in d.settings && typeof d.settings[k] === typeof DEF[k]) S[k] = d.settings[k]; });
        write(SK, S); apply(); sync();
      }
      persist(); renderList(); if (cur) { const n = get(); n ? open(cur) : closeEditor(); } pushSettings(); syncNow();
      toast(t('imported').replace('{n}', c));
    } catch { toast(t('importFail')); }
  };
  rd.readAsText(file);
}

/* ---------- account & sync ---------- */
const pendingDel = new Set(read(LS_DEL, []));
const savePending = () => write(LS_DEL, [...pendingDel]);

async function api(method, url, body) {
  let res;
  try {
    res = await fetch(url, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  } catch { throw Object.assign(new Error('network'), { code: 'network' }); }
  let data = null; try { data = await res.json(); } catch {}
  if (!res.ok) throw Object.assign(new Error('api'), { code: (data && data.error) || 'generic', status: res.status });
  return data;
}
const errMsg = e => { const k = 'err.' + e.code; return t(k) !== k ? t(k) : t('err.generic'); };
const wire = n => ({ id: n.id, title: n.title, body: n.body, color: n.color || 0, pinned: !!n.pinned, folder: n.folder || '', deleted: n.deleted || 0, created: n.created, updated: n.updated });
const lostSession = () => { user = null; paintAccount(); showAuth('login'); };

/* ---------- Pro plan (Stripe) ---------- */
function paywall(why) {
  const d = $('#payDlg'); if (!user) return toast(t('att.signin'));
  $('#payWhy').textContent = t('pay.why.' + why).replace('{n}', user.freeNotes || 100);
  $('#payPrice').textContent = user.price || '';
  d.hidden = false; $('#payGo').disabled = !user.billing;
  $('#payGo').onclick = upgrade; $('#payClose').onclick = () => { d.hidden = true; }; d.onkeydown = e => { if (e.key === 'Escape') d.hidden = true; };
  $('#payGo').focus();
}
async function upgrade() {
  try { const r = await api('POST', '/api/billing/checkout'); if (r.url) location.href = r.url; }
  catch (e) { toast(e.code === 'already_pro' ? t('pay.already') : t('err.generic')); }
}
async function manageBilling() { try { const r = await api('POST', '/api/billing/portal'); if (r.url) location.href = r.url; } catch { toast(t('err.generic')); } }
async function refreshMe(tries) {   // after Stripe returns, the webhook can lag a few seconds
  for (let i = 0; i < (tries || 1); i++) {
    try { const r = await api('GET', '/api/me'); user = r.user; paintAccount(); if (user.plan === 'pro') return true; } catch {}
    await new Promise(r => setTimeout(r, 2000));
  }
  return false;
}
function paintAccount() {
  $('#acctSignedIn').hidden = !user; $('#acctGuest').hidden = !!user;
  if (user) $('#acctWho').textContent = t('acct.signedInAs').replace('{email}', user.email);
  const pr = $('#acctPlan'); pr.hidden = !user || !user.billing;
  if (user && user.billing) {
    $('#planName').textContent = user.plan === 'pro' ? t('pay.pro') : t('pay.free');
    $('#planBtn').textContent = user.plan === 'pro' ? t('pay.manage') : t('pay.upgrade');
    $('#planBtn').hidden = user.plan === 'pro' && !user.canManage;
    $('#planBtn').onclick = () => user.plan === 'pro' ? manageBilling() : paywall('gen');
  }
}

async function syncNow() {
  if (!user || syncing) return;
  syncing = true; let again = false;
  try {
    const sent = [...pendingDel];
    const r = await api('POST', '/api/sync', { notes: notes.map(wire), deleted: sent });
    sent.forEach(id => pendingDel.delete(id)); savePending(); again = pendingDel.size > 0;
    const before = cur && get() ? get().updated : 0;
    const local = new Map(notes.map(n => [n.id, n]));
    notes = r.notes.filter(n => !pendingDel.has(n.id)).map(n => { const l = local.get(n.id); return l && l.updated > n.updated ? l : n; });
    persist();
    if (cur) { const n = get(); if (!n) closeEditor(); else if (!dirty && n.updated !== before) open(cur); }
    renderSide(); renderList();
  } catch (e) {
    if (e.status === 401) lostSession(); else if (e.code === 'network') toast(t('offline'));
  } finally { syncing = false; }
  if (again) syncNow();
}
function push(n) {
  if (!user || !n) return;
  return api('PUT', '/api/notes/' + encodeURIComponent(n.id), wire(n)).catch(e => {
    if (e.status === 401) lostSession(); else if (e.code === 'network') toast(t('offline'));
  });
}
function delRemote(ids) { if (!user) return; ids.forEach(i => pendingDel.add(i)); savePending(); syncNow(); }
function pushSettings() {
  if (!user) return;
  clearTimeout(setT); setT = setTimeout(() => api('PUT', '/api/settings', S).catch(() => {}), 500);
}

let authMode = 'login';
function setAuthMode(m) {
  authMode = m;
  $$('#authTabs button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  $('#aNameWrap').hidden = m !== 'signup';
  $('#aSubmit').textContent = t(m === 'signup' ? 'auth.submitSignup' : 'auth.submitLogin');
  $('#aPw').autocomplete = m === 'signup' ? 'new-password' : 'current-password';
  $('#aErr').textContent = '';
}
function showAuth(mode) { setAuthMode(mode || authMode); $('#auth').hidden = false; $('#aEmail').focus(); }
function hideAuth() { $('#auth').hidden = true; }

async function onLogin(u, quiet) {
  user = u; try { localStorage.removeItem(LS_GUEST); } catch {}
  notes = notes.filter(n => !(n.id === 'welcome' && n.created === n.updated)); persist(); // drop untouched guest welcome note
  $('#aPw').value = ''; hideAuth();
  if (u.settings && Object.keys(u.settings).length) {
    Object.keys(DEF).forEach(k => { if (k in u.settings && typeof u.settings[k] === typeof DEF[k]) S[k] = u.settings[k]; });
    if (OLD_ACCENTS.includes(S.accent)) { S.accent = DEF.accent; pushSettings(); }
    write(SK, S); apply(); sync();
  } else pushSettings();
  paintAccount(); setAuthMode(authMode); renderSide(); renderList(); paintEditor();
  await syncNow();
  if (!quiet) toast(t('welcomeBack').replace('{name}', u.name));
}
async function submitAuth(e) {
  e.preventDefault();
  const btn = $('#aSubmit'); btn.disabled = true; $('#aErr').textContent = '';
  try {
    const body = { email: $('#aEmail').value.trim(), password: $('#aPw').value };
    if (authMode === 'signup') body.name = $('#aName').value.trim();
    const r = await api('POST', authMode === 'signup' ? '/api/signup' : '/api/login', body);
    await onLogin(r.user);
  } catch (err) { $('#aErr').textContent = errMsg(err); }
  finally { btn.disabled = false; }
}
function wipeLocal() { try { [NK, LS_DEL, LS_GUEST].forEach(k => localStorage.removeItem(k)); } catch {} }
async function logout() {
  try { await api('POST', '/api/logout'); } catch {}
  wipeLocal(); location.reload();
}
async function deleteAccount() {
  if (!confirm(t('acct.delete.confirm'))) return;
  const pw = prompt(t('acct.delete.pw')); if (pw == null) return;
  try { await api('DELETE', '/api/account', { password: pw }); } catch (e) { toast(errMsg(e)); return; }
  wipeLocal(); location.reload();
}
async function boot() {
  try { const r = await api('GET', '/api/me'); await onLogin(r.user, true);
    if (/[?&]upgraded=1/.test(location.search)) { history.replaceState(null, '', location.pathname + location.hash); refreshMe(6).then(ok => toast(t(ok ? 'pay.thanks' : 'pay.pending'))); } }
  catch (e) { if (e.status === 401 && !localStorage.getItem(LS_GUEST)) showAuth('login'); }
}

/* ---------- events ---------- */
function init() {
  apply(); bind(); sync(); purgeOld(); renderSide(); renderList(); initSide();

  bindUI();
  $('#search').addEventListener('input', e => { q = e.target.value; renderList(); });
  $('#list').addEventListener('click', e => { const c = e.target.closest('.card'); if (c) { if (dirty) commit(); open(c.dataset.id); } });
  $('#title').addEventListener('input', edit);
  bindEditor();
  $('#saveBtn').addEventListener('click', () => { commit(); toast(t('saved')); });
  $('#backBtn').addEventListener('click', () => { if (dirty) commit(); closeEditor(); });
  $('#delBtn').addEventListener('click', remove);
  $('#exportBtn').addEventListener('click', exportData);
  $('#importBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) importData(f); e.target.value = ''; });
  $('#clearBtn').addEventListener('click', () => {
    if (!confirm(t('clear.confirm'))) return;
    const ids = notes.map(n => n.id); notes = []; dirty = false; persist(); closeEditor(); delRemote(ids); toast(t('cleared'));
  });
  $('#resetBtn').addEventListener('click', () => {
    APPEARANCE.forEach(k => S[k] = DEF[k]); write(SK, S); apply(); sync(); pushSettings(); toast(t('reset.done'));
  });

  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (S.theme === 'system') apply(); });
  window.addEventListener('hashchange', () => view(location.hash.slice(1)));
  window.addEventListener('beforeunload', e => { if (dirty) { if (S.autosave) commit(); else { e.preventDefault(); e.returnValue = ''; } } });
  document.addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); view('notes'); $('#app').dataset.pane = 'list'; $('#search').focus(); }
    else if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); if (cur) { commit(); toast(t('saved')); } }
    else if (e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); create(); }
  });

  $('#authForm').addEventListener('submit', submitAuth);
  $('#authTabs').addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (b) setAuthMode(b.dataset.m); });
  $('#aGuest').addEventListener('click', () => { try { localStorage.setItem(LS_GUEST, '1'); } catch {} hideAuth(); });
  $('#acctSignin').addEventListener('click', () => showAuth('signup'));
  $('#acctLogout').addEventListener('click', logout);
  $('#acctDelete').addEventListener('click', deleteAccount);
  window.addEventListener('online', syncNow);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncNow(); });
  setAuthMode('login'); paintAccount();

  view(location.hash.slice(1));
  const first = sorted()[0];
  if (first && innerWidth > 820) open(first.id);
  boot();
}
init();
})();
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
