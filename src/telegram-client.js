const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');
const { Api } = require('telegram/tl');
const config = require('./config');
const fs = require('fs').promises;
const path = require('path');
const readline = require('readline');

class TelegramClientWrapper {
  constructor() {
    this.session = new StringSession('');
    this.client = null;
    this.isConnected = false;
    this.sessionFile = path.join(__dirname, '../session.txt');
    this.savedVideoMessage = null;
  }



  async initialize() {
    console.log('Инициализация Telegram клиента...');
    
    try {
      await this.loadSession();
      
      this.client = new TelegramClient(
        this.session,
        config.apiId,
        config.apiHash,
        config.clientConfig
      );
      
      await this.client.connect();
      console.log('Подключено к Telegram');
      
      if (!await this.client.checkAuthorization()) {
        console.log('Требуется авторизация...');
        await this.startAuth();
      } else {
        console.log('Уже авторизован');
      }
      
      this.isConnected = true;
      return true;
      
    } catch (error) {
      console.error('Ошибка инициализации:', error.message);
      return false;
    }
  }



  async startAuth() {
    try {
      console.log(`Отправка кода на номер: ${config.phone}`);
      
      const result = await this.client.invoke(
        new Api.auth.SendCode({
          phoneNumber: config.phone,
          apiId: config.apiId,
          apiHash: config.apiHash,
          settings: new Api.CodeSettings({})
        })
      );
      
      console.log('Код отправлен');
      
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });
      
      const code = await new Promise(resolve => {
        rl.question('Введите код из Telegram/SMS: ', resolve);
      });
      rl.close();
      
      console.log('Вход в аккаунт...');
      
      await this.client.invoke(
        new Api.auth.SignIn({
          phoneNumber: config.phone,
          phoneCodeHash: result.phoneCodeHash,
          phoneCode: code.trim()
        })
      );
      
      await this.saveSession();
      console.log('Авторизация успешна!');
      
    } catch (error) {
      console.error('Ошибка авторизации:', error.message);
      
      if (error.errorMessage === 'SESSION_PASSWORD_NEEDED') {
        console.log('Требуется пароль двухфакторной аутентификации');
        await this.enterPassword();
      } else {
        console.error('Детали ошибки:', error);
      }
    }
  }



  async enterPassword() {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    try {
      const password = await new Promise(resolve => {
        rl.question('Введите пароль 2FA: ', resolve);
      });
      rl.close();
      
      await this.client.invoke(
        new Api.auth.CheckPassword({
          password: password.trim()
        })
      );
      
      await this.saveSession();
      console.log('Вход с паролем успешен!');
      
    } catch (error) {
      rl.close();
      console.error('Неверный пароль:', error.message);
      throw error;
    }
  }



  async saveSession() {
    try {
      const sessionString = this.client.session.save();
      await fs.writeFile(this.sessionFile, sessionString, 'utf-8');
      console.log(`Сессия сохранена в ${this.sessionFile}`);
    } catch (error) {
      console.error('Ошибка сохранения сессии:', error.message);
    }
  }



  async loadSession() {
    try {
      const exists = await fs.access(this.sessionFile).then(() => true).catch(() => false);
      if (exists) {
        const sessionString = await fs.readFile(this.sessionFile, 'utf-8');
        if (sessionString.trim()) {
          this.session = new StringSession(sessionString);
          console.log('Загружена сохраненная сессия');
          return true;
        }
      }
    } catch (error) {}
    
    console.log('Нет сохраненной сессии');
    return false;
  }



  async findVideoInSavedMessages() {
    try {
      console.log('Поиск сообщения в "Избранном"...');
      
      const savedMessagesEntity = await this.client.getEntity('me');
      
      const messages = await this.client.getMessages(savedMessagesEntity, {
        limit: 5,
        reverse: true
      });
      
      for (const message of messages) {
        if (message.video) {
          this.savedVideoMessage = {
            id: message.id,
            message: message.message,
            entity: savedMessagesEntity
          };
          console.log(`ID: ${message.id}`);
          return true;
        }
      }
      
      throw new Error('Видео не найдено в "Избранном". Сохраните видео с подписью в "Избранное".');
      
    } catch (error) {
      console.error('❌ Ошибка поиска видео:', error.message);
      return false;
    }
  }

  async forwardVideoToChat(chatIdentifier) {
    if (!this.isConnected) {
      throw new Error('Клиент не инициализирован');
    }
    
    if (!this.savedVideoMessage) {
      const found = await this.findVideoInSavedMessages();
      if (!found) {
        throw new Error('Не удалось найти видео в "Избранном"');
      }
    }
    
    try {
      console.log(`Пересылка сообщения в ${chatIdentifier}...`);

      const chatEntity = await this.client.getEntity(chatIdentifier);

      await this.client.forwardMessages(chatEntity, {
        messages: [this.savedVideoMessage.id],
        fromPeer: this.savedVideoMessage.entity
      });
      
      console.log(`Видео отправлено в ${chatIdentifier}`);
      return true;
      
    } catch (error) {
      console.error(`Ошибка отправки видео в ${chatIdentifier}:`, error.message);
      return false;
    }
  }

  async sendMessage(chatIdentifier, message) {
    if (!this.isConnected) {
      throw new Error('Клиент не инициализирован');
    }
    
    try {
      console.log(`Отправка в ${chatIdentifier}...`);
      
      const entity = await this.client.getEntity(chatIdentifier);
      await this.client.sendMessage(entity, {
        message: message,
      });
      
      console.log(`Отправлено в ${chatIdentifier}`);
      return true;
      
    } catch (error) {
      console.error(`Ошибка отправки в ${chatIdentifier}:`, error.message);
      return false;
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.disconnect();
      this.isConnected = false;
      console.log('Отключено');
    }
  }
}

module.exports = TelegramClientWrapper;