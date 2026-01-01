// app.js
const TelegramClientWrapper = require('./telegram-client');
const MessageSender = require('./sender');
const config = require('./config');
const readline = require('readline');

class TelegramBroadcastApp {
  constructor() {
    this.client = new TelegramClientWrapper();
    this.sender = null;
    this.broadcastInterval = null;
  }


  async start() {
    console.log('Запуск Telegram Broadcast App\n');
    
    try {
      const initialized = await this.client.initialize();
      if (!initialized) {
        console.log('Не удалось инициализировать клиент');
        return;
      }
      
      this.sender = new MessageSender(this.client);
      
      await this.showMenu();
      
    } catch (error) {
      console.error('Критическая ошибка:', error);
    } finally {

    }
  }



  async showMenu() {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    

    const menu = `
              МЕНЮ
    ========================
    1. Начать периодическую рассылку сообщения из избранного
    2. Начать периодическую рассылку набранного в консоль сообщения
    3. Выход
    
    Выберите действие (1-3): `;
    
    const choice = await new Promise(resolve => {
      rl.question(menu, resolve);
    });
    
    rl.close();
    
    switch (choice.trim()) {
      case '1':
        await this.startPeriodicBroadcast();
        break;
      case '2':
        await this.testBroadcast();
        break;
      case '3':
        console.log('Выход...');
        await this.cleanup();
        process.exit(0);
      default:
        console.log('Неверный выбор');
        await this.showMenu();
    }
  }



  async startPeriodicBroadcast() {
    console.log(`\n=== ЗАПУСК ПЕРИОДИЧЕСКОЙ РАССЫЛКИ ===\n`);
    
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    const intervalMinutes = await new Promise(resolve => {
      rl.question('Введите интервал между рассылками (в минутах): ', resolve);
    });
    rl.close();
    
    const minutes = parseInt(intervalMinutes);
    
    if (isNaN(minutes) || minutes <= 0) {
      console.log('Неверный интервал. Используйте положительное число минут.');
      await this.showMenu();
      return;
    }
    
    const intervalMs = minutes * 60 * 1000;

    console.log(`Запускаю первую рассылку...`);
    await this.runBroadcast();

    this.broadcastInterval = setInterval(async () => {
      console.log(`\nЗапуск периодической рассылки...`);
      await this.runBroadcast();
    }, intervalMs);
    
    this.currentInterval = intervalMs;
    console.log(`\nСледующая рассылка через ${minutes} минут...`);
  }



  async runBroadcast() {
    try {
      const startTime = new Date();
      console.log(`\nНачало рассылки: ${startTime.toLocaleTimeString()}`);

      await this.sender.broadcastVideo(config.broadcast);
      
      const endTime = new Date();
      const duration = (endTime - startTime) / 1000;
      console.log(`Рассылка завершена за ${duration.toFixed(1)} секунд`);
      console.log(`Время завершения: ${endTime.toLocaleTimeString()}`);
      
    } catch (error) {
      console.error(`Ошибка при рассылке: ${error.message}`);
    }
  }



  async testBroadcast() {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    const chat = await new Promise(resolve => {
      rl.question('Введите username чата (@username): ', resolve);
    });
    rl.close();
    
    if (!chat) {
      console.log('Не указан чат');
      await this.showMenu();
      return;
    }
    
    await this.sender.testSend(chat);
    await this.showMenu();
  }



  async cleanup() {
    if (this.broadcastInterval) {
      clearInterval(this.broadcastInterval);
      this.broadcastInterval = null;
      console.log('Периодическая рассылка остановлена');
    }

    if (this.client) {
      await this.client.disconnect();
    }
  }
}



process.on('SIGINT', async () => {
  console.log('\n\nПолучен сигнал прерывания (Ctrl+C)');
  const app = require('./app').appInstance;
  
  if (app) {
    await app.cleanup();
  }
  
  console.log('Завершение работы...');
  process.exit(0);
});

const app = new TelegramBroadcastApp();
module.exports.appInstance = app;

app.start().catch(console.error);