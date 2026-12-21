import {
  Client,
  Events,
  GatewayIntentBits,
  MessageFlags,
  AttachmentBuilder,
} from "discord.js";
import { SendNews } from "./stopgamenews.js";
import { GazetaParse } from "./gazetaparse.js";
import { chatParse } from "./parsegamechat.js";
import "./deploy-commands.js";
import cron from "node-cron";

const timers = new Map(); //переменная для запуска и остановки setInterval()

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.once(Events.ClientReady, () => {
  console.log("Бот успешно запустился.");
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (!interaction.isChatInputCommand()) return;

    switch (interaction.commandName) {
      case "stop": {
        if (timers.has("news")) {
          await interaction.reply({
            content: "Бот перестал рассылать новости",
            flags: MessageFlags.Ephemeral,
          });
          clearInterval(timers.get("news"));
          timers.delete("news");
        } else {
          await interaction.reply({
            content:
              "новости уже остановлены их не нужно останавливать повторно",
            flags: MessageFlags.Ephemeral,
          });
        }
        break;
      }

      case "start": {
        const channel = client.channels.cache.get(process.env.CHANNEL_ID);

        if (!channel) {
          console.log("Канал с указанным айди не найден в кеше бота!");
          return await interaction.reply({
            content:
              "Ошибка: не удалось найти новостной канал. Проверь CHANNEL_ID",
            flags: MessageFlags.Ephemeral,
          });
        }

        if (timers.has("news")) {
          return await interaction.reply({
            content: "новости уже активны их не нужно запускать повторно",
            flags: MessageFlags.Ephemeral,
          });
        }

        await interaction.reply({
          content: "бот начал рассылать новости",
          flags: MessageFlags.Ephemeral,
        });

        SendNews(channel); //первый раз чтобы сразу запустился

        //запускает интервал парсинга сайта
        const newsInternal = setInterval(async () => {
          try {
            console.log(
              `[${new Date().toLocaleTimeString("ru-RU")}] Проверяю сайт на наличие новостей...`,
            ); // Проверка на работоспособность
            await SendNews(channel);
          } catch (error) {
            if (error.response) {
              // Если сайт ответил, но выдал ошибку (например, 403 или 503 — это блок защиты)
              console.log(
                `[Ошибка сайта] Код ответа: ${error.response.status}. Возможно, сработал анти-DDoS!`,
              );
            } else {
              // Если проблема в сети или коде
              console.log("Ошибка при периодической отправке новостей:", error);
              console.error(error.stack);
            }
          }
        }, 900000);
        timers.set("news", newsInternal);
        break;
      }
    }

    switch (interaction.commandName) {
      case "gazetastart": {
        const gazetaChannel = client.channels.cache.get(
          process.env.CHANNEL_GAZETA_ID,
        );

        if (!gazetaChannel) {
          console.log("Канал с указанным айди не найден в кеше бота!");
          return await interaction.reply({
            content:
              "Ошибка: не удалось найти новостной канал. Проверь CHANNEL_ID",
            flags: MessageFlags.Ephemeral,
          });
        }

        if (timers.has("gazeta")) {
          return await interaction.reply({
            content: "газета уже активна её не нужно запускать повторно",
            flags: MessageFlags.Ephemeral,
          });
        }

        await interaction.reply({
          content: "бот начал выводить оповещение газеты",
          flags: MessageFlags.Ephemeral,
        });

        GazetaParse(gazetaChannel);

        const gazetaInternal = setInterval(async () => {
          try {
            console.log(
              `[${new Date().toLocaleTimeString("ru-RU")}] Проверяю парсинг на работоспособность отправки газеты`, // Проверка на работоспособность
            );
            await GazetaParse(gazetaChannel);
          } catch (error) {
            // Если проблема в сети или коде
            console.log("Ошибка при периодической отправке оповещения газеты:");
            console.error(error);
          }
        }, 300000);

        timers.set("gazeta", gazetaInternal);
        break;
      }
      case "gazetastop": {
        if (timers.has("gazeta")) {
          await interaction.reply({
            content: "Бот перестал рассылать Газеты",
            flags: MessageFlags.Ephemeral,
          });
          clearInterval(timers.get("gazeta"));
          timers.delete("gazeta");
        } else {
          await interaction.reply({
            content:
              "Отпрака газеты уже остановлена её не нужно останавливать повторно",
            flags: MessageFlags.Ephemeral,
          });
        }
        br;

        break;
      }
    }

    switch (interaction.commandName) {
      case "parselogsstart": {
        if (timers.has("logsChat")) {
          return await interaction.reply({
            content: "сбор логов уже активен его не нужно запускать повторно",
            flags: MessageFlags.Ephemeral,
          });
        }

        const logsSendChannel = client.channels.cache.get(
          process.env.SENDING_DATA_CHANNEL_ID,
        );
        const chatGameChannel = client.channels.cache.get(
          process.env.GAMECHAT_CHANNEL_ID,
        );

        if (!chatGameChannel || !logsSendChannel) {
          console.log("Канал с указанным айди не найден в кеше бота!");
          return await interaction.reply({
            content:
              "Ошибка: не удалось найти канал. Проверь CHAT_CHANNEL_ID и SENDING_DATA_CHANNEL_ID",
            flags: MessageFlags.Ephemeral,
          });
        }

        await interaction.reply({
          content: "Бот начал парсить и выводить логи.",
          flags: MessageFlags.Ephemeral,
        });

        const parseInternal = cron.schedule(
          "59 23 * * *",
          async () => {
            try {
              const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;

              const messages = await chatParse(chatGameChannel, oneDayAgo);

              if (!messages.length) return;

              const convertToText = messages
                .reverse()
                .map((msg) => `[${msg.date}]\n ${msg.author}: ${msg.text} `)
                .join("\n");

              const today = new Date().toISOString().split("T")[0];

              const file = new AttachmentBuilder(
                Buffer.from(convertToText, "utf-8"),
                {
                  name: `data-GameChat-${today}.txt`,
                },
              );

              await logsSendChannel.send({ files: [file] });

              console.log(
                `[${new Date().toLocaleTimeString("ru-RU")}] Бот запарсил данные`,
              );
            } catch (error) {
              console.log("что то пошло не так при парсинге/отправки");
              console.error(error);
            }
          },
          {
            timezone: "Europe/Moscow",
          },
        );

        timers.set("logsChat", parseInternal);

        await interaction.reply({
          content: "бот начал парсить и выводить логи",
          flags: MessageFlags.Ephemeral,
        });

        break;
      }

      case "parselogsstop": {
        const task = timers.get("logsChat");

        if (!task) {
          return await interaction.reply({
            content: "Сбор логов сейчас не запущен.",
            flags: MessageFlags.Ephemeral,
          });
        }

        task.stop();
        timers.delete("logsChat");

        await interaction.reply({
          content: "Сбор логов остановлен.",
          flags: MessageFlags.Ephemeral,
        });

        break;
      }
    }
  } catch (error) {
    console.log("произошла глобальная ошибка в client.on");
    console.error(error);
  }
});

try {
  await client.login(process.env.BOT_TOKEN);
} catch (error) {
  console.error("КРИТИЧЕСКАЯ ОШИБКА: Бот не смог запуститься!");
  console.error("Возможно, указан неверный BOT_TOKEN или нет интернета.");
  console.error(error.message);
}
