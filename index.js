import { Client, Events, GatewayIntentBits, MessageFlags } from "discord.js";
import { SendNews } from "./StopGameNews.js";
import { GazetaParse } from "./gazetaParse.js";
import "./deploy-commands.js";

const timers = new Map(); //переменная для запуска и остановки setInterval()

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, () => {
  console.log("Бот успешно запустился.");
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  switch (interaction.commandName) {
    case "stop":
      if (timers.has("news")) {
        await interaction.reply({
          content: "Бот перестал рассылать новости",
          flags: MessageFlags.Ephemeral,
        });
        clearInterval(timers.get("news"));
        timers.delete("news");
      } else {
        await interaction.reply({
          content: "новости уже остановлены их не нужно останавливать повторно",
          flags: MessageFlags.Ephemeral,
        });
      }
      break;

    case "start":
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

    case "gazetastart":
      const gazetaChannel = client.channels.cache.get(
        process.env.CHANNEL_GAZETA_ID,
      );

      if (!gazetaChannel) {
        console.log("Канал с указанным айди не найден в кеше бота!");
        return await interaction.reply({
          content:
            "Ошибка: не удалось найти новостной канал. Проверь CHANNEL_GAZETA_ID",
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
            `[${new Date().toLocaleTimeString("ru-RU")}] Проверяю парсинг на работоспособность отправки газеты`,
          ); // Проверка на работоспособность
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
});
try {
  await client.login(process.env.BOT_TOKEN);
} catch (error) {
  console.error("КРИТИЧЕСКАЯ ОШИБКА: Бот не смог запуститься!");
  console.error("Возможно, указан неверный BOT_TOKEN или нет интернета.");
  console.error(error.message);
}
