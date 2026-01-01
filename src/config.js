require('dotenv').config();

module.exports = {
  apiId: parseInt(process.env.API_ID),
  apiHash: process.env.API_HASH,
  phone: process.env.PHONE,
  
  // Конфигурация клиента
  clientConfig: {
    connectionRetries: 5,          // Количество попыток подключения
    useWSS: false,                 // Использовать WebSocket
    testServers: false,            // Использовать тестовые серверы
    deviceModel: 'GramJS Bot',     // Модель устройства
    appVersion: '1.0.0',           // Версия приложения
    systemVersion: 'Node.js',      // Версия системы
    langCode: 'en',                // Язык
  },
  
  broadcast: {
    delayBetweenMessages: 300,    // Задержка между сообщениями (мс)
    delayBetweenChunks: 6000,     // Задержка между группами чатов (мс)
    chatsPerChunk: 10,             // Чатов в одной группе
  }
};