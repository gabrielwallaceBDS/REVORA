// REVORA — configuração do Firebase (EXEMPLO — este arquivo VAI para o git)
// Copie este arquivo para firebase-config.js (no mesmo diretório) e
// preencha a apiKey com a chave real do projeto.
//
// Onde pegar a chave: Firebase Console → Project settings (Configurações
// do projeto) → Your apps (Seus apps) → REVORA web → firebaseConfig.
//
// A apiKey do Firebase Web NÃO é uma chave secreta: ela só identifica o
// projeto no cliente; o acesso real é controlado pelas regras do Firestore
// (firestore.rules) e pelo Authentication. Mesmo assim, ela não fica
// commitada no repositório: o arquivo firebase-config.js está no .gitignore
// e nunca vai para o git (o GitHub sinaliza chaves do Google commitadas).
window.FIREBASE_CONFIG = {
  apiKey: 'COLE_SUA_API_KEY_AQUI',
  authDomain: 'revora-a7336.firebaseapp.com',
  projectId: 'revora-a7336',
  storageBucket: 'revora-a7336.firebasestorage.app',
  messagingSenderId: '546350618793',
  appId: '1:546350618793:web:fa9e066edbd65fbea471b8',
  measurementId: 'G-F3HTF1CJ66'
};
