const fs = require('fs').promises;
const path = require('path');

class MessageSender {
  constructor(telegramClient) {
    this.client = telegramClient;
    this.sentChats = new Set();
    this.loadSentChats();
  }



  async loadSentChats() {
    try {
      const data = await fs.readFile(path.join(__dirname, '../chats.txt'), 'utf-8');
      data.split('\n').forEach(chat => {
        if (chat.trim()) this.sentChats.add(chat.trim());
      });
      console.log(`Загружено ${this.sentChats.size} чатов`);
    } catch (error) {

    }
  }



  async loadChatsFromFile(filename = 'chats.txt') {
    try {
      const data = await fs.readFile(path.join(__dirname, `../${filename}`), 'utf-8');
      const chats = data
        .split('\n')
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('#'))
        .map(line => {

          if (line.startsWith('https://t.me/')) {
            return '@' + line.split('https://t.me/')[1];
          } else if (line.startsWith('t.me/')) {
            return '@' + line.split('t.me/')[1];
          } else if (!line.startsWith('@')) {
            return '@' + line;
          }
          return line;
        });
      
      console.log(`Загружено ${chats.length} чатов из файла`);
      return chats;
      
    } catch (error) {
      console.error('Ошибка загрузки чатов:', error.message);
      return [];
    }
  }



  async loadMessageFromFile(filename = 'message.txt') {
    try {
      const message = await fs.readFile(path.join(__dirname, `../${filename}`), 'utf-8');
      console.log(`Загружено сообщение (${message.length} символов)`);
      return message;
    } catch (error) {
      console.error('Ошибка загрузки сообщения:', error.message);
      return 'Привет! Это тестовое сообщение.';
    }
  }



  async broadcast(config) {
    const chats = await this.loadChatsFromFile();
    const message = await this.loadMessageFromFile();
    
    if (chats.length === 0) {
      console.log('Нет чатов для рассылки');
      return;
    }
    
    console.log(`Начинаем рассылку на ${chats.length} чатов`);
    console.log(`Задержка между сообщениями: ${config.delayBetweenMessages}мс`);
    
    let successCount = 0;
    let failCount = 0;
    
    for (let i = 0; i < chats.length; i++) {
      const chat = chats[i];
      
      const success = await this.client.sendMessage(chat, message);
      
      if (success) {
        successCount++;
      } else {
        failCount++;
      }

      if (i < chats.length - 1) {
        console.log(`Ожидание ${config.delayBetweenMessages}мс...`);
        await this.sleep(config.delayBetweenMessages);
      }
    }
    
    console.log('\nРезультаты рассылки:');
    console.log(`Успешно: ${successCount}`);
    console.log(`Неудачно: ${failCount}`);
    console.log(`Всего отправлено: ${successCount + failCount}`);
  }

    async broadcastVideo(config) {
    const chats = await this.loadChatsFromFile();
    
    if (chats.length === 0) {
      console.log('Нет чатов для рассылки');
      return;
    }
    
    console.log(`Начинаем рассылку на ${chats.length} чатов`);
    console.log(`Задержка между сообщениями: ${config.delayBetweenMessages}мс`);
    
    let successCount = 0;
    let failCount = 0;
    
    for (let i = 0; i < chats.length; i++) {
      const chat = chats[i];

      const success = await this.client.forwardVideoToChat(chat);
      
      if (success) {
        successCount++;
      } else {
        failCount++;
      }

      if (i < chats.length - 1) {
        console.log(`Ожидание ${config.delayBetweenMessages}мс...`);
        await this.sleep(config.delayBetweenMessages);
      }
    }
    
    console.log('\nРезультаты рассылки:');
    console.log(`Успешно: ${successCount}`);
    console.log(`Неудачно: ${failCount}`);
    console.log(`Всего отправлено: ${successCount + failCount}`);
  }



  async broadcastOnce() {
    const chats = await this.loadChatsFromFile();
    const message = await this.loadMessageFromFile();
    
    if (chats.length === 0) {
        console.log('Нет чатов для рассылки');
        return { success: 0, fail: 0 };
    }
    
    console.log(`Начинаем рассылку на ${chats.length} чатов`);
    console.log(`Задержка между сообщениями: ${config.broadcast.delayBetweenMessages}мс`);
    
    let successCount = 0;
    let failCount = 0;
    
    for (let i = 0; i < chats.length; i++) {
        const chat = chats[i];
        
        const success = await this.client.sendMessage(chat, message);
        
        if (success) {
            successCount++;
        } else {
            failCount++;
        }
        
        if (i < chats.length - 1) {
            console.log(`Ожидание ${config.broadcast.delayBetweenMessages}мс...`);
            await this.sleep(config.broadcast.delayBetweenMessages);
        }
    }
    
    console.log('\nРезультаты рассылки:');
    console.log(`Успешно: ${successCount}`);
    console.log(`Неудачно: ${failCount}`);
    
    return { success: successCount, fail: failCount };
  }



  async testSend(chatIdentifier) {
    const chats = await this.loadChatsFromFile();
    console.log(`Тестовая отправка в ${chatIdentifier}`);
    
    const success = await this.client.sendMessage(chatIdentifier, message);
    
    if (success) {
      console.log('Тест успешен!');
    } else {
      console.log('Тест не удался');
    }
    
    return success;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = MessageSender;