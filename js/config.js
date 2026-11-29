// Configuração do site "Estudo ANPD".
// A configuração web do Firebase é PÚBLICA por desenho: quem protege os dados são as regras do Firestore (firestore.rules).
export const CONFIG = {
  sdk: '12.19.0', // versão fixa do SDK do Firebase, carregada do gstatic
  firebase: {
    apiKey: 'AIzaSyD3t1TyD-VWDVId7ZhWR609u8zBIIoZfe4',
    authDomain: 'anpd-estudo.firebaseapp.com',
    projectId: 'anpd-estudo',
    storageBucket: 'anpd-estudo.firebasestorage.app',
    messagingSenderId: '907040684491',
    appId: '1:907040684491:web:856bfb30187ea220299e4e',
  },
  // Contato mostrado a quem tentar entrar sem ser o dono
  whatsapp: '5582999861652',
  whatsappExibir: '(82) 99986-1652',
  whatsappMensagem: 'Olá! Tentei acessar o site Estudo ANPD e vi que o acesso é restrito. Poderia me ajudar?',
};
